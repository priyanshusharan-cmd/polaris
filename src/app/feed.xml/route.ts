import { resources } from "@/data/resources";
import { SITE_URL } from "@/lib/base";
import { rss } from "@/lib/feed";

export const dynamic = "force-static";
export const GET = () => new Response(rss(SITE_URL, resources), { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
