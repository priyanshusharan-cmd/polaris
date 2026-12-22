/** Attacks that need a real connection: crafted bytes, hang-ups, slow clients. */
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import type { Server } from "node:http";
import { connect } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { serve } from "@hono/node-server";
import { hashToken } from "../security.ts";
import { ORIGIN, report, setup } from "./helpers.ts";

const create = async (s: Awaited<ReturnType<typeof setup>>, cookie: string) => (await (await s.call("POST", "/api/resources", { cookie, json: report() })).json()).resource.id as string;

const servers: Server[] = [];
after(() => servers.forEach((s) => (s.closeAllConnections(), s.close())));
async function listen(over = {}, serverOptions = {}) {
  const siteDir = await mkdtemp(join(tmpdir(), "polaris-site-"));
  await mkdir(join(siteDir, "archive"));
  await writeFile(join(siteDir, "index.html"), "<!doctype html><script>let ok=1</script><script src=/a.js></script>");
  await writeFile(join(siteDir, "archive", "index.html"), "<!doctype html>archive");
  await writeFile(join(siteDir, "404.html"), "<!doctype html>lost");
  await writeFile(join(siteDir, ".env"), "SECRET=1");
  await writeFile(join(siteDir, "..", "outside.html"), "outside").catch(() => {});
  const s = await setup({ siteDir, ...over });
  const server = await new Promise<Server>((ok) => {
    const it = serve({ fetch: s.app.fetch, port: 0, hostname: "127.0.0.1", serverOptions }, () => ok(it as Server));
  });
  servers.push(server);
  return { ...s, server, port: (server.address() as { port: number }).port };
}
const rawRequest = (port: number, text: string, wait = 1500) =>
  new Promise<string>((ok) => {
    let out = "";
    const c = connect(port, "127.0.0.1", () => c.write(text));
    c.on("data", (d) => (out += d));
    c.on("close", () => ok(out));
    c.on("error", () => ok(out));
    setTimeout(() => c.destroy(), wait);
  });

test("path traversal and dotfiles never leave the site folder", async () => {
  const { port } = await listen();
  for (const p of ["/../outside.html", "/..%2foutside.html", "/%2e%2e/outside.html", "/archive/..%5c..%5coutside.html", "/.env", "//etc/passwd", "/%00index.html", "/index.html%00.png", "/%c0%ae%c0%ae/outside.html", "/....//outside.html"]) {
    const r = await rawRequest(port, `GET ${p} HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n`);
    assert.match(r, /^HTTP\/1\.1 (404|400)/, p);
    assert.ok(!r.includes("SECRET") && !/\r\n\r\n.*outside/s.test(r), p);
  }
});

test("pages carry a policy that allows only their own scripts", async () => {
  const { port } = await listen();
  const r = await fetch(`http://127.0.0.1:${port}/`);
  const csp = r.headers.get("content-security-policy")!;
  assert.match(csp, /script-src 'self' 'sha256-/);
  assert.ok(!/script-src[^;]*unsafe/.test(csp));
  assert.match(csp, /frame-ancestors 'none'/);
  assert.equal(r.headers.get("x-frame-options"), "DENY");
});

test("request smuggling and header splitting are rejected by the parser", async () => {
  const { port } = await listen();
  const both = await rawRequest(port, "POST /api/session HTTP/1.1\r\nHost: x\r\nContent-Length: 4\r\nTransfer-Encoding: chunked\r\n\r\n0\r\n\r\nGET /api/admin/users HTTP/1.1\r\nHost: x\r\n\r\n");
  assert.match(both, /^HTTP\/1\.1 400/);
  const huge = await rawRequest(port, `GET / HTTP/1.1\r\nHost: x\r\nX-A: ${"a".repeat(40_000)}\r\n\r\n`);
  assert.match(huge, /^HTTP\/1\.1 431/);
});

test("a faked X-Forwarded-For does not dodge the limits", async () => {
  const { port } = await listen({ rateLimit: true });
  const codes = await Promise.all(
    Array.from({ length: 80 }, (_, i) => fetch(`http://127.0.0.1:${port}/api/session`, { method: "DELETE", headers: { origin: ORIGIN, "x-forwarded-for": `10.0.0.${i}` } }).then((r) => r.status)),
  );
  assert.ok(codes.filter((c) => c === 429).length >= 15);
});

test("hanging up mid-download and flooding HEAD requests leak no file handles", async () => {
  const s = await listen({ maxUploadBytes: 8 * 1024 * 1024 });
  const asha = await s.login("asha");
  const id = await create(s, asha);
  assert.equal((await s.upload(id, asha, Buffer.concat([Buffer.from("%PDF-1.7"), Buffer.alloc(6 * 1024 * 1024)]))).status, 201);
  s.db.prepare("UPDATE resources SET status = 'published' WHERE id = ?").run(id);
  const handles = () => readdirSync("/dev/fd").length;
  const before = handles();
  const url = `http://127.0.0.1:${s.port}`;
  for (let round = 0; round < 5; round++) {
    await Promise.all(
      Array.from({ length: 30 }, async (_, i) => {
        if (i % 3 === 0) return void (await fetch(`${url}/api/resources/${id}/file`, { method: "HEAD" }));
        if (i % 3 === 1) return void (await fetch(`${url}/`, { method: "HEAD" }));
        const stop = new AbortController();
        const r = await fetch(`${url}/api/resources/${id}/file`, { signal: stop.signal });
        await r.body!.getReader().read();
        stop.abort();
      }),
    );
  }
  await new Promise((ok) => setTimeout(ok, 400));
  assert.ok(handles() - before < 60, `${handles() - before} handles left open`);
  const whole = await fetch(`${url}/api/resources/${id}/file`);
  assert.equal((await whole.arrayBuffer()).byteLength, 6 * 1024 * 1024 + 8, "the server is still well");
});

test("a client that trickles its headers is cut off", async () => {
  const { port } = await listen({}, { headersTimeout: 300, requestTimeout: 600, connectionsCheckingInterval: 100 });
  const t = performance.now();
  const r = await rawRequest(port, "GET / HTTP/1.1\r\nHost: x\r\nX-Slow: ", 5_000);
  assert.ok(performance.now() - t < 3_000);
  assert.match(r, /^HTTP\/1\.1 408/);
});

test("tokens are stored only as digests", async () => {
  const s = await setup();
  const cookie = await s.login("asha");
  const token = cookie.split("=")[1];
  const rows = JSON.stringify(s.db.prepare("SELECT * FROM sessions").all());
  assert.ok(!rows.includes(token) && rows.includes(hashToken(token)));
});
