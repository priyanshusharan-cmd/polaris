import type { Region, Resource } from "@/lib/types";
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
