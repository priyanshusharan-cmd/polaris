/**
 * Load test against a real server process on a temporary database.
 *   npm run loadtest
 * Opens many connections at once against the busiest addresses, and fails on any error or a slow tail.
 */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { serve } from "@hono/node-server";
import { createApp } from "../app.ts";
import { openDb } from "../db.ts";
import { testConfig } from "./helpers.ts";

if (process.argv[2] === "serve") {
  const dir = process.argv[3];
  const db = openDb(join(dir, "load.db"));
  const { app } = createApp({ db, config: testConfig({ siteDir: "out", dbPath: join(dir, "load.db") }) });
  serve({ fetch: app.fetch, port: 0, hostname: "127.0.0.1" }, (a) => process.send?.({ port: a.port }));
} else {
  const dir = mkdtempSync(join(tmpdir(), "polaris-load-"));
  const child = spawn(process.execPath, [import.meta.filename, "serve", dir], { stdio: ["ignore", "inherit", "inherit", "ipc"] });
  const port = await new Promise<number>((ok) => child.once("message", (m) => ok((m as { port: number }).port)));
  const runs: [string, number, number][] = [["/api/resources?q=ice&sort=height", 200, 8], ["/api/resources/p-firn-dml", 200, 8], ["/api/health", 500, 6], ["/", 200, 6]];
  let bad = false;
  for (const [path, connections, seconds] of runs) {
    const r = await hammer(port, path, connections, seconds);
    bad ||= r.errors > 0 || r.p99 > 1000;
    console.log(`${path.padEnd(36)} ${String(connections).padStart(4)} connections  ${String(Math.round(r.ok / seconds)).padStart(6)} req/s  p50 ${r.p50.toFixed(0)} ms  p99 ${r.p99.toFixed(0)} ms  errors ${r.errors}`);
  }
  child.kill();
  rmSync(dir, { recursive: true, force: true });
  process.exit(bad ? 1 : 0);
}

async function hammer(port: number, path: string, connections: number, seconds: number) {
  const agent = new http.Agent({ keepAlive: true, maxSockets: connections });
  const end = performance.now() + seconds * 1000;
  const times: number[] = [];
  let errors = 0;
  const one = () =>
    new Promise<void>((ok) => {
      const t = performance.now();
      const req = http.get({ port, host: "127.0.0.1", path, agent }, (res) => {
        res.resume();
        res.on("end", () => (res.statusCode === 200 ? times.push(performance.now() - t) : errors++, ok()));
      });
      req.on("error", () => (errors++, ok()));
    });
  await Promise.all(Array.from({ length: connections }, async () => { while (performance.now() < end) await one(); }));
  agent.destroy();
  times.sort((a, b) => a - b);
  const at = (p: number) => times[Math.floor(times.length * p)] ?? Infinity;
  return { ok: times.length, errors, p50: at(0.5), p99: at(0.99) };
}
