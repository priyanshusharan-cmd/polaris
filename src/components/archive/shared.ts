import type { ActivityKind, Region, Resource } from "@/lib/types";
import { photos } from "@/data/photos";

export const regionLabel: Record<Region, string> = {
  antarctic: "Antarctica",
  arctic: "Arctic",
  himalaya: "Himalaya",
  "southern-ocean": "Southern Ocean",
};

export const typeNames = {
  report: "Report",
  dataset: "Dataset",
  publication: "Publication",
  media: "Media",
  activity: "Activity",
} as const;

export const ease = [0.22, 1, 0.36, 1] as const;

/** Uploaded resources may lack a cover: fall back to a neutral photograph */
export function coverOf(r: Resource): string {
  return r.cover ?? photos.icebergGrey;
}

export function formatDuration(sec?: number) {
  if (!sec) return "";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function creditOf(r: Resource): string {
  return r.type === "media" ? r.credit : r.authors.join(", ");
}

export const activityNames: Record<ActivityKind, string> = {
  "open-day": "Open day",
  exhibition: "Exhibition",
  lecture: "Lecture",
  school: "For schools",
  workshop: "Workshop",
  ceremony: "Ceremony",
};

const day = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-IN", o);
/** "28 February 2027", or "3 August to 6 September 2026" */
export function formatSpan(from: string, to?: string) {
  const full = { day: "numeric", month: "long", year: "numeric" } as const;
  if (!to || to === from) return day(from, full);
  const sameYear = from.slice(0, 4) === to.slice(0, 4);
  return `${day(from, sameYear ? { day: "numeric", month: "long" } : full)} to ${day(to, full)}`;
}
