"use client";

import { useMemo, useState } from "react";
import { LayoutGroup, motion } from "motion/react";
import { Chip } from "@/components/ui";
import { Count } from "@/components/home/fx";
import { Reveal, SplitReveal } from "@/components/fx";
import { expeditions } from "@/data/expeditions";
import { publishedResources } from "@/data/resources";
import type { Region } from "@/lib/types";
import { Timeline } from "./timeline";
import { StationMap } from "./station-map";

const filters: { id: Region | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "antarctic", label: "Antarctic" },
  { id: "arctic", label: "Arctic" },
  { id: "himalaya", label: "Himalaya" },
  { id: "southern-ocean", label: "Southern Ocean" },
];

const sorted = [...expeditions].sort((a, b) => b.startDate.localeCompare(a.startDate));

export function Explorer() {
  const [region, setRegion] = useState<Region | "all">("all");
  const items = useMemo(() => sorted.filter((e) => region === "all" || e.region === region), [region]);
  const people = items.reduce((n, e) => n + e.members, 0);
  const resCount = publishedResources.filter((r) => items.some((e) => e.id === r.expeditionId)).length;

  return (
    <>
      <section aria-labelledby="exp-timeline" className="pb-20 md:pb-28">
        <div className="wrap">
          <h2 id="exp-timeline" className="display text-[clamp(34px,4.6vw,68px)]">
            <SplitReveal inView segments="Expedition timeline" />
          </h2>

          <Reveal className="mt-8 grid grid-cols-3 gap-4 border-y border-line py-6 md:max-w-[640px]">
            {[
              { v: items.length, l: "Expeditions" },
              { v: people, l: "Members" },
              { v: resCount, l: "Archive items" },
            ].map((s) => (
              <div key={s.l}>
                <Count to={s.v} className="display block text-[clamp(32px,4vw,52px)] text-ice" />
                <span className="mt-1 block text-sm text-mist">{s.l}</span>
              </div>
            ))}
          </Reveal>

          <LayoutGroup>
            <div role="group" aria-label="Filter by region" className="mt-8 flex flex-wrap gap-2">
              {filters.map((f, i) => (
                <motion.div
                  key={f.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + i * 0.05, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="relative"
                >
                  <Chip active={region === f.id} onClick={() => setRegion(f.id)} className="relative min-h-11 px-5 text-sm">
                    {region === f.id && (
                      <motion.span
                        layoutId="region-pill"
                        aria-hidden
                        className="absolute inset-0 rounded-full border border-glacier/60 bg-glacier/15"
                        transition={{ type: "spring", duration: 0.45, bounce: 0.15 }}
                      />
                    )}
                    <span className="relative">{f.label}</span>
                  </Chip>
                </motion.div>
              ))}
            </div>

            <div className="mt-12">
              {items.length ? (
                <Timeline items={items} />
              ) : (
                <p className="text-frost">No expeditions in this region yet.</p>
              )}
            </div>
          </LayoutGroup>
        </div>
      </section>

      <section aria-labelledby="exp-map" className="bg-deep py-20 md:py-28">
        <div className="wrap">
          <h2 id="exp-map" className="display text-[clamp(34px,4.6vw,68px)]">
            <SplitReveal inView segments="Stations on the map" />
          </h2>
          <Reveal delay={0.1}>
            <p className="mt-4 max-w-[52ch] text-frost">
              Maitri, Bharati and the closed Dakshin Gangotri sit on the East Antarctic coast. Hover or focus a marker for details.
            </p>
          </Reveal>
          <Reveal className="mt-10" delay={0.1} y={40}>
            <StationMap />
          </Reveal>
        </div>
      </section>
    </>
  );
}
