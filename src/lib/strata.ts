import type { Stratum } from "./types";

export interface Layer {
  id: Stratum;
  name: string;
  hindi: string;
  /** Completes "Collected ... " */
  where: string;
  color: string;
}

export const layers: Layer[] = [
  { id: "air", name: "Air", hindi: "वायु", where: "above the ground", color: "#1f74c4" },
  { id: "surface", name: "Surface", hindi: "धरातल", where: "at the surface", color: "#8fb9cd" },
  { id: "ice", name: "Ice", hindi: "हिम", where: "inside the ice", color: "#3f9fd0" },
  { id: "sea", name: "Sea", hindi: "सागर", where: "under the sea surface", color: "#07507f" },
  { id: "bed", name: "Bed", hindi: "तल", where: "in the rock and sediment", color: "#8a4a30" },
];

export const layerOf = (id: Stratum) => layers.find((l) => l.id === id)!;

/** "+110 km", "−68 m": a real minus sign, and never more precision than the number has. */
export function formatHeight(m: number, live = false) {
  const a = Math.abs(m);
  const sign = m > 0 ? "+" : m < 0 ? "−" : "";
  if (a >= 10_000) return `${sign}${Math.round(a / 1000).toLocaleString("en-IN")} km`;
  if (live && a < 20) return a < 0.05 ? "0 m" : `${sign}${a.toFixed(1)} m`;
  if (a >= 1) return `${sign}${Math.round(a).toLocaleString("en-IN")} m`;
  return "0 m";
}

/* ───────── the small section used on record pages and in the upload form ───────── */

/** Greatest height or depth the strip can show for each layer, in metres. */
const reach: Record<Stratum, number> = { air: 1_000_000, surface: 100, ice: 4000, sea: 6000, bed: 8000 };
const order: Stratum[] = ["air", "surface", "ice", "sea", "bed"];
const lg = (m: number) => Math.log10(1 + Math.abs(m));

/** 0..1 from the top of the strip. Each layer has a fifth of it, on a log scale. */
export function toStrip(layer: Stratum, m: number) {
  const k = Math.min(1, lg(m) / lg(reach[layer]));
  const up = layer === "air" || layer === "surface";
  return (order.indexOf(layer) + (up ? 1 - k : k)) / 5;
}

export function fromStrip(t: number): { stratum: Stratum; heightM: number } {
  const x = Math.min(4.9999, Math.max(0, t * 5));
  const stratum = order[Math.floor(x)];
  const up = stratum === "air" || stratum === "surface";
  const k = up ? 1 - (x % 1) : x % 1;
  const m = Math.pow(10, k * lg(reach[stratum])) - 1;
  // two significant figures: nobody drags to the metre
  const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, m))) - 1));
  return { stratum, heightM: (up ? 1 : -1) * Math.round(m / p) * p || 0 };
}
