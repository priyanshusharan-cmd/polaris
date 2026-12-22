import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

/* ───────── tokens ───────── */

export const newToken = () => randomBytes(32).toString("base64url");
/** Tokens are 256-bit random values, so a plain digest is enough to make a stolen database useless. */
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
export const newId = (prefix: string) => `${prefix}-${randomBytes(9).toString("base64url")}`;

/* ───────── passwords ───────── */

const N = 2 ** 15, R = 8, P = 3, LEN = 32;

/** scrypt needs 32 MB a run, so only a few run at once and the rest wait their turn. */
const MAX_PARALLEL = 4, MAX_WAITING = 64;
let running = 0;
const waiting: (() => void)[] = [];

export class Busy extends Error {}

async function derive(password: string, salt: Buffer): Promise<Buffer> {
  if (running >= MAX_PARALLEL) {
    if (waiting.length >= MAX_WAITING) throw new Busy();
    await new Promise<void>((go) => waiting.push(go));
  } else running++;
  try {
    return await new Promise((ok, fail) =>
      scrypt(password.normalize("NFKC"), salt, LEN, { N, r: R, p: P, maxmem: 64 * 1024 * 1024 }, (e, key) => (e ? fail(e) : ok(key))),
    );
  } finally {
    const next = waiting.shift();
    if (next) next();
    else running--;
  }
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("base64")}:${(await derive(password, salt)).toString("base64")}`;
}

/** Used when the account does not exist, so a wrong email takes as long as a wrong password. */
const decoy = `${randomBytes(16).toString("base64")}:${randomBytes(LEN).toString("base64")}`;

export async function verifyPassword(password: string, stored: string | undefined) {
  const [salt, key] = (stored ?? decoy).split(":").map((s) => Buffer.from(s, "base64"));
  const same = timingSafeEqual(await derive(password, salt), key);
  return same && stored !== undefined;
}

const common = ["password", "polaris", "123456", "qwerty", "letmein", "antarctica", "iceberg", "welcome", "admin"];

export function passwordProblem(password: string, email: string): string | null {
  if (password.length < 12) return "Use at least 12 characters.";
  if (password.length > 200) return "Use at most 200 characters.";
  const low = password.toLowerCase();
  if (new Set(low).size < 5) return "Use more varied characters.";
  const stripped = common.reduce((s, w) => s.replaceAll(w, ""), low).replace(/[\d\W_]+/g, "");
  if (stripped.length < 4) return "That password is too easy to guess.";
  const local = email.split("@")[0].toLowerCase();
  if (local.length > 3 && low.includes(local)) return "Leave your email address out of the password.";
  return null;
}

/* ───────── rate limits ───────── */

/** Token bucket per key. The map is bounded, so a flood of new addresses cannot use up memory. */
export class RateLimiter {
  private buckets = new Map<string, { tokens: number; at: number }>();
  private capacity: number;
  private refillPerMs: number;
  private maxKeys: number;
  constructor(capacity: number, perMs: number, maxKeys = 20_000) {
    this.capacity = capacity;
    this.refillPerMs = capacity / perMs;
    this.maxKeys = maxKeys;
  }
  /** Returns 0 when allowed, otherwise the seconds to wait. */
  take(key: string, now = Date.now()): number {
    const b = this.buckets.get(key) ?? { tokens: this.capacity, at: now };
    const tokens = Math.min(this.capacity, b.tokens + (now - b.at) * this.refillPerMs);
    this.buckets.delete(key);
    if (this.buckets.size >= this.maxKeys) this.buckets.delete(this.buckets.keys().next().value!);
    const ok = tokens >= 1;
    this.buckets.set(key, { tokens: ok ? tokens - 1 : tokens, at: now });
    return ok ? 0 : Math.ceil((1 - tokens) / this.refillPerMs / 1000);
  }
  get size() {
    return this.buckets.size;
  }
}

/** One IPv6 customer holds a whole /64, so limit by network rather than by single address. */
export function rateKey(ip: string) {
  const v4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (v4) return v4[1];
  if (!ip.includes(":")) return ip;
  const [head, tail = ""] = ip.split("::");
  const h = head ? head.split(":") : [];
  const t = tail ? tail.split(":") : [];
  const full = ip.includes("::") ? [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t] : h;
  return full.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "").toLowerCase()).join(":") + "::/64";
}

/* ───────── files ───────── */

const ascii = (b: Buffer, from: number, to: number) => b.subarray(from, to).toString("latin1");

/** Decide the type from the bytes. The name and the browser's claimed type are never believed. */
export function sniff(head: Buffer): { ext: string; mime: string } | null {
  if (ascii(head, 0, 5) === "%PDF-") return { ext: "pdf", mime: "application/pdf" };
  if (ascii(head, 0, 3) === "CDF" && (head[3] === 1 || head[3] === 2 || head[3] === 5)) return { ext: "nc", mime: "application/x-netcdf" };
  if (head.subarray(0, 8).equals(Buffer.from([0x89, 0x48, 0x44, 0x46, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: "h5", mime: "application/x-hdf5" };
  if (head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: "png", mime: "image/png" };
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (ascii(head, 0, 4) === "II*\0" || ascii(head, 0, 4) === "MM\0*") return { ext: "tif", mime: "image/tiff" };
  if (ascii(head, 4, 8) === "ftyp") return { ext: "mp4", mime: "video/mp4" };
  // CSV: printable text whose first line has a separator and that does not start like markup
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(head, { stream: true });
  } catch {
    return null;
  }
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(text) || /^\s*[<{[]|<\s*(script|html|svg|!doctype|\?)/i.test(text)) return null;
  return /^[^\n]*[,;\t][^\n]*\n/.test(text) ? { ext: "csv", mime: "text/csv" } : null;
}

/** Safe to place in a Content-Disposition header. */
export function cleanFileName(raw: string, ext: string) {
  const base = raw.normalize("NFKC").replace(/\.[^.]*$/, "").replace(/[^\p{L}\p{N} _-]+/gu, "").trim().slice(0, 80);
  return `${base || "polaris-file"}.${ext}`;
}
