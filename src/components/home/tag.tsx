"use client";

import { useEffect, useRef } from "react";
import { formatHeight } from "@/lib/strata";
import { onTick } from "@/lib/ticker";
import { world } from "../world/state";

/** The plate clipped to the cable: how high or deep the instrument is right now. */
export function Tag() {
  const box = useRef<HTMLDivElement>(null);
  const num = useRef<HTMLSpanElement>(null);
  useEffect(
    () =>
      onTick(2, () => {
        const wide = world.W >= 1024;
        // whole device pixels only: between them, the browser smears the words
        const px = (v: number) => Math.round(v * devicePixelRatio) / devicePixelRatio;
        const x = wide ? world.lineX + 13 : world.W - 12 - box.current!.offsetWidth;
        const y = wide ? world.H * 0.27 - 40 : world.H * 0.24 - 42;
        box.current!.style.transform = `translate3d(${px(x)}px, ${px(y)}px, 0)`;
        const n = world.layer === "surface" ? "0 m" : formatHeight(world.height, true);
        if (num.current!.textContent !== n) num.current!.textContent = n;
      }),
    [],
  );
  return (
    <div ref={box} className="tag tabular" aria-hidden>
      <span ref={num}>+824 km</span>
    </div>
  );
}
