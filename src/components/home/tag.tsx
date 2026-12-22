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
        box.current!.style.transform = wide
          ? `translate3d(${world.lineX + 13}px, ${world.H * 0.27 - 40}px, 0)`
          : `translate3d(${world.W - 12}px, ${world.H * 0.24 - 42}px, 0) translateX(-100%)`;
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
