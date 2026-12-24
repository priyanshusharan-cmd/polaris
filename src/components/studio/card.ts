import { coverOf, activityNames, formatSpan } from "@/components/archive/shared";
import { kindOf } from "@/components/ui";
import { photo } from "@/data/photos";
import { formatHeight, layerOf } from "@/lib/strata";
import type { Channel, Resource } from "@/lib/types";

/** The size each place shows without cropping */
export const cardSize: Record<Channel, [number, number]> = { instagram: [1080, 1350], x: [1600, 900], linkedin: [1200, 1200], youtube: [1280, 720], website: [1600, 900] };

const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => no(new Error("The cover picture did not load."));
    i.src = src;
  });

function wrap(c: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const w of text.split(/\s+/)) {
    const next = line ? `${line} ${w}` : w;
    if (line && c.measureText(next).width > width) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  return [...lines, line];
}

/** Draws a finished picture for a post: the photograph, the title on snow, and the line hung at the record's height. */
export async function drawCard(r: Resource, channel: Channel): Promise<HTMLCanvasElement> {
  const [W, H] = cardSize[channel];
  const [img] = await Promise.all([load(photo(coverOf(r), 1920)), document.fonts.ready]);
  const el = document.createElement("canvas");
  el.width = W;
  el.height = H;
  const c = el.getContext("2d")!;
  const face = getComputedStyle(document.body).fontFamily;
  const u = Math.min(W, H) / 100;
  const m = 6.4 * u;
  const tall = H >= W;

  // title first, so the photograph can take whatever room is left
  let size = (tall ? 8.6 : 7.8) * u, lines: string[] = [];
  const room = W - m * 2 - (tall ? 0 : 20 * u);
  do {
    c.font = `650 ${size}px ${face}`;
    c.letterSpacing = `${-size * 0.025}px`;
    lines = wrap(c, r.title, room);
    size *= 0.94;
  } while (lines.length > (tall ? 4 : 2) && size > 3.6 * u);
  const lead = (size / 0.94) * 1.02;
  const snow = lead * lines.length + (tall ? 21 : 18) * u;
  const horizon = H - snow;

  const k = Math.max(W / img.width, (horizon + 6 * u) / img.height);
  c.drawImage(img, (W - img.width * k) / 2, (horizon + 6 * u - img.height * k) / 2, img.width * k, img.height * k);

  // the same snowline as the site
  const edge = (x: number) => horizon + Math.sin((x / W) * 5.1 + 1) * 0.9 * u + Math.sin((x / W) * 13 + 2) * 0.35 * u;
  c.beginPath();
  c.moveTo(0, H);
  for (let x = 0; x <= W; x += 6) c.lineTo(x, edge(x));
  c.lineTo(W, H);
  c.closePath();
  c.fillStyle = "#f6fbfc";
  c.fill();

  c.fillStyle = "#0a1c3f";
  c.textBaseline = "alphabetic";
  lines.forEach((t, i) => c.fillText(t, m, horizon + 5.4 * u + lead * (i + 0.86)));
  c.letterSpacing = "0px";
  c.font = `500 ${3 * u}px ${face}`;
  c.fillStyle = "#33486a";
  const sub = r.type === "activity" ? `${activityNames[r.kind]}, ${formatSpan(r.date, r.endDate)}` : `${kindOf(r)}, collected ${layerOf(r.stratum).where}`;
  c.fillText(sub, m, H - m + 0.6 * u);
  c.font = `650 ${3.4 * u}px ${face}`;
  c.fillStyle = "#0a1c3f";
  c.textAlign = "right";
  c.fillText("Polaris", W - m, H - m + 0.6 * u);
  c.textAlign = "left";

  // the line, let down from the top to the horizon
  const x = W * (tall ? 0.8 : 0.84), to = horizon * 0.56;
  c.fillStyle = "#ff5a1f";
  c.fillRect(x - 0.32 * u, 0, 0.64 * u, to);
  c.beginPath();
  c.arc(x, to, 1.5 * u, 0, Math.PI * 2);
  c.fill();
  c.lineWidth = 0.7 * u;
  c.strokeStyle = "#fff";
  c.stroke();
  if (r.type !== "activity") {
    const t = formatHeight(r.heightM);
    c.font = `650 ${4 * u}px ${face}`;
    const w = c.measureText(t).width + 3 * u;
    // a long height goes to the other side of the line, so it never covers the dot
    const left = x + 3 * u + w > W - 2 * u ? x - 3 * u - w : x + 3 * u;
    c.fillStyle = "#ff5a1f";
    c.beginPath();
    c.roundRect(left, to - 3.1 * u, w, 6.2 * u, 0.6 * u);
    c.fill();
    c.fillStyle = "#0a1c3f";
    c.textBaseline = "middle";
    c.fillText(t, left + 1.5 * u, to + 0.35 * u);
  }
  return el;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]!);

/** A clean article to paste into any website's editor. The words are escaped, never trusted as markup. */
export function articleHtml(r: Resource, text: string, link: string, image: string) {
  const [head, ...rest] = text.split(/\n{2,}/);
  const body = rest.map((p) => `  <p>${esc(p.trim()).replace(/\n/g, "<br>")}</p>`).join("\n");
  return `<article>\n  <h2>${esc(head)}</h2>\n  <p><img src="${esc(image)}" alt="" width="960"></p>\n${body}\n  <p><a href="${esc(link)}">Read the full record in the Polaris archive</a></p>\n</article>\n`;
}
