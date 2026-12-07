/**
 * Stand-in photographs from Wikimedia Commons (CC0 / CC BY / CC BY-SA / public domain).
 * Credits live in public/img/credits.json and are listed on /about#credits.
 * Each base has -500.jpg and -960.jpg variants; the bare name is ~1280px.
 */

import { BASE } from "@/lib/base";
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

/** Some originals were only fetched up to 960px */
const maxed960 = new Set<string>(["/img/photo-f50115994", "/img/photo-f76147229"]);

export function photo(base: string, size: 500 | 960 | 1280 = 960) {
  const b = BASE + base;
  if (size === 1280) return maxed960.has(base) ? `${b}-960.jpg` : `${b}.jpg`;
  return `${b}-${size}.jpg`;
}

export function srcSet(base: string) {
  const b = BASE + base;
  return maxed960.has(base)
    ? `${b}-500.jpg 500w, ${b}-960.jpg 960w`
    : `${b}-500.jpg 500w, ${b}-960.jpg 960w, ${b}.jpg 1280w`;
}
