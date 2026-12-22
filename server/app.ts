import { randomUUID } from "node:crypto";
import { mkdir, open, rename, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import { Hono, type Context } from "hono";
import { getConnInfo } from "@hono/node-server/conninfo";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { z } from "zod";
import type { Resource, ResourceStatus, Role } from "../src/lib/types.ts";
import { jsonFeed, rss } from "../src/lib/feed.ts";
import { canTransition } from "../src/lib/workflow.ts";
import type { Config } from "./config.ts";
import { insertResource, toResource, tx, updateResource, type Db, type Row } from "./db.ts";
import { Busy, cleanFileName, hashPassword, hashToken, newId, newToken, passwordProblem, RateLimiter, rateKey, sniff, verifyPassword } from "./security.ts";
import { siteHandler } from "./site.ts";
import { streamFile } from "./stream.ts";

/* ───────── input shapes: unknown keys are refused, every string has a ceiling ───────── */

const noControl = /^[^\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]*$/;
const text = (min: number, max: number) => z.string().trim().min(min).max(max).regex(noControl, "Contains characters that are not allowed");
const email = z.email().max(254).transform((e) => e.toLowerCase());
const isoDate = z.iso.date();

const baseFields = {
  title: text(8, 200),
  summary: text(40, 600),
  expeditionId: text(1, 40).optional(),
  authors: z.array(text(1, 80)).min(1).max(30),
  date: isoDate,
  tags: z.array(text(1, 40)).min(1).max(12),
  access: z.enum(["open", "restricted"]),
  stratum: z.enum(["air", "surface", "ice", "sea", "bed"]),
  heightM: z.number().min(-12_000).max(40_000_000),
  cover: z.string().regex(/^\/img\/photo-f\d{1,12}$/).optional(),
};
const resourceInput = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("report"), ...baseFields, pages: z.number().int().min(1).max(20_000), format: z.literal("PDF"), sizeMb: z.number().min(0).max(1e7) }),
  z.strictObject({
    type: z.literal("dataset"), ...baseFields,
    variables: z.array(text(1, 60)).min(1).max(40), coverage: text(1, 160), temporal: text(1, 120),
    format: z.enum(["NetCDF", "CSV", "HDF5", "GeoTIFF"]), sizeMb: z.number().min(0).max(1e7),
  }),
  z.strictObject({ type: z.literal("publication"), ...baseFields, journal: text(1, 160), volume: text(1, 60).optional() }),
  z.strictObject({ type: z.literal("media"), ...baseFields, kind: z.enum(["photo", "video"]), durationSec: z.number().int().min(1).max(86_400).optional(), credit: text(1, 160) }),
  z.strictObject({
    type: z.literal("activity"), ...baseFields,
    kind: z.enum(["open-day", "exhibition", "lecture", "school", "workshop", "ceremony"]), place: text(1, 160), endDate: isoDate.optional(), audience: z.number().int().min(1).max(1e8).optional(),
  }),
]);

const listQuery = z.object({
  q: z.string().max(200).optional(),
  type: z.enum(["report", "dataset", "publication", "media", "activity"]).optional(),
  stratum: z.enum(["air", "surface", "ice", "sea", "bed"]).optional(),
  access: z.enum(["open", "restricted"]).optional(),
  sort: z.enum(["newest", "oldest", "height", "views"]).default("newest"),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  size: z.coerce.number().int().min(1).max(100).default(50),
});

const postInput = z.strictObject({
  resourceId: text(1, 80),
  channel: z.enum(["instagram", "x", "linkedin", "youtube", "website"]),
  text: text(1, 3000),
  hashtags: z.array(z.string().regex(/^#?[\p{L}\p{N}_]{1,50}$/u)).max(20),
  status: z.enum(["draft", "scheduled"]),
  scheduledFor: z.iso.datetime({ offset: true }).or(z.iso.datetime({ local: true })).optional(),
});

/* ───────── app ───────── */

interface User {
  id: string;
  email: string;
  name: string;
  role: Exclude<Role, "visitor">;
}
type Env = { Variables: { ip: string; user: User | null } };

const HOUR = 3_600_000;
const IDLE = 12 * HOUR, ABSOLUTE = 7 * 24 * HOUR, INVITE = 72 * HOUR, GRANT = 7 * 24 * HOUR;
const JSON_LIMIT = 64 * 1024;

class HttpError extends Error {
  status: 400 | 401 | 403 | 404 | 409 | 411 | 413 | 415 | 422 | 429 | 503;
  extra: Record<string, unknown>;
  constructor(status: HttpError["status"], message: string, extra: Record<string, unknown> = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

export function createApp({ db, config }: { db: Db; config: Config }) {
  const app = new Hono<Env>();
  const secure = config.publicOrigin.startsWith("https:");
  const cookieName = secure ? "__Host-polaris" : "polaris";

  const limits = {
    read: new RateLimiter(600, 60_000),
    write: new RateLimiter(60, 60_000),
    loginIp: new RateLimiter(10, 10 * 60_000),
    loginAccount: new RateLimiter(8, 15 * 60_000),
    request: new RateLimiter(5, HOUR),
    upload: new RateLimiter(20, HOUR),
  };
  const limit = (l: RateLimiter, key: string) => {
    if (!config.rateLimit) return;
    const wait = l.take(key);
    if (wait) throw new HttpError(429, "Too many requests. Wait a moment and try again.", { retryAfter: wait });
  };

  const now = () => new Date().toISOString();
  const audit = (c: Context<Env>, action: string, target?: string, actor = c.get("user")?.email) =>
    db.prepare("INSERT INTO audit (at, actor, action, target, ip) VALUES (?, ?, ?, ?, ?)").run(now(), actor ?? null, action, target ?? null, c.get("ip"));

  /* ── every response ── */
  app.use(async (c, next) => {
    await next();
    const h = c.res.headers;
    h.set("X-Content-Type-Options", "nosniff");
    h.set("X-Frame-Options", "DENY");
    h.set("Referrer-Policy", "strict-origin-when-cross-origin");
    h.set("Cross-Origin-Opener-Policy", "same-origin");
    h.set("Cross-Origin-Resource-Policy", "same-origin");
    h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()");
    if (secure) h.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    if (!h.has("Content-Security-Policy")) h.set("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
  });

  app.onError((err, c) => {
    if (err instanceof HttpError) {
      if (err.extra.retryAfter) c.header("Retry-After", String(err.extra.retryAfter));
      return c.json({ error: err.message, ...err.extra }, err.status);
    }
    if (err instanceof Busy) {
      c.header("Retry-After", "5");
      return c.json({ error: "The server is busy. Try again in a few seconds." }, 503);
    }
    const id = randomUUID();
    console.error(`[${id}]`, err);
    return c.json({ error: "Something went wrong on our side.", id }, 500);
  });

  /* ── who is asking ── */
  app.use("/api/*", async (c, next) => {
    let ip = "test";
    try {
      ip = getConnInfo(c).remote.address ?? "unknown";
    } catch { /* no socket when called in-process by tests */ }
    if (config.trustedProxies > 0) {
      // Read from the right: only entries our own proxies appended can be believed.
      const chain = (c.req.header("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
      ip = chain.at(-config.trustedProxies) ?? ip;
    }
    c.set("ip", rateKey(ip.slice(0, 64)));
    c.header("Cache-Control", "no-store");

    const changes = !["GET", "HEAD"].includes(c.req.method);
    limit(changes ? limits.write : limits.read, c.get("ip"));

    if (changes) {
      // Cross-site request forgery: the browser states where the request came from, and it must be us.
      if (c.req.header("origin") !== config.publicOrigin) throw new HttpError(403, "This request did not come from the Polaris site.");
      const site = c.req.header("sec-fetch-site");
      if (site && site !== "same-origin") throw new HttpError(403, "This request did not come from the Polaris site.");
    }

    const token = getCookie(c, cookieName);
    c.set("user", token && token.length < 100 ? sessionUser(token) : null);
    await next();
  });

  function sessionUser(token: string): User | null {
    const t = Date.now();
    const row = db
      .prepare(
        `SELECT u.id, u.email, u.name, u.role, s.seen_at, s.created_at FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND u.active = 1`,
      )
      .get(hashToken(token)) as (User & { seen_at: number; created_at: number }) | undefined;
    if (!row) return null;
    if (t - row.seen_at > IDLE || t - row.created_at > ABSOLUTE) {
      db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
      return null;
    }
    if (t - row.seen_at > 60_000) db.prepare("UPDATE sessions SET seen_at = ? WHERE token_hash = ?").run(t, hashToken(token));
    return { id: row.id, email: row.email, name: row.name, role: row.role };
  }

  const need = (c: Context<Env>, ...roles: User["role"][]): User => {
    const u = c.get("user");
    if (!u) throw new HttpError(401, "Sign in to continue.");
    if (!roles.includes(u.role)) throw new HttpError(403, "Your account does not have access to this.");
    return u;
  };

  async function body<T extends z.ZodType>(c: Context<Env>, shape: T): Promise<z.output<T>> {
    if (!/^application\/json\b/i.test(c.req.header("content-type") ?? "")) throw new HttpError(415, "Send JSON.");
    const raw = await readCapped(c.req.raw.body, JSON_LIMIT);
    let data: unknown;
    try {
      data = JSON.parse(raw.toString("utf8"));
    } catch {
      throw new HttpError(400, "The request is not valid JSON.");
    }
    const r = shape.safeParse(data);
    if (!r.success) {
      throw new HttpError(422, "Some fields need attention.", {
        fields: r.error.issues.slice(0, 20).map((i) => ({ path: i.path.join("."), message: i.message })),
      });
    }
    return r.data;
  }

  const byId = (id: string) => db.prepare("SELECT * FROM resources WHERE id = ?").get(id) as unknown as Row | undefined;
  /** Hidden records answer 404, so their existence is not given away. */
  const visible = (c: Context<Env>, id: string): Row => {
    const row = byId(id);
    const u = c.get("user");
    if (!row || !(row.status === "published" || u?.role === "admin" || (u && row.owner_id === u.id))) throw new HttpError(404, "No record with that address.");
    return row;
  };

  const startSession = (c: Context<Env>, userId: string) => {
    const token = newToken();
    const t = Date.now();
    db.prepare("INSERT INTO sessions (token_hash, user_id, created_at, seen_at) VALUES (?, ?, ?, ?)").run(hashToken(token), userId, t, t);
    setCookie(c, cookieName, token, { httpOnly: true, secure, sameSite: "Strict", path: "/", maxAge: ABSOLUTE / 1000 });
  };

  /* ───────── health and session ───────── */

  app.get("/api/health", (c) => {
    db.prepare("SELECT 1").get();
    return c.json({ ok: true });
  });

  app.get("/api/session", (c) => {
    const u = c.get("user");
    return c.json({ user: u && { name: u.name, email: u.email, role: u.role } });
  });

  app.post("/api/session", async (c) => {
    const { email: mail, password } = await body(c, z.strictObject({ email, password: z.string().min(1).max(200) }));
    limit(limits.loginIp, c.get("ip"));
    limit(limits.loginAccount, mail);
    const row = db.prepare("SELECT id, email, name, role, password FROM users WHERE email = ? AND active = 1").get(mail) as (User & { password: string }) | undefined;
    if (!(await verifyPassword(password, row?.password)) || !row) {
      audit(c, "login.failed", undefined, mail);
      throw new HttpError(401, "That email and password do not match.");
    }
    const old = getCookie(c, cookieName);
    if (old) db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(old));
    startSession(c, row.id);
    audit(c, "login", undefined, row.email);
    return c.json({ user: { name: row.name, email: row.email, role: row.role } });
  });

  app.delete("/api/session", (c) => {
    const token = getCookie(c, cookieName);
    if (token) db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
    deleteCookie(c, cookieName, { path: "/", secure });
    return c.json({ user: null });
  });

  /* ───────── people: accounts exist only by invitation ───────── */

  app.post("/api/invites/accept", async (c) => {
    const input = await body(c, z.strictObject({ token: z.string().min(20).max(100), name: text(2, 80), password: z.string().min(1).max(200) }));
    limit(limits.loginIp, c.get("ip"));
    const find = () => db.prepare("SELECT email, role FROM invites WHERE token_hash = ? AND expires_at > ?").get(hashToken(input.token), Date.now()) as { email: string; role: User["role"] } | undefined;
    const invite = find();
    if (!invite) throw new HttpError(404, "This invitation has expired or was already used.");
    const problem = passwordProblem(input.password, invite.email);
    if (problem) throw new HttpError(422, problem, { fields: [{ path: "password", message: problem }] });
    const password = await hashPassword(input.password);
    const id = newId("usr");
    tx(db, () => {
      // Checked again inside the transaction: two people opening one link must not both get in.
      if (!find()) throw new HttpError(404, "This invitation has expired or was already used.");
      if (db.prepare("SELECT 1 FROM users WHERE email = ?").get(invite.email)) throw new HttpError(409, "An account with this email already exists.");
      db.prepare("DELETE FROM invites WHERE token_hash = ?").run(hashToken(input.token));
      db.prepare("INSERT INTO users (id, email, name, role, password, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(id, invite.email, input.name, invite.role, password, now());
    });
    startSession(c, id);
    audit(c, "invite.accepted", undefined, invite.email);
    return c.json({ user: { name: input.name, email: invite.email, role: invite.role } }, 201);
  });

  app.get("/api/admin/users", (c) => {
    need(c, "admin");
    return c.json({ users: db.prepare("SELECT id, name, email, role, active, created_at AS createdAt FROM users ORDER BY created_at").all() });
  });

  app.post("/api/admin/invites", async (c) => {
    const me = need(c, "admin");
    const input = await body(c, z.strictObject({ email, role: z.enum(["researcher", "admin"]) }));
    if (db.prepare("SELECT 1 FROM users WHERE email = ?").get(input.email)) throw new HttpError(409, "An account with this email already exists.");
    const token = newToken();
    const expires = Date.now() + INVITE;
    db.prepare("DELETE FROM invites WHERE email = ? OR expires_at < ?").run(input.email, Date.now());
    db.prepare("INSERT INTO invites (token_hash, email, role, created_by, expires_at) VALUES (?, ?, ?, ?, ?)").run(hashToken(token), input.email, input.role, me.id, expires);
    audit(c, "invite.created", input.email);
    // The token sits after the #, which browsers never send to a server or put in a Referer header.
    return c.json({ link: `${config.publicOrigin}/signin/#invite=${token}`, expiresAt: new Date(expires).toISOString() }, 201);
  });

  app.patch("/api/admin/users/:id", async (c) => {
    const me = need(c, "admin");
    const input = await body(c, z.strictObject({ role: z.enum(["researcher", "admin"]).optional(), active: z.boolean().optional() }));
    const id = c.req.param("id");
    if (id === me.id) throw new HttpError(409, "You cannot change your own account. Ask another admin.");
    const row = db.prepare("SELECT role, active FROM users WHERE id = ?").get(id) as { role: string; active: number } | undefined;
    if (!row) throw new HttpError(404, "No such account.");
    db.prepare("UPDATE users SET role = ?, active = ? WHERE id = ?").run(input.role ?? row.role, input.active === undefined ? row.active : Number(input.active), id);
    db.prepare("DELETE FROM sessions WHERE user_id = ?").run(id);
    audit(c, "user.changed", id);
    return c.json({ ok: true });
  });

  app.get("/api/admin/audit", (c) => {
    need(c, "admin");
    return c.json({ events: db.prepare("SELECT at, actor, action, target, ip FROM audit ORDER BY seq DESC LIMIT 200").all() });
  });

  /* ───────── archive ───────── */

  app.get("/api/resources", (c) => {
    const parsed = listQuery.safeParse(c.req.query());
    if (!parsed.success) throw new HttpError(422, "That search is not valid.");
    const { q, type, stratum, access, sort, page, size } = parsed.data;
    const u = c.get("user");
    const where: string[] = [], args: (string | number)[] = [];
    const and = (sql: string, ...values: string[]) => {
      where.push(sql);
      args.push(...values);
    };
    if (u?.role === "researcher") and("(status = 'published' OR owner_id = ?)", u.id);
    else if (u?.role !== "admin") and("status = 'published'");
    if (type) and("type = ?", type);
    if (stratum) and("stratum = ?", stratum);
    if (access) and("access = ?", access);
    const terms = (q ?? "").normalize("NFKC").match(/[\p{L}\p{N}\p{M}]+/gu)?.slice(0, 8) ?? [];
    if (q?.trim() && !terms.length) return c.json({ total: 0, page, size, resources: [] });
    if (terms.length) {
      // Each term is a quoted string, so FTS operators typed by a visitor are only ever text.
      where.push("id IN (SELECT id FROM resources_fts WHERE resources_fts MATCH ?)");
      args.push(terms.map((t) => `"${t}"*`).join(" "));
    }
    const sql = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const order = { newest: "date DESC", oldest: "date ASC", height: "height_m DESC", views: "views DESC" }[sort];
    const { total } = db.prepare(`SELECT count(*) AS total FROM resources ${sql}`).get(...args) as { total: number };
    const rows = db.prepare(`SELECT * FROM resources ${sql} ORDER BY ${order}, id LIMIT ? OFFSET ?`).all(...args, size, (page - 1) * size) as unknown as Row[];
    return c.json({ total, page, size, resources: rows.map(toResource) });
  });

  /** A view counts once per address, record and hour. */
  const viewed = new RateLimiter(1, HOUR, 50_000);
  app.get("/api/resources/:id", (c) => {
    const row = visible(c, c.req.param("id"));
    if (row.status === "published" && viewed.take(`${c.get("ip")} ${row.id}`) === 0) {
      db.prepare("UPDATE resources SET views = views + 1 WHERE id = ?").run(row.id);
      row.views++;
    }
    return c.json({ resource: toResource(row) });
  });

  app.post("/api/resources", async (c) => {
    const me = need(c, "researcher", "admin");
    const input = await body(c, resourceInput);
    const r = { ...input, id: newId("rec"), status: "draft", views: 0, downloads: 0 } as Resource;
    tx(db, () => insertResource(db, r, me.id));
    audit(c, "resource.created", r.id);
    return c.json({ resource: { ...r, hasFile: false } }, 201);
  });

  const editable = (row: Row, me: User) => {
    if (row.owner_id !== me.id) throw new HttpError(403, "Only the person who added this record can edit it.");
    if (row.status !== "draft" && row.status !== "revision") throw new HttpError(409, "This record is in review and cannot be edited.");
  };

  app.put("/api/resources/:id", async (c) => {
    const me = need(c, "researcher", "admin");
    const id = c.req.param("id");
    editable(visible(c, id), me);
    const input = await body(c, resourceInput);
    tx(db, () => {
      const row = visible(c, id);
      editable(row, me);
      if (row.type !== input.type) throw new HttpError(409, "The type of a record cannot change.");
      updateResource(db, { ...input, id, status: row.status, views: row.views, downloads: row.downloads } as Resource);
    });
    audit(c, "resource.edited", id);
    return c.json({ resource: toResource(byId(id)!) });
  });

  app.post("/api/resources/:id/transition", async (c) => {
    const me = need(c, "researcher", "admin");
    const { to, note } = await body(
      c,
      z.strictObject({ to: z.enum(["submitted", "under_review", "revision", "approved", "published", "archived"]), note: text(0, 1000).optional() }),
    );
    const id = c.req.param("id");
    tx(db, () => {
      const row = visible(c, id);
      const own = row.owner_id === me.id;
      if (to === "submitted") {
        if (!own) throw new HttpError(403, "Only the person who added this record can submit it.");
      } else {
        if (me.role !== "admin") throw new HttpError(403, "Only an admin can do this.");
        if (own) throw new HttpError(403, "Another admin has to review a record you added.");
      }
      if (!canTransition(row.status, to as ResourceStatus)) throw new HttpError(409, "The record has already moved on. Reload to see where it is now.", { status: row.status });
      if (to === "revision" && !note) throw new HttpError(422, "Say what needs to change.", { fields: [{ path: "note", message: "Say what needs to change." }] });
      db.prepare("UPDATE resources SET status = ? WHERE id = ?").run(to, id);
      db.prepare("INSERT INTO history (resource_id, from_status, to_status, by_name, note, at) VALUES (?, ?, ?, ?, ?, ?)").run(id, row.status, to, me.name, note || null, now());
    });
    audit(c, `resource.${to}`, id);
    return c.json({ resource: toResource(byId(id)!) });
  });

  /** Which records are this person's own: the public shape of a record does not say. */
  app.get("/api/mine", (c) => {
    const me = need(c, "researcher", "admin");
    return c.json({ ids: db.prepare("SELECT id FROM resources WHERE owner_id = ? ORDER BY date DESC").all(me.id).map((r) => r.id) });
  });

  app.get("/api/history", (c) => {
    const me = need(c, "researcher", "admin");
    const rows = db
      .prepare(
        `SELECT h.resource_id AS resourceId, h.from_status AS "from", h.to_status AS "to", h.by_name AS by, h.note, h.at
         FROM history h JOIN resources r ON r.id = h.resource_id WHERE ? = 'admin' OR r.owner_id = ? ORDER BY h.seq DESC LIMIT 500`,
      )
      .all(me.role, me.id);
    return c.json({ history: rows });
  });

  /* ───────── files ───────── */

  app.put("/api/resources/:id/file", async (c) => {
    const me = need(c, "researcher", "admin");
    limit(limits.upload, me.id);
    const id = c.req.param("id");
    editable(visible(c, id), me);
    const declared = c.req.header("content-length");
    if (!declared || !/^\d+$/.test(declared)) throw new HttpError(411, "The upload has to state its size.");
    if (Number(declared) > config.maxUploadBytes) throw new HttpError(413, `Files can be up to ${config.maxUploadBytes / 1048576} MB.`);
    if (!c.req.raw.body) throw new HttpError(400, "The file is empty.");

    await mkdir(config.filesDir, { recursive: true, mode: 0o700 });
    const key = randomUUID();
    const temp = join(config.filesDir, `${key}.part`);
    const final = join(config.filesDir, key);
    let size = 0;
    let head = Buffer.alloc(0);
    try {
      const out = await open(temp, "wx", 0o600);
      try {
        for await (const chunk of c.req.raw.body as unknown as AsyncIterable<Uint8Array>) {
          size += chunk.length;
          // Count what really arrives; the stated size was only a claim.
          if (size > config.maxUploadBytes) throw new HttpError(413, `Files can be up to ${config.maxUploadBytes / 1048576} MB.`);
          if (head.length < 4096) head = Buffer.concat([head, chunk]).subarray(0, 4096);
          await out.writeFile(chunk);
        }
      } finally {
        await out.close();
      }
      const kind = sniff(head);
      if (!kind) throw new HttpError(415, "Use a PDF, CSV, NetCDF, HDF5, GeoTIFF, JPEG, PNG or MP4 file.");
      const name = cleanFileName(decodeName(c.req.header("x-file-name")), kind.ext);
      await rename(temp, final);
      const old = tx(db, () => {
        const row = visible(c, id);
        editable(row, me);
        db.prepare("UPDATE resources SET file_key = ?, file_name = ?, file_type = ?, file_size = ? WHERE id = ?").run(key, name, kind.mime, size, id);
        return row.file_key;
      });
      if (old) await rm(join(config.filesDir, old), { force: true });
      audit(c, "file.uploaded", id);
      return c.json({ name, type: kind.mime, size }, 201);
    } catch (e) {
      await rm(temp, { force: true });
      if (byId(id)?.file_key !== key) await rm(final, { force: true });
      throw e;
    }
  });

  app.get("/api/resources/:id/file", async (c) => {
    const row = visible(c, c.req.param("id"));
    const u = c.get("user");
    const insider = u && (u.role === "admin" || u.id === row.owner_id);
    if (row.access === "restricted" && !insider && !granted(row.id, c.req.header("x-request-ref"))) {
      throw new HttpError(403, "This file is restricted. Send an access request from its page.");
    }
    if (!row.file_key || !/^[0-9a-f-]{36}$/.test(row.file_key)) throw new HttpError(404, "This record has no file attached yet.");
    const path = join(config.filesDir, row.file_key);
    const info = await stat(path).catch(() => null);
    if (!info) throw new HttpError(404, "This record has no file attached yet.");
    const head = c.req.raw.method === "HEAD";
    if (!head) db.prepare("UPDATE resources SET downloads = downloads + 1 WHERE id = ?").run(row.id);
    const { size } = info;
    return c.body((head ? null : streamFile(path)) as ReadableStream, 200, {
      "Content-Type": row.file_type!,
      "Content-Length": String(size),
      // Always a download, never a page: an uploaded file cannot run on this origin.
      "Content-Disposition": `attachment; filename="polaris-file"; filename*=UTF-8''${encodeURIComponent(row.file_name!)}`,
      "Content-Security-Policy": "default-src 'none'; sandbox; frame-ancestors 'none'",
    });
  });

  /* ───────── access requests ───────── */

  function granted(resourceId: string, ref: string | undefined) {
    if (!ref || ref.length > 100) return false;
    return !!db
      .prepare("SELECT 1 FROM access_requests WHERE ref_hash = ? AND resource_id = ? AND decision = 'approved' AND decided_at > ?")
      .get(hashToken(ref), resourceId, Date.now() - GRANT);
  }

  app.post("/api/resources/:id/requests", async (c) => {
    limit(limits.request, c.get("ip"));
    const row = visible(c, c.req.param("id"));
    if (row.access !== "restricted") throw new HttpError(409, "This record is already open.");
    const input = await body(c, z.strictObject({ name: text(2, 80), email, affiliation: text(2, 120), purpose: text(20, 1000) }));
    const ref = newToken();
    db.prepare("INSERT INTO access_requests (id, ref_hash, resource_id, name, email, affiliation, purpose, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(
      newId("req"), hashToken(ref), row.id, input.name, input.email, input.affiliation, input.purpose, now(),
    );
    return c.json({ ref }, 201);
  });

  app.get("/api/requests/status", (c) => {
    const ref = c.req.header("x-request-ref") ?? "";
    const row = ref.length < 100 && db.prepare("SELECT resource_id AS resourceId, decision, created_at AS createdAt FROM access_requests WHERE ref_hash = ?").get(hashToken(ref));
    if (!row) throw new HttpError(404, "No request matches that reference.");
    return c.json(row);
  });

  app.get("/api/admin/requests", (c) => {
    need(c, "admin");
    return c.json({
      requests: db
        .prepare(
          `SELECT q.id, q.resource_id AS resourceId, r.title AS resourceTitle, q.name, q.email, q.affiliation, q.purpose, q.decision, q.created_at AS createdAt
           FROM access_requests q JOIN resources r ON r.id = q.resource_id ORDER BY q.decision = 'pending' DESC, q.created_at DESC LIMIT 200`,
        )
        .all(),
    });
  });

  app.post("/api/admin/requests/:id", async (c) => {
    need(c, "admin");
    const { decision } = await body(c, z.strictObject({ decision: z.enum(["approved", "denied"]) }));
    const r = db.prepare("UPDATE access_requests SET decision = ?, decided_at = ? WHERE id = ? AND decision = 'pending'").run(decision, Date.now(), c.req.param("id"));
    if (!r.changes) throw new HttpError(409, "This request has already been decided.");
    audit(c, `request.${decision}`, c.req.param("id"));
    return c.json({ ok: true });
  });

  /* ───────── outreach posts ───────── */

  const postColumns = "id, resource_id AS resourceId, channel, text, hashtags, status, scheduled_for AS scheduledFor, created_at AS createdAt";
  const toPost = (p: unknown) => {
    const { scheduledFor, ...rest } = p as Record<string, unknown>;
    return { ...rest, hashtags: JSON.parse(rest.hashtags as string), ...(scheduledFor ? { scheduledFor } : {}) };
  };

  app.get("/api/posts", (c) => {
    need(c, "admin");
    return c.json({ posts: db.prepare(`SELECT ${postColumns} FROM posts ORDER BY created_at DESC LIMIT 500`).all().map(toPost) });
  });

  app.post("/api/posts", async (c) => {
    need(c, "admin");
    const p = await body(c, postInput);
    if (byId(p.resourceId)?.status !== "published") throw new HttpError(409, "Only published records can be shared.");
    if (p.status === "scheduled" && !p.scheduledFor) throw new HttpError(422, "Pick a date and time.");
    const id = newId("post");
    db.prepare("INSERT INTO posts (id, resource_id, channel, text, hashtags, status, scheduled_for, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)").run(
      id, p.resourceId, p.channel, p.text, JSON.stringify(p.hashtags), p.status, p.scheduledFor ?? null, now(),
    );
    audit(c, "post.created", id);
    return c.json({ post: toPost(db.prepare(`SELECT ${postColumns} FROM posts WHERE id = ?`).get(id)) }, 201);
  });

  app.patch("/api/posts/:id", async (c) => {
    need(c, "admin");
    const p = await body(
      c,
      z.strictObject({ text: text(1, 3000).optional(), status: z.enum(["draft", "scheduled", "posted"]).optional(), scheduledFor: postInput.shape.scheduledFor }),
    );
    const id = c.req.param("id");
    const r = db
      .prepare("UPDATE posts SET text = coalesce(?, text), status = coalesce(?, status), scheduled_for = coalesce(?, scheduled_for) WHERE id = ?")
      .run(p.text ?? null, p.status ?? null, p.scheduledFor ?? null, id);
    if (!r.changes) throw new HttpError(404, "No such post.");
    audit(c, "post.changed", id);
    return c.json({ post: toPost(db.prepare(`SELECT ${postColumns} FROM posts WHERE id = ?`).get(id)) });
  });

  app.delete("/api/posts/:id", (c) => {
    need(c, "admin");
    const r = db.prepare("DELETE FROM posts WHERE id = ?").run(c.req.param("id"));
    if (!r.changes) throw new HttpError(404, "No such post.");
    audit(c, "post.deleted", c.req.param("id"));
    return c.json({ ok: true });
  });

  /* ───────── numbers ───────── */

  app.get("/api/stats", (c) => {
    const group = (col: "type" | "stratum") => db.prepare(`SELECT ${col} AS key, count(*) AS count, sum(views) AS views, sum(downloads) AS downloads FROM resources WHERE status = 'published' GROUP BY ${col}`).all();
    return c.json({ byType: group("type"), byStratum: group("stratum") });
  });

  app.all("/api/*", () => {
    throw new HttpError(404, "No such address.");
  });

  /** The static copies of these only know the sample records; the server's own list replaces them. */
  const feedRows = () => (db.prepare("SELECT * FROM resources WHERE status = 'published' ORDER BY date DESC LIMIT 50").all() as unknown as Row[]).map(toResource);
  app.get("/feed.xml", (c) => c.body(rss(config.publicOrigin, feedRows()), 200, { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=300" }));
  app.get("/feed.json", (c) => c.body(jsonFeed(config.publicOrigin, feedRows()), 200, { "Content-Type": "application/feed+json; charset=utf-8", "Cache-Control": "public, max-age=300" }));

  app.get("*", siteHandler(config));

  /** Runs hourly: drops expired sessions and invitations, and audit entries older than 180 days. */
  const sweep = () => {
    const t = Date.now();
    db.prepare("DELETE FROM sessions WHERE seen_at < ? OR created_at < ?").run(t - IDLE, t - ABSOLUTE);
    db.prepare("DELETE FROM invites WHERE expires_at < ?").run(t);
    db.prepare("DELETE FROM audit WHERE at < ?").run(new Date(t - 180 * 24 * HOUR).toISOString());
  };

  return { app, sweep };
}

async function readCapped(stream: ReadableStream<Uint8Array> | null, max: number) {
  if (!stream) return Buffer.alloc(0);
  const parts: Uint8Array[] = [];
  let n = 0;
  for await (const chunk of stream as unknown as AsyncIterable<Uint8Array>) {
    n += chunk.length;
    if (n > max) throw new HttpError(413, "That is too much text for one request.");
    parts.push(chunk);
  }
  return Buffer.concat(parts);
}

function decodeName(raw: string | undefined) {
  try {
    return decodeURIComponent((raw ?? "").slice(0, 600));
  } catch {
    return "";
  }
}
