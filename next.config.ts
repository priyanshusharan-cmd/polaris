import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

// GitHub Pages serves the site from /polaris; locally and in the container it runs at the root.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || undefined;

export default function config(phase: string): NextConfig {
  const dev = phase === PHASE_DEVELOPMENT_SERVER;
  return {
    images: { unoptimized: true },
    trailingSlash: true,
    basePath,
    assetPrefix: basePath,
    // The built site is plain files. In development, `npm run dev:app` also passes /api to the server.
    ...(dev
      ? { skipTrailingSlashRedirect: true, rewrites: async () => [{ source: "/api/:path*", destination: "http://127.0.0.1:8787/api/:path*" }] }
      : { output: "export" }),
  };
}
