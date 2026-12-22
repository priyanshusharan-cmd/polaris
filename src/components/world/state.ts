export interface Marks {
  surface: number;
  sea: number;
  bed: number;
  end: number;
  /** page y and metres, top to bottom; the readout runs between them */
  heights: { y: number; m: number; zone: number }[];
  scene: "section" | "dawn" | "night" | "none";
}
export const FAR = 1e6;
export const noMarks: Marks = { surface: FAR, sea: FAR, bed: FAR, end: FAR, heights: [], scene: "none" };
export const MEASURED = "polaris:measured";

/** Live positions shared by the scene and the page. Written once a frame, never through React. */
export const world = {
  /** page scroll and viewport, px */
  scroll: 0,
  W: 1,
  H: 1,
  /** where the line hangs, px from the left */
  lineX: 0,
  /** where the instrument's middle sits, px from the top of the screen */
  payload: 0,
  /** height under the instrument, metres */
  height: 0,
  layer: "air" as "air" | "surface" | "ice" | "sea" | "bed",
  velocity: 0,
  marks: noMarks,
};

const f = (m: number) => Math.sign(m) * Math.log10(1 + Math.abs(m));
const g = (v: number) => Math.sign(v) * (Math.pow(10, Math.abs(v)) - 1);

/** Height at a page position, sliding on a log scale between the records above and below it. */
export function heightAt(y: number, m: Marks) {
  const zone = y < m.surface ? 0 : y < m.sea ? 1 : y < m.bed ? 2 : 3;
  const edge = [m.surface, m.surface, m.sea, m.bed][zone];
  const pts = m.heights.filter((h) => h.zone === zone);
  const all = zone === 0 ? [...pts, { y: edge, m: 0, zone }] : [{ y: edge, m: 0, zone }, ...pts];
  if (!pts.length) return 0;
  if (y <= all[0].y) return all[0].m;
  for (let i = 1; i < all.length; i++) {
    if (y <= all[i].y) {
      const k = (y - all[i - 1].y) / Math.max(1, all[i].y - all[i - 1].y);
      return g(f(all[i - 1].m) + (f(all[i].m) - f(all[i - 1].m)) * k);
    }
  }
  return all[all.length - 1].m;
}
