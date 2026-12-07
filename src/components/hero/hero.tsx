"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { Arrow, Button } from "@/components/ui";
import { SplitReveal, useIntroDone } from "@/components/fx";
import { photo } from "@/data/photos";
import { photos } from "@/data/photos";

const IcebergScene = dynamic(() => import("./iceberg-scene"), { ssr: false });

function Still() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={photo(photos.icebergBlue, 1280)} alt="" className="h-full w-full object-cover opacity-70" />
  );
}

/** Opacity/offset for a chapter that lives between [a..d] of the scroll */
function useChapter(p: MotionValue<number>, [a, b, c, d]: [number, number, number, number]) {
  const opacity = useTransform(p, [a, b, c, d], [0, 1, 1, 0]);
  const y = useTransform(p, [a, b, c, d], [40, 0, 0, -40]);
  const pointerEvents = useTransform(opacity, (o) => (o > 0.5 ? "auto" : "none"));
  return { opacity, y, pointerEvents };
}

function Rise({ go, delay = 0, className, children }: { go: boolean; delay?: number; className?: string; children: React.ReactNode }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24, filter: "blur(8px)" }}
      animate={go ? { opacity: 1, y: 0, filter: "blur(0px)" } : undefined}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion() ?? false;
  const go = useIntroDone();
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });

  const intro = {
    opacity: useTransform(p, [0, 0.14, 0.22], [1, 1, 0]),
    y: useTransform(p, [0, 0.22], [0, -60]),
  };
  const c1 = useChapter(p, [0.24, 0.31, 0.44, 0.5]);
  const c2 = useChapter(p, [0.53, 0.6, 0.74, 0.8]);
  const c3 = useChapter(p, [0.83, 0.9, 1.01, 1.02]);

  const depth = useTransform(p, (v) => {
    const m = v < 0.3 ? 12 - (v / 0.3) * 12 : -((v - 0.3) / 0.7) * 40;
    return `${m > 0 ? "+" : m < 0 ? "−" : ""}${Math.abs(Math.round(m))} m`;
  });
  const bar = useTransform(p, [0, 1], ["0%", "100%"]);
  const cue = useTransform(p, [0, 0.06], [1, 0]);

  return (
    <section ref={ref} aria-label="Introduction" className="relative h-[460vh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div className="absolute inset-0">
          <IcebergScene progress={p} still={reduced} intro={go} fallback={<Still />} />
        </div>
        {/* readability scrim on the text side */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(5,13,22,0.82)_0%,rgba(5,13,22,0.45)_38%,transparent_65%)] max-md:bg-[linear-gradient(0deg,rgba(5,13,22,0.92)_0%,rgba(5,13,22,0.5)_45%,transparent_75%)]"
        />

        <div className="wrap relative flex h-full items-end pb-[12svh] md:items-center md:pb-0">
          {/* Chapter 0 — the hero */}
          <motion.div style={intro} className="absolute max-w-[640px] max-md:bottom-[10svh] max-md:pr-4">
            <Rise go={go}>
              <p className="eyebrow">NCPOR · Polar outreach and knowledge portal</p>
            </Rise>
            <h1 className="display mt-5 text-[clamp(48px,7.4vw,112px)]">
              <SplitReveal
                start={go}
                delay={0.1}
                segments={[
                  { text: "India's polar science, " },
                  { text: "brought to the surface.", className: "italic text-glacier" },
                ]}
              />
            </h1>
            <Rise go={go} delay={0.55}>
              <p className="mt-6 max-w-[48ch] text-[17px] leading-relaxed text-frost">
                Every expedition report, dataset, paper, photograph and film from 45 Antarctic expeditions since 1981,
                in one archive that anyone can search and share.
              </p>
            </Rise>
            <Rise go={go} delay={0.7} className="mt-8 flex flex-wrap gap-3">
              <Button href="/archive/">
                Search the archive <Arrow />
              </Button>
              <Button href="/expeditions/" variant="ghost">
                Follow the expeditions
              </Button>
            </Rise>
          </motion.div>

          {/* Chapter 1 */}
          <motion.div style={c1} className="absolute max-w-[560px] max-md:bottom-[12svh]">
            <p className="eyebrow">Below the waterline</p>
            <h2 className="display mt-5 text-[clamp(40px,5.6vw,84px)]">Ninety percent of an iceberg sits underwater.</h2>
            <p className="mt-6 max-w-[44ch] text-[17px] leading-relaxed text-frost">
              So does most polar science: station logs, cruise reports and hard drives of data that rarely leave the
              lab that collected them.
            </p>
          </motion.div>

          {/* Chapter 2 */}
          <motion.div style={c2} className="absolute max-w-[560px] max-md:bottom-[12svh]">
            <p className="eyebrow text-aurora">Indexed</p>
            <h2 className="display mt-5 text-[clamp(40px,5.6vw,84px)]">Polaris lights up what lies beneath.</h2>
            <dl className="mt-8 grid grid-cols-3 gap-6 border-t border-line pt-6">
              {[
                ["12,400", "reports and papers"],
                ["3.2 TB", "of open datasets"],
                ["58,000", "photographs and films"],
              ].map(([n, l]) => (
                <div key={l}>
                  <dt className="sr-only">{l}</dt>
                  <dd className="display text-[clamp(28px,3vw,44px)] text-ice">{n}</dd>
                  <dd className="mt-1 text-[13px] text-mist">{l}</dd>
                </div>
              ))}
            </dl>
          </motion.div>

          {/* Chapter 3 */}
          <motion.div style={c3} className="absolute max-w-[560px] max-md:bottom-[12svh]">
            <p className="eyebrow">Dissemination</p>
            <h2 className="display mt-5 text-[clamp(40px,5.6vw,84px)]">Then sends it back up, to classrooms and feeds.</h2>
            <p className="mt-6 max-w-[44ch] text-[17px] leading-relaxed text-frost">
              Approved work becomes posts, explainers and exhibition panels in a few clicks.
            </p>
            <div className="mt-8">
              <Button href="/studio/">
                Open the outreach studio <Arrow />
              </Button>
            </div>
          </motion.div>
        </div>

        {/* depth gauge */}
        <div className="pointer-events-none absolute right-[clamp(16px,4vw,48px)] top-1/2 hidden -translate-y-1/2 flex-col items-end gap-3 md:flex">
          <span className="mono text-[11px] tracking-[0.14em] text-mist">DEPTH</span>
          <motion.span className="mono text-sm text-ice">{depth}</motion.span>
          <div className="relative h-40 w-px bg-line-strong">
            <motion.div style={{ height: bar }} className="absolute left-0 top-0 w-px bg-glacier" />
          </div>
        </div>

        {/* scroll cue */}
        <motion.div
          style={{ opacity: cue }}
          className="pointer-events-none absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 md:flex"
        >
          <span className="mono text-[11px] tracking-[0.14em] text-mist">SCROLL TO DIVE</span>
          <span className="h-10 w-px animate-pulse bg-gradient-to-b from-glacier to-transparent" />
        </motion.div>
      </div>
    </section>
  );
}
