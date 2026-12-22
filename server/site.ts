import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, type Stats } from "node:fs";
import { extname, join, relative, sep } from "node:path";
import type { Handler } from "hono";
import type { Config } from "./config.ts";
import { streamFile } from "./stream.ts";

const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".svg": "image/svg+xml",
  ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".ico": "image/x-icon", ".woff2": "font/woff2", ".mp4": "video/mp4", ".xml": "application/rss+xml; charset=utf-8",
};

/**
 * Serves the static export. Every file is listed once at start-up, and a request can only name
 * something on that list, so there is no path arithmetic for a crafted address to break.
 */
export function siteHandler(config: Config): Handler {
  const files = new Map<string, { path: string; type: string; info: Stats; csp?: string }>();
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, e.name);
      if (e.isDirectory()) walk(path);
      else if (e.isFile() && types[extname(e.name)]) {
        const url = "/" + relative(config.siteDir, path).split(sep).join("/");
        const type = types[extname(e.name)];
        const csp = type.startsWith("text/html") ? pagePolicy(readFileSync(path, "utf8")) : undefined;
        files.set(url, { path, type, info: statSync(path), csp });
      }
    }
  };
  try {
    walk(config.siteDir);
  } catch {
    if (config.dbPath !== ":memory:") console.warn(`No built site at ${config.siteDir}; serving the API only. Run "npm run build:app" to add it.`);
  }

  return (c) => {
    let path: string;
    try {
      path = decodeURIComponent(new URL(c.req.url).pathname);
    } catch {
      return c.text("Bad address", 400);
    }
    const hit = files.get(path) ?? files.get(path.endsWith("/") ? `${path}index.html` : `${path}/index.html`);
    const file = hit ?? files.get("/404.html");
    if (!file) return c.text("Not found", 404);
    const etag = `"${file.info.size.toString(36)}-${Math.round(file.info.mtimeMs).toString(36)}"`;
    c.header("Content-Type", file.type);
    c.header("ETag", etag);
    c.header("Cache-Control", path.startsWith("/_next/static/") ? "public, max-age=31536000, immutable" : "public, max-age=0, must-revalidate");
    if (file.csp) c.header("Content-Security-Policy", file.csp);
    if (hit && c.req.header("if-none-match") === etag) return c.body(null, 304);
    c.header("Content-Length", String(file.info.size));
    return c.body((c.req.raw.method === "HEAD" ? null : streamFile(file.path)) as ReadableStream, hit ? 200 : 404);
  };
}

/** Only this page's own inline scripts may run, each allowed by its hash. */
export function pagePolicy(html: string) {
  const hashes = new Set<string>();
  for (const [, attrs, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (!/\bsrc=/.test(attrs) && code) hashes.add(`'sha256-${createHash("sha256").update(code).digest("base64")}'`);
  }
  return [
    "default-src 'self'",
    `script-src 'self' ${[...hashes].join(" ")}`.trim(),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "media-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}
