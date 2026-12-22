import { SITE_URL } from "@/lib/base";
import { formatSpan } from "@/components/archive/shared";
import { expeditionById } from "@/data/expeditions";
import type { Channel, Resource, ResourceType } from "@/lib/types";

export const tones = ["Informative", "Curious", "Celebratory"] as const;
export type Tone = (typeof tones)[number];

export const channelMeta: Record<Channel, { label: string; limit?: number; tags: number }> = {
  instagram: { label: "Instagram", limit: 2200, tags: 6 },
  x: { label: "X", limit: 280, tags: 2 },
  linkedin: { label: "LinkedIn", limit: 3000, tags: 3 },
  youtube: { label: "YouTube", limit: 1500, tags: 2 },
  website: { label: "Website", tags: 0 },
};

const hooks: Record<Tone, Record<ResourceType, string>> = {
  Informative: {
    report: "New report in the Polaris archive:",
    dataset: "New open dataset from the field:",
    publication: "New publication from Indian polar science:",
    media: "New from the polar archive:",
    activity: "On the calendar:",
  },
  Curious: {
    report: "What does a full season on the ice look like on paper?",
    dataset: "What do the numbers say when the ice is the lab?",
    publication: "What did our polar teams find out this time?",
    media: "Ever wondered what the poles look like up close?",
    activity: "Want to meet the people who work on the ice?",
  },
  Celebratory: {
    report: "Out now: a season of work, written up.",
    dataset: "Out now: months of measurements, ready to use.",
    publication: "Out now: new results from our polar teams.",
    media: "Out now: fresh from the field.",
    activity: "Everyone is welcome.",
  },
};

const regionTag: Record<string, string> = {
  antarctic: "#Antarctica",
  arctic: "#Arctic",
  himalaya: "#Himalaya",
  "southern-ocean": "#SouthernOcean",
};

const camel = (s: string) => "#" + s.split(/[^a-z0-9]+/i).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join("");

export function hashtagsFor(r: Resource, channel: Channel): string[] {
  const n = channelMeta[channel].tags;
  const exp = r.expeditionId ? expeditionById(r.expeditionId) : undefined;
  const list = ["#PolarScience", "#NCPOR", exp ? regionTag[exp.region] : "#Antarctica", ...r.tags.map(camel)];
  return Array.from(new Set(list)).slice(0, n);
}

const SITE = SITE_URL.replace("https://", "");
export const resourceLink = (r: Resource) => `${SITE}/archive/item/?id=${encodeURIComponent(r.id)}`;

function firstSentence(s: string) {
  const m = s.match(/^.*?[.!?](\s|$)/);
  return (m ? m[0] : s).trim();
}

function clip(s: string, max: number) {
  if (s.length <= max) return s;
  if (max <= 1) return "";
  return s.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
}

function lead(r: Resource): string {
  switch (r.type) {
    case "dataset":
      return `${r.variables.length} variables, ${r.format}, ${r.temporal}.`;
    case "report":
      return `${r.pages} pages.`;
    case "publication":
      return r.journal + (r.volume ? ` ${r.volume}.` : ".");
    case "activity":
      return `${formatSpan(r.date, r.endDate)}, ${r.place}.`;
    default:
      return r.kind === "video" ? "Watch the footage." : "See the photographs.";
  }
}

/** Deterministic copy for a channel and tone. The tone index cycles through `tones`. */
export function generatePost(r: Resource, channel: Channel, toneIdx: number): string {
  const tone = tones[((toneIdx % 3) + 3) % 3];
  const hook = hooks[tone][r.type];
  const exp = r.expeditionId ? expeditionById(r.expeditionId) : undefined;
  const tags = hashtagsFor(r, channel).join(" ");
  const link = resourceLink(r);
  const sentence = firstSentence(r.summary);
  const expLine = exp ? `From ${exp.code}, ${exp.season}.` : "From the Polaris archive.";
  const open = r.type === "activity" ? "" : r.access === "open" ? "Open access." : "Access on request.";

  switch (channel) {
    case "x": {
      const fixed = `${hook} ${r.title}\n\n\n${link}\n${tags}`;
      const room = 280 - fixed.length - 2;
      const body = room > 30 ? clip(sentence, room) : "";
      let t = `${hook} ${r.title}\n\n${body}${body ? "\n" : ""}${link}\n${tags}`;
      if (t.length > 280) t = `${clip(hook + " " + r.title, 280 - link.length - tags.length - 4)}\n${link}\n${tags}`;
      return t;
    }
    case "instagram":
      return `${hook}\n\n${r.title}\n\n${sentence} ${lead(r)}\n${expLine} ${open}\n\nLink in bio.\n\n${tags}`;
    case "linkedin":
      return `${hook} ${r.title}\n\n${r.summary}\n\n${expLine} ${lead(r)} ${open}\n\nRead more: ${link}\n\n${tags}`;
    case "youtube":
      return `${hook}\n\n${r.title}. ${sentence}\n\n${expLine} ${open}\nFull details: ${link}\n\n${tags}`;
    case "website":
      return `${r.title}\n\n${r.summary}\n\n${expLine} ${lead(r)} ${open}`;
  }
}

export const extractHashtags = (t: string) => Array.from(t.matchAll(/#\w+/g)).map((m) => m[0]);
