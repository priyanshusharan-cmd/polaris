"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { photo, photos, sizesFor, srcSet } from "@/data/photos";
import { stations } from "@/data/stations";
import { StationArt } from "./station-art";

const more: Record<string, { hindi: string; base: string; where: string }> = {
  maitri: { hindi: "मैत्री", base: photos.fieldCamp, where: "Antarctica" },
  bharati: { hindi: "भारती", base: photos.shipDeck, where: "Antarctica" },
  "dakshin-gangotri": { hindi: "दक्षिण गंगोत्री", base: photos.icebergGrey, where: "Antarctica" },
  himadri: { hindi: "हिमाद्री", base: photos.svalbardGlacier, where: "The Arctic" },
  himansh: { hindi: "हिमांश", base: photos.glacierAerial, where: "The Himalaya" },
};
const order = ["maitri", "bharati", "dakshin-gangotri", "himadri", "himansh"];
const list = order.map((id) => ({ ...stations.find((s) => s.id === id)!, ...more[id] }));

export function Stations() {
  const [active, setActive] = useState("bharati");
  const s = list.find((x) => x.id === active)!;
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // on narrow screens the row scrolls sideways: keep the chosen station in the clear, left of the line
    const el = row.current, tab = document.getElementById(`tab-${active}`);
    if (el && tab && el.scrollWidth > el.clientWidth) el.scrollTo({ left: tab.offsetLeft - 24, behavior: "smooth" });
  }, [active]);
  return (
    <section id="surface" aria-labelledby="surface-title">
      <div data-paint="low-sky" className="on-light relative flex min-h-[112svh] flex-col justify-between overflow-visible pt-[16svh]">
        <div className="wrap">
          <h2 id="surface-title" className="display max-w-[75%] text-[clamp(44px,6.400vw,108px)] lg:max-w-[56%]">Where the line touches ground</h2>
          <p className="mt-5 max-w-[70%] text-[clamp(17px,1.300vw,20px)] text-ink-2 sm:max-w-[44ch]">
            Four working stations, and a fifth that the snow has taken. Pick one.
          </p>
        </div>
        <div ref={row} role="tablist" aria-label="Stations" className="stations relative z-10">
          {list.map((x) => (
            <button
              key={x.id}
              role="tab"
              id={`tab-${x.id}`}
              aria-selected={active === x.id}
              aria-controls="station"
              tabIndex={active === x.id ? 0 : -1}
              onClick={() => setActive(x.id)}
              onKeyDown={(e) => {
                const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
                if (!d) return;
                const n = order[(order.indexOf(active) + d + order.length) % order.length];
                setActive(n);
                document.getElementById(`tab-${n}`)?.focus();
              }}
              className={clsx("station group", active === x.id && "is-on")}
            >
              <span className="station-name label">{x.name}</span>
              <svg viewBox="0 0 240 152" className="overflow-visible" aria-hidden><StationArt id={x.id} on={active === x.id} /></svg>
            </button>
          ))}
        </div>
      </div>

      <div data-edge="surface" data-paint="ice" className="on-light">
        <div id="station" role="tabpanel" aria-labelledby={`tab-${active}`} className="wrap pb-[8svh] pt-[clamp(88px,15svh,170px)]">
          <div key={active} className="grid max-w-[76%] gap-8 lg:max-w-[57%] lg:grid-cols-[1fr_1.150fr] lg:gap-12">
            <div className="overflow-hidden rounded-[var(--radius-sm)]" style={{ animation: "unroll .8s var(--ease-out) both" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo(s.base, 960)} srcSet={srcSet(s.base)} sizes={sizesFor(s.base, "(max-width: 1023px) 74vw, 27vw", 4 / 3)} alt="" className="aspect-[4/3] h-full w-full object-cover" />
            </div>
            <div className="rise">
              <h3 className="display text-[clamp(38px,4.200vw,66px)]">
                {s.name} <span lang="hi" className="deva whitespace-nowrap text-[0.72em] font-medium text-ink-3">{s.hindi}</span>
              </h3>
              <p className="mt-3 text-ink-2">
                {s.location}. {s.status === "active" ? `Working since ${s.established}.` : `Opened in ${s.established}, now closed.`}
              </p>
              <p className="mt-4 max-w-[48ch] text-[18px]">{s.summary}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
