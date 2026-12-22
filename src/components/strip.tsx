"use client";

import { useRef } from "react";
import { formatHeight, fromStrip, layers, layerOf, toStrip } from "@/lib/strata";
import type { Stratum } from "@/lib/types";

/** The whole section at a glance, with the line let down to one height. Pass `onChange` to make it draggable. */
export function Strip({ stratum, heightM, onChange, className = "h-[440px]" }: { stratum: Stratum; heightM: number; onChange?: (v: { stratum: Stratum; heightM: number }) => void; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const t = toStrip(stratum, heightM);
  const move = (clientY: number) => {
    const r = box.current!.getBoundingClientRect();
    onChange!(fromStrip((clientY - r.top) / r.height));
  };
  const label = `${formatHeight(heightM)}, ${layerOf(stratum).where}`;
  return (
    <div
      ref={box}
      className={`strip ${onChange ? "is-live" : ""} ${className}`}
      style={{ "--t": t } as React.CSSProperties}
      {...(onChange
        ? {
            role: "slider",
            tabIndex: 0,
            "aria-label": "Height it was collected at",
            "aria-orientation": "vertical" as const,
            "aria-valuemin": 0,
            "aria-valuemax": 100,
            "aria-valuenow": Math.round((1 - t) * 100),
            "aria-valuetext": label,
            onPointerDown: (e: React.PointerEvent) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              move(e.clientY);
            },
            onPointerMove: (e: React.PointerEvent) => e.currentTarget.hasPointerCapture(e.pointerId) && move(e.clientY),
            onKeyDown: (e: React.KeyboardEvent) => {
              const d = { ArrowUp: -0.01, ArrowDown: 0.01, PageUp: -0.1, PageDown: 0.1 }[e.key];
              if (!d) return;
              e.preventDefault();
              onChange(fromStrip(t + d));
            },
          }
        : { role: "img", "aria-label": `Collected at ${label}` })}
    >
      {layers.map((l) => (
        <span key={l.id} className="strip-layer" data-layer={l.id} data-on={l.id === stratum ? "" : undefined}>
          <span>{l.name}</span>
        </span>
      ))}
      <span className="strip-line" aria-hidden />
      <span className="strip-tag tabular" aria-hidden>{formatHeight(heightM)}</span>
    </div>
  );
}
