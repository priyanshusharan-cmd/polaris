/** Each test plays an attacker. Every one of these must fail to get in. */
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { test } from "node:test";
import { RateLimiter, rateKey, sniff } from "../security.ts";
import { ORIGIN, PASSWORD, report, setup } from "./helpers.ts";

const create = async (s: Awaited<ReturnType<typeof setup>>, cookie: string, over = {}) => (await (await s.call("POST", "/api/resources", { cookie, json: report(over) })).json()).resource.id as string;

test("SQL and full-text injection reach neither the query nor other tables", async () => {
  const s = await setup();
  const all = (await (await s.call("GET", "/api/resources?size=100")).json()).total;
  for (const q of ["' OR 1=1 --", "\" OR \"\"=\"", "title:krill OR status:submitted", "NEAR(a b)", "x') UNION SELECT password FROM users --", "*", "a* OR b*", "^krill", "krill NOT xyz"]) {
    const r = await s.call("GET", `/api/resources?q=${encodeURIComponent(q)}`);
    assert.equal(r.status, 200, q);
    const { resources, total } = await r.json();
    assert.ok(total < all, q);
    assert.ok(resources.every((x: { status: string }) => x.status === "published"), q);
  }
  for (const bad of ["sort=date;DROP TABLE users", "type=report' OR '1'='1", "page=-1", "page=1e9", "size=100000", "stratum=__proto__"]) assert.equal((await s.call("GET", `/api/resources?${bad}`)).status, 422, bad);
  assert.equal((await s.call("GET", `/api/resources/${encodeURIComponent("x' OR '1'='1")}`)).status, 404);
  assert.equal((s.db.prepare("SELECT count(*) AS n FROM users").get() as { n: number }).n, 4);
});

test("forged cross-site requests are refused", async () => {
  const s = await setup();
  const cookie = await s.login("meera");
  const json = { email: "evil@example.org", role: "admin" };
  for (const headers of [{ origin: "https://evil.example" }, { origin: "null" }, { origin: "" }, { origin: ORIGIN + ".evil.example" }, { origin: ORIGIN, "sec-fetch-site": "cross-site" }, { origin: ORIGIN, "sec-fetch-site": "same-site" }]) {
    assert.equal((await s.call("POST", "/api/admin/invites", { cookie, json, headers: headers as unknown as Record<string, string> })).status, 403, JSON.stringify(headers));
  }
  const noOrigin = await s.app.request("/api/admin/invites", { method: "POST", headers: { cookie, "content-type": "application/json" }, body: JSON.stringify(json) });
  assert.equal(noOrigin.status, 403);
  const form = await s.call("POST", "/api/admin/invites", { cookie, body: JSON.stringify(json), headers: { "content-type": "text/plain" } });
  assert.equal(form.status, 415, "a plain HTML form cannot smuggle JSON");
});

test("nobody can raise their own privileges", async () => {
  const s = await setup();
  const asha = await s.login("asha");
  for (const [m, p, json] of [["GET", "/api/admin/users"], ["GET", "/api/admin/audit"], ["GET", "/api/admin/requests"], ["GET", "/api/posts"], ["POST", "/api/admin/invites", { email: "a@b.co", role: "admin" }], ["PATCH", "/api/admin/users/x", { role: "admin" }]] as const) {
    assert.equal((await s.call(m, p, { cookie: asha, json })).status, 403, p);
    assert.equal((await s.call(m, p, { json })).status, 401, p);
  }
  for (const extra of [{ status: "published" }, { ownerId: "x" }, { views: 1e6 }, { id: "p-firn-dml" }, { role: "admin" }, { file_key: "../../etc/passwd" }]) {
    assert.equal((await s.call("POST", "/api/resources", { cookie: asha, json: report(extra) })).status, 422, JSON.stringify(extra));
  }
  const raw = JSON.stringify(report()).replace("{", '{"__proto__":{"role":"admin"},"constructor":{"prototype":{"role":"admin"}},');
  assert.equal((await s.call("POST", "/api/resources", { cookie: asha, body: raw, headers: { "content-type": "application/json" } })).status, 422);
  assert.equal(({} as { role?: string }).role, undefined);
});

test("one researcher cannot see, edit, submit or fill another's record", async () => {
  const s = await setup();
  const asha = await s.login("asha"), ravi = await s.login("ravi");
  const id = await create(s, asha);
  const at = `/api/resources/${id}`;
  assert.equal((await s.call("GET", at, { cookie: ravi })).status, 404);
  assert.equal((await s.call("PUT", at, { cookie: ravi, json: report() })).status, 404);
  assert.equal((await s.call("POST", `${at}/transition`, { cookie: ravi, json: { to: "submitted" } })).status, 404);
  assert.equal((await s.upload(id, ravi, "%PDF-1.7 x")).status, 404);
  assert.equal((await s.call("PUT", "/api/resources/p-firn-dml", { cookie: ravi, json: report() })).status, 403, "published records are readable, not writable");
});

test("the review cannot be skipped, self-approved or raced", async () => {
  const s = await setup();
  const asha = await s.login("asha"), meera = await s.login("meera"), kabir = await s.login("kabir");
  const id = await create(s, asha);
  const move = (rid: string, to: string, cookie: string) => s.call("POST", `/api/resources/${rid}/transition`, { cookie, json: { to } });
  for (const to of ["approved", "published", "archived", "under_review"]) assert.equal((await move(id, to, asha)).status, 403, to);
  assert.equal((await move(id, "published", meera)).status, 409);
  assert.equal((await s.call("POST", `/api/resources/${id}/transition`, { cookie: asha, json: { to: "draft" } })).status, 422);
  await move(id, "submitted", asha);
  assert.equal((await s.call("PUT", `/api/resources/${id}`, { cookie: asha, json: report() })).status, 409, "no edits after submission");
  assert.equal((await s.upload(id, asha, "%PDF-1.7 x")).status, 409, "no file swap after submission");
  const own = await create(s, meera);
  await move(own, "submitted", meera);
  assert.equal((await move(own, "under_review", meera)).status, 403, "admins cannot review their own");
  const race = await Promise.all([meera, kabir, meera, kabir].map((c) => move(id, "under_review", c)));
  assert.equal(race.filter((r) => r.status === 200).length, 1);
});

test("uploads: disguised, oversized, lying and path-crafted files are refused and leave nothing behind", async () => {
  const s = await setup();
  const asha = await s.login("asha");
  const id = await create(s, asha);
  const html = "<html><script>alert(1)</script></html>";
  for (const [bytes, name] of [[html, "report.pdf"], ["<svg xmlns='http://www.w3.org/2000/svg' onload='alert(1)'/>", "map.csv"], ["\n\n <?xml version='1.0'?>,\n", "a.csv"], ["MZ\x90\x00\x03", "setup.pdf"], ["#!/bin/sh\nrm -rf /\n", "run.csv"], ["", "empty.pdf"], ["a,b\n<script>alert(1)</script>\n", "x.csv"]] as const) {
    assert.equal((await s.upload(id, asha, bytes, name)).status, 415, name);
  }
  assert.equal((await s.upload(id, asha, Buffer.concat([Buffer.from("%PDF-"), Buffer.alloc(1024 * 1024)]))).status, 413);
  const big = Buffer.concat([Buffer.from("%PDF-"), Buffer.alloc(1024 * 1024 + 10)]);
  const lied = await s.call("PUT", `/api/resources/${id}/file`, { cookie: asha, body: big, headers: { "content-length": "10", "x-file-name": "a.pdf" } });
  assert.equal(lied.status, 413, "the real size is counted");
  assert.deepEqual(readdirSync(s.config.filesDir), [], "no leftovers");
  const ok = await s.upload(id, asha, "%PDF-1.7 fine", "../../../etc/passwd\r\nSet-Cookie: a=b\u202Efdp.exe");
  const { name } = await ok.json();
  assert.match(name, /^[\p{L}\p{N} _-]+\.pdf$/u);
  assert.equal(readdirSync(s.config.filesDir).length, 1);
  const dl = await s.call("GET", `/api/resources/${id}/file`, { cookie: asha });
  assert.match(dl.headers.get("content-disposition")!, /^attachment/);
  assert.match(dl.headers.get("content-security-policy")!, /sandbox/);
  assert.equal(dl.headers.get("x-content-type-options"), "nosniff");
  assert.equal((await s.call("GET", `/api/resources/${id}/file`)).status, 404, "a draft's file is as hidden as the draft");
});

test("sessions: stolen database rows, old tokens, disabled users and signed-out cookies are useless", async () => {
  const s = await setup();
  const cookie = await s.login("asha");
  const who = async (c: string) => (await (await s.call("GET", "/api/session", { cookie: c })).json()).user;
  assert.equal((await who(cookie)).role, "researcher");
  const { token_hash } = s.db.prepare("SELECT token_hash FROM sessions").get() as { token_hash: string };
  assert.equal(await who(`polaris=${token_hash}`), null);
  assert.equal(await who(`polaris=${"a".repeat(5000)}`), null);
  const fixed = await s.call("POST", "/api/session", { cookie: "polaris=attacker-chosen", json: { email: "asha@polaris.test", password: PASSWORD } });
  assert.ok(!fixed.headers.get("set-cookie")!.includes("attacker-chosen"), "no session fixation");
  assert.match(fixed.headers.get("set-cookie")!, /HttpOnly/i);
  assert.match(fixed.headers.get("set-cookie")!, /SameSite=Strict/i);
  await s.call("DELETE", "/api/session", { cookie });
  assert.equal(await who(cookie), null);
  const again = await s.login("asha");
  s.db.exec("UPDATE sessions SET seen_at = 0");
  assert.equal(await who(again), null, "idle sessions end");
  const third = await s.login("asha"), meera = await s.login("meera");
  const { id } = s.db.prepare("SELECT id FROM users WHERE email = 'asha@polaris.test'").get() as { id: string };
  await s.call("PATCH", `/api/admin/users/${id}`, { cookie: meera, json: { active: false } });
  assert.equal(await who(third), null, "disabling an account ends its sessions");
});

test("password guessing is slowed, and does not reveal which accounts exist", async () => {
  const s = await setup({ rateLimit: true });
  const attempt = (email: string) => s.call("POST", "/api/session", { json: { email, password: "wrong-password-here" } });
  const a = await attempt("asha@polaris.test"), b = await attempt("nobody@polaris.test");
  assert.deepEqual([a.status, await a.json()], [b.status, await b.json()]);
  const codes: number[] = [];
  for (let i = 0; i < 12; i++) codes.push((await attempt("asha@polaris.test")).status);
  assert.ok(codes.includes(429));
  const right = await s.call("POST", "/api/session", { json: { email: "asha@polaris.test", password: PASSWORD } });
  assert.equal(right.status, 429, "even the right password waits once the limit is hit");
  const time = async (email: string) => {
    const t = performance.now();
    const free = await setup();
    const base = performance.now() - t;
    void base;
    const t0 = performance.now();
    await free.call("POST", "/api/session", { json: { email, password: "wrong-password-here" } });
    return performance.now() - t0;
  };
  const [known, unknown] = [await time("asha@polaris.test"), await time("nobody@polaris.test")];
  assert.ok(Math.max(known, unknown) / Math.min(known, unknown) < 3, `timing gap ${known} vs ${unknown}`);
});

test("oversized, malformed and deeply nested bodies fail cleanly", async () => {
  const s = await setup();
  const asha = await s.login("asha");
  const send = (body: string) => s.call("POST", "/api/resources", { cookie: asha, body, headers: { "content-type": "application/json" } });
  assert.equal((await send("{")).status, 400);
  assert.equal((await send('"' + "a".repeat(70_000) + '"')).status, 413);
  assert.equal((await send("[".repeat(30_000) + "]".repeat(30_000))).status, 422);
  assert.equal((await send("null")).status, 422);
  assert.equal((await s.call("POST", "/api/resources", { cookie: asha, json: report({ title: "Hidden \u202Etxt.exe name" }) })).status, 422, "no direction-override spoofing");
  assert.equal((await s.call("POST", "/api/resources", { cookie: asha, json: report({ cover: "https://evil.example/x.png" }) })).status, 422);
  const t = performance.now();
  await s.call("GET", `/api/resources?q=${"a%20".repeat(66)}`);
  assert.ok(performance.now() - t < 500);
});

test("markup in a record is stored as text and returned as JSON, never as a page", async () => {
  const s = await setup();
  const asha = await s.login("asha");
  const id = await create(s, asha, { title: "<img src=x onerror=alert(1)> notes" });
  const r = await s.call("GET", `/api/resources/${id}`, { cookie: asha });
  assert.match(r.headers.get("content-type")!, /application\/json/);
  assert.equal(r.headers.get("x-content-type-options"), "nosniff");
  assert.equal((await r.json()).resource.title, "<img src=x onerror=alert(1)> notes");
});

test("rate limiter memory is bounded and IPv6 neighbours share a bucket", () => {
  const l = new RateLimiter(5, 1000, 100);
  for (let i = 0; i < 10_000; i++) l.take(`k${i}`);
  assert.ok(l.size <= 100);
  assert.equal(rateKey("2001:db8:1:2::1"), rateKey("2001:db8:1:2:ffff::9"));
  assert.notEqual(rateKey("2001:db8:1:2::1"), rateKey("2001:db8:1:3::1"));
  assert.equal(rateKey("::ffff:10.0.0.7"), "10.0.0.7");
  assert.equal(sniff(Buffer.from([0xc3])), null);
});
