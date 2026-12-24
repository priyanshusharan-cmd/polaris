/**
 * Stand-in photographs from Wikimedia Commons (CC0 / CC BY / CC BY-SA / public domain).
 * Credits live in public/img/credits.json.
 * Each base has -500, -960 and -1920 copies; the bare name is 1280px wide.
 */

import { BASE } from "../lib/base.ts";
export const photos = {
  icebergBlue: "/img/photo-f18527385",
  icebergGrey: "/img/photo-f17925018",
  auroraIgloo: "/img/photo-f50115994",
  auroraOrbit: "/img/photo-f61042401",
  shipDeck: "/img/photo-f153900528",
  iceCore: "/img/photo-f27770126",
  fieldCamp: "/img/photo-f24450542",
  penguin: "/img/photo-f133136997",
  penguinColony: "/img/photo-f76147229",
  svalbardGlacier: "/img/photo-f195158923",
  glacierAerial: "/img/photo-f22725772",
  icebergSatellite: "/img/photo-f177424888",
  seaIceSatellite: "/img/photo-f101332860",
} as const;

export type PhotoKey = keyof typeof photos;

/**
 * Width over height, and the width of the largest copy kept. A photograph that fills a box of
 * another shape is cropped, so it has to be fetched wider than the box; see `sizesFor`.
 */
const shapes: Record<string, [ratio: number, widest: number]> = {
  "/img/photo-f18527385": [1.78, 1920],
  "/img/photo-f17925018": [1.36, 1920],
  "/img/photo-f50115994": [1.51, 1920],
  "/img/photo-f61042401": [1.5, 1920],
  "/img/photo-f153900528": [1.53, 1920],
  "/img/photo-f27770126": [1.5, 1920],
  "/img/photo-f24450542": [1.33, 1920],
  "/img/photo-f133136997": [1.5, 1800],
  "/img/photo-f76147229": [1.72, 1618],
  "/img/photo-f195158923": [1.33, 1920],
  "/img/photo-f22725772": [1.33, 1920],
  "/img/photo-f177424888": [1.5, 1644],
  "/img/photo-f101332860": [1.5, 1920],
};

export function photo(base: string, size: 500 | 960 | 1280 | 1920 = 960) {
  return `${BASE}${base}${size === 1280 ? "" : `-${size}`}.jpg`;
}

export function srcSet(base: string) {
  const b = BASE + base;
  return `${b}-500.jpg 500w, ${b}-960.jpg 960w, ${b}.jpg 1280w, ${b}-1920.jpg ${shapes[base]?.[1] ?? 1920}w`;
}

/** The `sizes` for a photograph that covers a box of the given width over height. */
export function sizesFor(base: string, sizes: string, box: number) {
  const k = (shapes[base]?.[0] ?? 1.5) / box;
  if (k <= 1.02) return sizes;
  return sizes.split(",").map((s) => s.replace(/(\S+)\s*$/, `calc($1 * ${k.toFixed(2)})`)).join(",");
}

/** "4 / 5" as a number */
export const ratioOf = (r: string) => r.split("/").map(Number).reduce((a, b) => a / b);
