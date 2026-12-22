"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { polarMaps } from "@/data/polar-maps";
import { stationById } from "@/data/stations";

const { south, north } = polarMaps;

function Pin({ at, id, on, set, side = "right" }: { at: readonly [number, number] | readonly number[]; id: string; on: string; set: (id: string) => void; side?: "left" | "right" }) {
  const s = stationById(id)!;
  const active = on === id;
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => set(id)}
      onMouseEnter={() => set(id)}
      onFocus={() => set(id)}
      className="pin"
      data-side={side}
      style={{ left: `${at[0] / 4}%`, top: `${at[1] / 4}%` }}
    >
      <i aria-hidden />
      <span>{s.name}</span>
    </button>
  );
}

function Disc({ map, label, children }: { map: typeof south | typeof north; label: string; children?: React.ReactNode }) {
  return (
    <svg viewBox="0 0 400 400" role="img" aria-label={label} className="block w-full">
      <defs>
        <radialGradient id={`water-${label.length}`}><stop offset=".3" stopColor="#7fc0de" /><stop offset="1" stopColor="#1c6fae" /></radialGradient>
        <clipPath id={`disc-${label.length}`}><circle cx="200" cy="200" r="198" /></clipPath>
      </defs>
      <g clipPath={`url(#disc-${label.length})`}>
        <circle cx="200" cy="200" r="198" fill={`url(#water-${label.length})`} />
        <path d={map.land} fill="#fbfdfd" stroke="#0f4f8f" strokeWidth=".7" strokeLinejoin="round" />
        <path d={map.grid} fill="none" stroke="#0a1c3f" strokeOpacity=".16" strokeWidth=".6" />
        {children}
      </g>
    </svg>
  );
}

export function PolarMaps() {
  const [on, set] = useState("bharati");
  const reduce = useReducedMotion();
  const s = stationById(on)!;
  return (
    <section className="wrap pt-28" aria-labelledby="maps">
      <h2 id="maps" className="display max-w-[14ch] text-[clamp(42px,5.8vw,96px)]">Two poles and a mountain range</h2>
      <p className="mt-5 max-w-[52ch] text-[19px] text-ink-2">
        Expeditions sail south from Cape Town, call at Maitri, and follow the ice edge east to Bharati. Himadri works through the Arctic year. Himansh stands above 4,000 metres in Lahaul-Spiti.
      </p>
      <div className="mt-12 grid items-start gap-x-14 gap-y-12 md:grid-cols-2 lg:grid-cols-[1.15fr_0.75fr_0.8fr]">
        <figure>
          <div className="relative">
            <Disc map={south} label="Antarctica, with the ship's route to Maitri and Bharati">
              <motion.path
                d={south.route}
                fill="none"
                stroke="#ff5a1f"
                strokeWidth="2.6"
                strokeLinecap="round"
                initial={reduce ? false : { pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{ duration: 2.6, ease: [0.65, 0, 0.35, 1] }}
              />
            </Disc>
            <Pin at={south.maitri} id="maitri" on={on} set={set} side="left" />
            <Pin at={south["dakshin-gangotri"]} id="dakshin-gangotri" on={on} set={set} />
            <Pin at={south.bharati} id="bharati" on={on} set={set} side="left" />
          </div>
          <figcaption className="mt-4 text-ink-3">Antarctica, seen from above the South Pole</figcaption>
        </figure>
        <figure className="md:mt-16">
          <div className="relative">
            <Disc map={north} label="The Arctic, with Svalbard" />
            <Pin at={north.himadri} id="himadri" on={on} set={set} />
          </div>
          <figcaption className="mt-4 text-ink-3">The Arctic, seen from above the North Pole</figcaption>
        </figure>
        <div className="md:col-span-2 lg:col-span-1 lg:mt-16">
          <div key={on} className="rise" role="status">
            <h3 className="display text-[clamp(36px,3.6vw,56px)]">{s.name}</h3>
            <p className="mt-3 text-ink-3">{s.location}. {s.status === "active" ? `Working since ${s.established}.` : `Opened in ${s.established}, now closed.`}</p>
            <p className="mt-4 text-[18px] text-ink-2">{s.summary}</p>
          </div>
          <button type="button" className="choice mt-7" aria-pressed={on === "himansh"} onClick={() => set("himansh")}>Himansh, in the Himalaya</button>
        </div>
      </div>
    </section>
  );
}
