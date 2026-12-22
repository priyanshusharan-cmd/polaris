import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../app.ts";
import type { Config } from "../config.ts";
import { openDb } from "../db.ts";
import { hashPassword, newId } from "../security.ts";

export const ORIGIN = "http://localhost:8787";
export const PASSWORD = "glacier-lantern-47";

export const testConfig = (over: Partial<Config> = {}): Config => ({
  port: 0, host: "127.0.0.1", dbPath: ":memory:", filesDir: mkdtempSync(join(tmpdir(), "polaris-files-")),
  siteDir: "/nonexistent", publicOrigin: ORIGIN, trustedProxies: 0, maxUploadBytes: 1024 * 1024, demo: false, rateLimit: false, ...over,
});

const hashed = hashPassword(PASSWORD);

export async function setup(over: Partial<Config> = {}) {
  const config = testConfig(over);
  const db = openDb(":memory:");
  const { app } = createApp({ db, config });
  for (const [email, role] of [["asha@polaris.test", "researcher"], ["ravi@polaris.test", "researcher"], ["meera@polaris.test", "admin"], ["kabir@polaris.test", "admin"]]) {
    db.prepare("INSERT INTO users (id, email, name, role, password, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(newId("usr"), email, email.split("@")[0], role, await hashed, "2026-01-01");
  }

  const call = (method: string, path: string, opts: { cookie?: string; json?: unknown; headers?: Record<string, string>; body?: BodyInit } = {}) =>
    app.request(path, {
      method,
      headers: {
        ...(method === "GET" ? {} : { origin: ORIGIN }),
        ...(opts.json !== undefined ? { "content-type": "application/json" } : {}),
        ...(opts.cookie ? { cookie: opts.cookie } : {}),
        ...opts.headers,
      },
      body: opts.json !== undefined ? JSON.stringify(opts.json) : opts.body,
    });

  const login = async (name: string) => {
    const r = await call("POST", "/api/session", { json: { email: `${name}@polaris.test`, password: PASSWORD } });
    if (r.status !== 200) throw new Error(`login failed: ${r.status}`);
    return r.headers.get("set-cookie")!.split(";")[0];
  };

  const upload = (id: string, cookie: string, bytes: Uint8Array | string, name = "report.pdf") => {
    const buf = Buffer.from(bytes);
    return call("PUT", `/api/resources/${id}/file`, { cookie, body: buf, headers: { "content-length": String(buf.length), "x-file-name": encodeURIComponent(name) } });
  };

  return { app, db, config, call, login, upload };
}

export const report = (over: Record<string, unknown> = {}) => ({
  type: "report", title: "Winter traverse field notes", summary: "Snow temperature, density and wind crust thickness along the winter traverse route.",
  authors: ["A. Sen"], date: "2026-11-02", tags: ["snow"], access: "open", stratum: "surface", heightM: 1, pages: 12, format: "PDF", sizeMb: 1, ...over,
});
