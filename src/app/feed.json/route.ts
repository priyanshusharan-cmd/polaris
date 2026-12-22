import { resources } from "@/data/resources";
import { SITE_URL } from "@/lib/base";
import { jsonFeed } from "@/lib/feed";

export const dynamic = "force-static";
export const GET = () => new Response(jsonFeed(SITE_URL, resources), { headers: { "Content-Type": "application/feed+json; charset=utf-8" } });
