import type { Resource } from "./types.ts";

/** Published records as RSS and JSON Feed, so any website can carry them without copying by hand. */
const xml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);
const link = (site: string, r: Resource) => `${site}/archive/item/?id=${encodeURIComponent(r.id)}`;
const latest = (all: Resource[]) => all.filter((r) => r.status === "published").sort((a, b) => b.date.localeCompare(a.date)).slice(0, 50);
const about = "New reports, datasets, papers, photographs, films and activities from India's polar programme.";

export function rss(site: string, all: Resource[]) {
  const items = latest(all).map(
    (r) =>
      `<item><title>${xml(r.title)}</title><link>${xml(link(site, r))}</link><guid isPermaLink="false">${xml(r.id)}</guid><pubDate>${new Date(r.date).toUTCString()}</pubDate><category>${xml(r.type)}</category><description>${xml(r.summary)}</description></item>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Polaris</title><link>${xml(site)}/</link><atom:link href="${xml(site)}/feed.xml" rel="self" type="application/rss+xml"/><description>${xml(about)}</description><language>en-IN</language>${items.join("")}</channel></rss>\n`;
}

export function jsonFeed(site: string, all: Resource[]) {
  return JSON.stringify({
    version: "https://jsonfeed.org/version/1.1",
    title: "Polaris",
    home_page_url: `${site}/`,
    feed_url: `${site}/feed.json`,
    description: about,
    language: "en-IN",
    items: latest(all).map((r) => ({
      id: r.id, url: link(site, r), title: r.title, content_text: r.summary, date_published: `${r.date}T00:00:00Z`, tags: r.tags,
      authors: r.authors.map((name) => ({ name })), ...(r.cover ? { image: `${site}${r.cover}-960.jpg` } : {}),
      _polaris: { type: r.type, layer: r.stratum, height_m: r.heightM, access: r.access },
    })),
  });
}
