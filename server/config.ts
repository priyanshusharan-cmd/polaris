import { resolve } from "node:path";

export interface Config {
  port: number;
  host: string;
  /** SQLite file, or ":memory:" in tests */
  dbPath: string;
  /** Uploaded files live here, outside the served site */
  filesDir: string;
  /** Static site written by `npm run build` */
  siteDir: string;
  /** The one origin browsers may send changes from, e.g. https://polaris.example.org */
  publicOrigin: string;
  /** Number of reverse proxies in front of the app whose X-Forwarded-For entries can be believed */
  trustedProxies: number;
  maxUploadBytes: number;
  /** Seed three demo accounts and print their one-time passwords */
  demo: boolean;
  /** Turned off only by the load test, never through the environment */
  rateLimit: boolean;
}

function int(name: string, fallback: number, min: number, max: number) {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${name} must be a whole number from ${min} to ${max}`);
  return n;
}

export function loadConfig(): Config {
  const port = int("PORT", 8787, 1, 65535);
  const publicOrigin = process.env.PUBLIC_ORIGIN || `http://localhost:${port}`;
  const url = new URL(publicOrigin);
  if (url.origin !== publicOrigin) throw new Error("PUBLIC_ORIGIN must be a bare origin such as https://polaris.example.org");
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !local) throw new Error("PUBLIC_ORIGIN must use https outside localhost");
  const data = resolve(process.env.DATA_DIR || "data");
  return {
    port,
    host: process.env.HOST || "127.0.0.1",
    dbPath: resolve(data, "polaris.db"),
    filesDir: resolve(data, "files"),
    siteDir: resolve(process.env.SITE_DIR || "out"),
    publicOrigin,
    trustedProxies: int("TRUSTED_PROXIES", 0, 0, 5),
    maxUploadBytes: int("MAX_UPLOAD_MB", 50, 1, 2048) * 1024 * 1024,
    demo: process.env.POLARIS_DEMO === "1",
    rateLimit: true,
  };
}
