"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Choices, Photo } from "@/components/ui";
import { MoveLink } from "@/components/transition";
import { expeditions } from "@/data/expeditions";
import { publishedResources } from "@/data/resources";
import { stationById } from "@/data/stations";
import type { Expedition, Region } from "@/lib/types";
import { PolarMaps } from "./polar-maps";

const regions: { id: Region | "all"; label: string }[] = [
  { id: "all", label: "Everywhere" },
  { id: "antarctic", label: "Antarctica" },
  { id: "arctic", label: "The Arctic" },
  { id: "himalaya", label: "The Himalaya" },
  { id: "southern-ocean", label: "Southern Ocean" },
];
const sorted = [...expeditions].sort((a, b) => b.startDate.localeCompare(a.startDate));
const month = (d: string) => new Date(d).toLocaleDateString("en-IN", { month: "long", year: "numeric" });

export function Explorer() {
  const [region, setRegion] = useState<Region | "all">("all");
  const reduce = useReducedMotion();
  const items = useMemo(() => sorted.filter((e) => region === "all" || e.region === region), [region]);

  useEffect(() => {
    // arriving from a season on the home page
    const el = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (el) setTimeout(() => el.scrollIntoView({ block: "start" }), 80);
  }, []);

  return (
    <>
      <section className="wrap pt-14" aria-label="Expeditions">
        <Choices label="Region" value={region} options={regions.map((r) => ({ ...r, count: r.id === "all" ? sorted.length : sorted.filter((e) => e.region === r.id).length }))} onChange={setRegion} />
        <ul className="mt-8 border-t-[1.5px] border-line">
          <AnimatePresence mode="popLayout" initial={false}>
            {items.map((e) => (
              <motion.li
                key={e.id}
                id={e.id}
                layout={reduce ? false : "position"}
                initial={reduce ? false : { opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="scroll-mt-24 border-b-[1.5px] border-line"
              >
                <Season e={e} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </section>
      <PolarMaps />
    </>
  );
}

function Season({ e }: { e: Expedition }) {
  const station = stationById(e.stationId);
  const n = publishedResources.filter((r) => r.expeditionId === e.id).length;
  return (
    <article className="group grid gap-x-12 gap-y-6 py-10 md:grid-cols-[minmax(0,1fr)_minmax(0,0.72fr)] lg:gap-x-20 lg:py-14">
      <div>
        <p className="display tabular text-[clamp(52px,7.4vw,124px)] !font-[550] !leading-[0.85]">{e.season.replace("Summer ", "")}</p>
        <h2 className="label mt-5 text-[clamp(23px,2.1vw,34px)] leading-[1.12]">{e.name}</h2>
        <p className="mt-4 max-w-[56ch] text-[18px] text-ink-2">{e.summary}</p>
        <dl className="mt-6 grid max-w-[600px] gap-x-10 gap-y-3 sm:grid-cols-2">
          {[
            ["Away", `${month(e.startDate)} to ${month(e.endDate)}`],
            ["Led by", `${e.leader}, with ${e.members - 1} others`],
            ["Station", station?.name ?? ""],
            ["Ship", e.vessel ?? "None, travelled overland and by air"],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-ink-3">{k}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
        </dl>
        {n > 0 && (
          <MoveLink href={`/archive/?expedition=${e.id}`} className="btn btn-ghost mt-7">
            {n === 1 ? "See its record" : `See its ${n} records`}
          </MoveLink>
        )}
      </div>
      <div className="self-start">
        <Photo base={e.cover} className="aspect-[4/3]" sizes="(max-width: 767px) 100vw, 40vw" />
        <ul className="mt-4 text-ink-2">{e.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
      </div>
    </article>
  );
}
