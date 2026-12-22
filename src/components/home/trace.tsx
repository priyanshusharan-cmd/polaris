"use client";

import { useEffect, useRef, useState } from "react";
import { onTick } from "@/lib/ticker";
import { FAR, heightAt, MEASURED, world } from "../world/state";

/** Sample cast, shaped like a summer profile over the East Antarctic shelf. */
const cast: [depth: number, temp: number, salt: number][] = [
  [0, -0.4, 33.6], [25, -0.7, 33.75], [50, -1.4, 34.05], [80, -1.75, 34.25], [120, -1.6, 34.33],
  [200, -0.9, 34.45], [300, -0.1, 34.57], [400, 0.35, 34.65], [500, 0.55, 34.69], [600, 0.45, 34.71],
];
function read(depth: number, k: 1 | 2) {
  const d = Math.min(600, Math.max(0, depth));
  const i = Math.max(1, cast.findIndex((c) => c[0] >= d));
  const a = cast[i - 1], b = cast[i];
  const t = (d - a[0]) / (b[0] - a[0]);
  return a[k] + (b[k] - a[k]) * t * t * (3 - 2 * t);
}
const tx = (t: number) => ((t + 2.1) / 3.1) * 100;
const sx = (s: number) => ((s - 33.4) / 1.5) * 100;
const ticks = [5, 20, 50, 100, 200, 400];

/** Temperature and salinity, written by the instrument as it goes down beside them. */
export function Trace() {
  const box = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const t = useRef<HTMLSpanElement>(null);
  const s = useRef<HTMLSpanElement>(null);
  const [plot, setPlot] = useState<{ temp: string; salt: string; marks: { m: number; y: number }[] } | null>(null);

  useEffect(() => {
    const draw = () => {
      if (!box.current || world.marks.sea >= FAR) return;
      const r = box.current.getBoundingClientRect();
      const top = r.top + scrollY;
      const pt: string[] = [], ps: string[] = [];
      const marks: { m: number; y: number }[] = [];
      let last = 0;
      for (let i = 0; i <= 200; i++) {
        const y = (i / 200) * 1000;
        const d = -heightAt(top + (y / 1000) * r.height, world.marks);
        pt.push(`${tx(read(d, 1)).toFixed(2)} ${y}`);
        ps.push(`${sx(read(d, 2)).toFixed(2)} ${y}`);
        for (const m of ticks) if (last < m && d >= m) marks.push({ m, y: y / 10 });
        last = d;
      }
      setPlot({ temp: `M${pt.join("L")}`, salt: `M${ps.join("L")}`, marks });
    };
    draw();
    addEventListener(MEASURED, draw);
    let from = 0, h = 1;
    const size = () => {
      const r = box.current!.getBoundingClientRect();
      from = r.top + scrollY;
      h = r.height;
    };
    size();
    addEventListener(MEASURED, size);
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let was = -1;
    const off = onTick(2, () => {
      const at = world.scroll + world.payload;
      const p = calm.matches ? 1 : Math.min(1, Math.max(0, (at - from) / h));
      if (p === was || !box.current) return;
      was = p;
      box.current.style.setProperty("--d", `${(100 - p * 100).toFixed(2)}%`);
      const live = p > 0.005 && p < 0.995;
      tip.current!.style.opacity = live ? "1" : "0";
      if (!live) return;
      const depth = -heightAt(at, world.marks);
      const tv = read(depth, 1), sv = read(depth, 2);
      tip.current!.style.transform = `translateY(${p * h}px)`;
      t.current!.style.left = `${tx(tv)}%`;
      s.current!.style.left = `${sx(sv)}%`;
      t.current!.lastChild!.textContent = `${tv < 0 ? "−" : ""}${Math.abs(tv).toFixed(1)} °C`;
      s.current!.lastChild!.textContent = `${sv.toFixed(1)} PSU`;
    });
    return () => {
      off();
      removeEventListener(MEASURED, draw);
      removeEventListener(MEASURED, size);
    };
  }, []);

  return (
    <div ref={box} className="trace" role="img" aria-label="Sample cast: water cools from minus 0.4 to minus 1.8 degrees near 80 metres, then warms to half a degree by 500 metres, while salinity rises from 33.6 to 34.7.">
      {plot && (
        <>
          {plot.marks.map((m) => (
            <span key={m.m} className="trace-rule tabular" style={{ top: `${m.y}%` }}><span>{m.m} m</span></span>
          ))}
          <svg viewBox="0 0 100 1000" preserveAspectRatio="none" aria-hidden>
            <path d={plot.salt} stroke="#8fe3f0" /><path d={plot.temp} stroke="#ffd27a" />
          </svg>
        </>
      )}
      <div ref={tip} className="trace-tip tabular" aria-hidden>
        <span ref={t} style={{ color: "#ffd27a" }}><i /><b>0 °C</b></span>
        <span ref={s} style={{ color: "#8fe3f0" }}><i /><b>34 PSU</b></span>
      </div>
    </div>
  );
}
