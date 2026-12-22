import { randomBytes } from "node:crypto";
import { serve } from "@hono/node-server";
import type { Server } from "node:http";
import { createApp } from "./app.ts";
import { loadConfig } from "./config.ts";
import { openDb } from "./db.ts";
import { hashPassword, newId, passwordProblem } from "./security.ts";

const config = loadConfig();
const db = openDb(config.dbPath);

const { n } = db.prepare("SELECT count(*) AS n FROM users").get() as { n: number };
if (n === 0) {
  const add = async (email: string, name: string, role: string, password: string) =>
    db.prepare("INSERT INTO users (id, email, name, role, password, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(
      newId("usr"), email, name, role, await hashPassword(password), new Date().toISOString(),
    );
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    const problem = passwordProblem(ADMIN_PASSWORD, ADMIN_EMAIL);
    if (problem) throw new Error(`ADMIN_PASSWORD: ${problem}`);
    await add(ADMIN_EMAIL.toLowerCase(), "Administrator", "admin", ADMIN_PASSWORD);
    console.log(`Created the first admin, ${ADMIN_EMAIL}. ADMIN_PASSWORD can now be removed from the environment.`);
  } else if (config.demo) {
    for (const [name, role] of [["Demo researcher", "researcher"], ["Demo admin", "admin"]]) {
      const password = randomBytes(12).toString("base64url");
      await add(`${role}@polaris.test`, name, role, password);
      console.log(`Demo account  ${role}@polaris.test  ${password}`);
    }
  } else {
    console.warn("There are no accounts yet. Set ADMIN_EMAIL and ADMIN_PASSWORD and start again to create the first admin.");
  }
}

const { app, sweep } = createApp({ db, config });
sweep();
const timer = setInterval(sweep, 3_600_000);

// Slow clients cannot hold connections open: headers within 10 s, a whole request within 2 minutes,
// and the check runs every 5 s instead of Node's default of 30.
const serverOptions = { headersTimeout: 10_000, requestTimeout: 120_000, keepAliveTimeout: 5_000, connectionsCheckingInterval: 5_000 };

const server = serve({ fetch: app.fetch, port: config.port, hostname: config.host, serverOptions }, (a) =>
  console.log(`Polaris is running at ${config.publicOrigin} (listening on ${a.address}:${a.port})`),
) as Server;

server.maxRequestsPerSocket = 1_000;
server.maxConnections = 2_000;

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    clearInterval(timer);
    server.close(() => {
      db.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 8_000).unref();
  });
}
