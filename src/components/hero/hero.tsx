"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { Button } from "@/components/ui";
import { SplitReveal, useIntroDone } from "@/components/fx";
import { photo, photos } from "@/data/photos";

const IcebergScene = dynamic(() => import("./iceberg-scene"), { ssr: false });

const EASE = [0.22, 1, 0.36, 1] as const;

function Still() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={photo(photos.icebergBlue, 1280)} alt="" className="h-full w-full object-cover opacity-70" />
  );
}

type Win = [number, number, number, number];

/** One word that rises out of a mask as the scroll enters its chapter and lifts away as it leaves. */
function Word({ p, win, i, n, children }: { p: MotionValue<number>; win: Win; i: number; n: number; children: string }) {
  const [a, b, c, d] = win;
  const s = ((b - a) * 0.7 * i) / Math.max(1, n - 1);
  const e = ((d - c) * 0.5 * i) / Math.max(1, n - 1);
  const y = useTransform(p, [a + s, a + s + 0.035, c + e, d], ["110%", "0%", "0%", "-110%"]);
  const opacity = useTransform(p, [a + s, a + s + 0.035, c + e, d], [0, 1, 1, 0]);
  return (
    <span className="inline-block overflow-hidden pb-[0.08em] align-bottom">
      <motion.span className="inline-block" style={{ y, opacity }}>
        {children}
      </motion.span>
    </span>
  );
}

function ScrollWords({ p, win, text }: { p: MotionValue<number>; win: Win; text: string }) {
  const words = text.split(" ");
  return (
    <>
      {words.map((w, i) => (
        <span key={i}>
          <Word p={p} win={win} i={i} n={words.length}>
            {w}
          </Word>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </>
  );
}

function useFade(p: MotionValue<number>, [a, b, c, d]: Win, delay = 0.02) {
  const opacity = useTransform(p, [a + delay, b + delay, c, d], [0, 1, 1, 0]);
  const y = useTransform(p, [a + delay, b + delay, c, d], [24, 0, 0, -24]);
  return { opacity, y };
}

function Counter({ p, at, to, format }: { p: MotionValue<number>; at: [number, number]; to: number; format: (n: number) => string }) {
  const text = useTransform(p, at, [0, to], { clamp: true });
  const out = useTransform(text, (v) => format(v));
  return <motion.span className="tabular">{out}</motion.span>;
}

const chapterBox =
  "pointer-events-none absolute inset-x-0 bottom-[8svh] lg:bottom-auto lg:top-1/2 lg:right-auto lg:max-w-[600px] lg:-translate-y-1/2";

const C1: Win = [0.24, 0.31, 0.44, 0.5];
const C2: Win = [0.53, 0.6, 0.74, 0.8];
const C3: Win = [0.83, 0.9, 1.01, 1.02];

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion() ?? false;
  const go = useIntroDone();
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });

  const intro = {
    opacity: useTransform(p, [0, 0.12, 0.2], [1, 1, 0]),
    y: useTransform(p, [0, 0.2], [0, -80]),
  };
  const f1 = useFade(p, C1, 0.04);
  const f2 = useFade(p, C2, 0.04);
  const f3 = useFade(p, C3, 0.04);

  const depthM = useTransform(p, [0, 0.14, 0.28, 0.32, 0.49, 0.66, 0.78, 0.89, 1], [12, 7, 0, -4, -20, -36, -22, 0, 12]);
  const depth = useTransform(depthM, (m) => `${m > 0.5 ? "+" : m < -0.5 ? "−" : ""}${Math.abs(Math.round(m))} m`);
  const bar = useTransform(p, [0, 1], ["0%", "100%"]);
  const cue = useTransform(p, [0, 0.05], [1, 0]);

  // a band of light sweeps the screen each time the camera crosses the surface
  const down = useTransform(p, [0.26, 0.31], ["110%", "-110%"]);
  const downO = useTransform(p, [0.26, 0.27, 0.3, 0.31], [0, 1, 1, 0]);
  const up = useTransform(p, [0.865, 0.915], ["-110%", "110%"]);
  const upO = useTransform(p, [0.865, 0.875, 0.905, 0.915], [0, 1, 1, 0]);

  return (
    <section ref={ref} aria-label="Introduction" className="relative h-[460vh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div className="absolute inset-0">
          <IcebergScene progress={p} still={reduced} intro={go} fallback={<Still />} />
        </div>

        {/* readability: left scrim on wide screens, bottom scrim on narrow ones */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgba(5,13,22,0.94)_0%,rgba(5,13,22,0.7)_38%,transparent_62%)] lg:bg-[linear-gradient(90deg,rgba(5,13,22,0.78)_0%,rgba(5,13,22,0.4)_36%,transparent_60%)]"
        />

        {[
          { y: down, o: downO },
          { y: up, o: upO },
        ].map((b, i) => (
          <motion.div
            key={i}
            aria-hidden
            style={{ y: b.y, opacity: b.o }}
            className="pointer-events-none absolute inset-x-0 top-0 h-full backdrop-blur-[6px] [mask-image:linear-gradient(180deg,transparent,#000_40%,#000_60%,transparent)]"
          >
            <div className="h-full w-full bg-[linear-gradient(180deg,transparent,rgba(127,216,234,0.22)_48%,rgba(238,246,249,0.5)_50%,rgba(127,216,234,0.22)_52%,transparent)]" />
          </motion.div>
        ))}

        <div className="wrap h-full">
        <div className="relative h-full">
          {/* Chapter 0: the hero */}
          <motion.div style={intro} className="absolute inset-x-0 bottom-[8svh] lg:bottom-auto lg:right-auto lg:top-1/2 lg:max-w-[640px] lg:-translate-y-1/2">
            <h1 className="display text-[clamp(44px,6.2vw,96px)]">
              <SplitReveal start={go} delay={0.1} segments={[{ text: "India's polar science, brought to the surface." }]} />
            </h1>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={go ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 0.9, delay: 0.6, ease: EASE }}
              className="mt-6 max-w-[46ch] text-[17px] leading-relaxed text-frost md:text-lg"
            >
              Reports, datasets, papers, photographs and films from 45 Antarctic expeditions since 1981, in one
              archive anyone can search and share.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={go ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 0.9, delay: 0.75, ease: EASE }}
              className="mt-8"
            >
              <Button href="/archive/">Explore the archive</Button>
            </motion.div>
          </motion.div>

          <div className={chapterBox}>
            <h2 className="display text-[clamp(38px,5.2vw,80px)]">
              <ScrollWords p={p} win={C1} text="Ninety percent of an iceberg sits underwater." />
            </h2>
            <motion.p style={f1} className="mt-6 max-w-[42ch] text-[17px] leading-relaxed text-frost">
              So does most polar science: station logs, cruise reports and drives of data that rarely leave the lab
              that collected them.
            </motion.p>
          </div>

          <div className={chapterBox}>
            <h2 className="display text-[clamp(38px,5.2vw,80px)]">
              <ScrollWords p={p} win={C2} text="Polaris lights up what lies beneath." />
            </h2>
            <motion.dl style={f2} className="mt-8 grid max-w-[520px] grid-cols-3 gap-6 border-t border-line pt-6">
              {[
                { to: 12400, f: (n: number) => Math.round(n).toLocaleString("en-IN"), l: "reports and papers" },
                { to: 3.2, f: (n: number) => `${n.toFixed(1)} TB`, l: "of open datasets" },
                { to: 58000, f: (n: number) => Math.round(n).toLocaleString("en-IN"), l: "photographs and films" },
              ].map((s) => (
                <div key={s.l}>
                  <dt className="sr-only">{s.l}</dt>
                  <dd className="display text-[clamp(26px,2.8vw,42px)] text-ice">
                    <Counter p={p} at={[0.56, 0.68]} to={s.to} format={s.f} />
                  </dd>
                  <dd className="mt-1 text-[13px] text-mist">{s.l}</dd>
                </div>
              ))}
            </motion.dl>
          </div>

          <div className={chapterBox}>
            <h2 className="display text-[clamp(38px,5.2vw,80px)]">
              <ScrollWords p={p} win={C3} text="Then carries it back up, to classrooms and feeds." />
            </h2>
            <motion.p style={f3} className="mt-6 max-w-[42ch] text-[17px] leading-relaxed text-frost">
              Approved work becomes posts, explainers and exhibition panels in a few clicks.
            </motion.p>
          </div>
        </div>
        </div>

        {/* depth gauge */}
        <div className="pointer-events-none absolute right-[clamp(16px,4vw,48px)] top-1/2 hidden -translate-y-1/2 flex-col items-end gap-2 lg:flex">
          <span className="text-[12px] text-mist">Depth</span>
          <motion.span className="tabular text-[15px] font-medium text-ice">{depth}</motion.span>
          <div className="relative mt-1 h-40 w-px bg-line-strong">
            <motion.div style={{ height: bar }} className="absolute left-0 top-0 w-px bg-glacier" />
          </div>
        </div>

        {/* scroll cue */}
        <motion.div
          style={{ opacity: cue }}
          className="pointer-events-none absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 lg:flex"
        >
          <span className="text-[12px] text-mist">Scroll to dive</span>
          <span className="h-10 w-px animate-pulse bg-gradient-to-b from-glacier to-transparent" />
        </motion.div>
      </div>
    </section>
  );
}
