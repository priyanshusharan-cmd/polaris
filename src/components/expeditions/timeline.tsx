"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ChevronDown } from "lucide-react";
import { Card, Photo } from "@/components/ui";
import { ClipReveal } from "@/components/fx";
import { Count, DrawUnderline, Sweep } from "@/components/home/fx";
import { publishedResources } from "@/data/resources";
import { stationById } from "@/data/stations";
import type { Expedition } from "@/lib/types";

const regionLabel: Record<string, string> = {
  antarctic: "Antarctic",
  arctic: "Arctic",
  himalaya: "Himalaya",
  "southern-ocean": "Southern Ocean",
};

function Item({ e }: { e: Expedition }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const reduced = useReducedMotion();
  const station = stationById(e.stationId);
  const count = publishedResources.filter((r) => r.expeditionId === e.id).length;

  return (
    <motion.li
      layout={reduced ? false : "position"}
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
      animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: reduced ? 1 : 0.97 }}
      transition={{ type: "spring", duration: 0.55, bounce: 0.1 }}
      className="relative pb-8 pl-6 md:pl-0"
    >
      <span
        aria-hidden
        className="absolute left-0 top-2 h-2 w-2 rounded-full bg-glacier shadow-[0_0_0_4px_var(--night)] md:-left-[17px]"
      />
      <p className="tabular mb-3 text-xs text-glacier md:absolute md:-left-[170px] md:top-0 md:w-[140px] md:text-right">
        {e.season}
      </p>
      <Card className="bg-panel">
        <div className="grid md:grid-cols-[280px_1fr]">
          <ClipReveal className="h-48 md:h-full md:min-h-[260px]">
            <Photo base={e.cover} alt={`${e.code} expedition: ${station?.name ?? "polar"} field site`} className="h-full w-full" sizes="(max-width: 768px) 100vw, 280px" />
          </ClipReveal>
          <div className="flex flex-col p-5 md:p-7">
            <p className="tabular text-xs text-mist">
              {e.code}, {regionLabel[e.region]}
            </p>
            <h3 className="display mt-2 text-[clamp(26px,2.6vw,36px)] leading-[1.05]">{e.name}</h3>
            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
              <div>
                <dt className="tabular text-xs text-mist">Station</dt>
                <dd className="mt-0.5 text-ice">{station?.name}</dd>
              </div>
              <div>
                <dt className="tabular text-xs text-mist">Vessel</dt>
                <dd className="mt-0.5 text-ice">{e.vessel ?? "Shore based"}</dd>
              </div>
              <div>
                <dt className="tabular text-xs text-mist">Members</dt>
                <dd className="mt-0.5 text-ice">{e.members}</dd>
              </div>
              <div>
                <dt className="tabular text-xs text-mist">Leader</dt>
                <dd className="mt-0.5 text-ice">{e.leader}</dd>
              </div>
            </dl>
            <p className="mt-4 text-[15px] leading-relaxed text-frost">{e.summary}</p>

            <button
              type="button"
              aria-expanded={open}
              aria-controls={id}
              onClick={() => setOpen((o) => !o)}
              className="group/btn relative mt-5 inline-flex min-h-11 items-center gap-2 self-start rounded-full border border-line-strong px-4 text-[15px] text-ice transition-[background-color,border-color,transform] duration-200 hover:border-ice/60 hover:bg-white/[0.04] active:scale-[0.97]"
            >
              {open ? "Hide highlights" : "Show highlights"}
              <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ type: "spring", duration: 0.4, bounce: 0.2 }} className="inline-flex">
                <ChevronDown size={16} aria-hidden />
              </motion.span>
            </button>

            <AnimatePresence initial={false}>
              {open && (
                <motion.div
                  id={id}
                  key="panel"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div className="pt-5">
                    <ul className="flex flex-wrap gap-2">
                      {e.highlights.map((h, i) => (
                        <motion.li
                          key={h}
                          initial={reduced ? false : { opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.06 + i * 0.05, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                          className="rounded-full border border-line bg-night/50 px-3 py-1.5 text-[13px] text-frost"
                        >
                          {h}
                        </motion.li>
                      ))}
                    </ul>
                    <p className="mt-5 text-sm text-frost">
                      <Count to={count} className="display mr-1 text-3xl text-ice" />
                      {count === 1 ? "resource" : "resources"} in the archive for this expedition.
                    </p>
                    <Link
                      href={`/archive/?expedition=${e.id}`}
                      className="group relative mt-3 inline-flex min-h-11 items-center gap-2 text-[15px] font-medium text-glacier"
                    >
                      <span className="relative">
                        Browse {e.code} resources
                        <DrawUnderline />
                      </span>
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        <Sweep />
      </Card>
    </motion.li>
  );
}

export function Timeline({ items }: { items: Expedition[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 70%", "end 60%"] });
  const scaleY = useTransform(scrollYProgress, [0, 1], [0, 1]);
  return (
    <div ref={ref} className="relative md:pl-[170px]">
      <span aria-hidden className="absolute bottom-0 left-[3px] top-2 w-px bg-line md:left-[157px]" />
      <motion.span
        aria-hidden
        className="absolute bottom-0 left-[3px] top-2 w-px origin-top bg-glacier/70 md:left-[157px]"
        style={reduced ? undefined : { scaleY }}
      />
      <ul className="relative">
        <AnimatePresence mode="popLayout" initial={false}>
          {items.map((e) => (
            <Item key={e.id} e={e} />
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}
