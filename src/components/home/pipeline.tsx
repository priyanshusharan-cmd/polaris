"use client";

import { Fragment, useRef } from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { Reveal, SplitReveal } from "@/components/fx";

const steps = [
  { n: "01", title: "Upload", who: "Researcher", note: "Adds a report, dataset or media file with its expedition." },
  { n: "02", title: "Review", who: "Admin", note: "Checks the record and approves it or asks for changes." },
  { n: "03", title: "Publish", who: "Archive", note: "Approved items become searchable and open to read." },
  { n: "04", title: "Share", who: "Outreach studio", note: "Drafts and schedules posts that point back to the item." },
];

const N = steps.length;
/** where on the 0..1 scroll range each node lights */
const at = (i: number) => 0.08 + (i / (N - 1)) * 0.72;

function Node({ s, i, p, reduced }: { s: (typeof steps)[number]; i: number; p: MotionValue<number>; reduced: boolean }) {
  const t = at(i);
  const opacity = useTransform(p, [t - 0.12, t], [0.3, 1]);
  const y = useTransform(p, [t - 0.12, t], [22, 0]);
  const dot = useTransform(p, [t - 0.04, t], [0, 1]);
  return (
    <motion.li
      className="rounded-[var(--radius-lg)] border border-line bg-panel p-5 md:min-h-[220px]"
      style={reduced ? undefined : { opacity, y }}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center gap-3">
          <span className="tabular text-sm text-glacier">{s.n}</span>
          <motion.span
            aria-hidden
            className="h-2 w-2 rounded-full bg-aurora shadow-[0_0_12px_3px_rgba(92,242,176,0.6)]"
            style={reduced ? undefined : { opacity: dot, scale: dot }}
          />
        </div>
        <span className="display mt-3 text-[clamp(28px,2.8vw,38px)]">{s.title}</span>
        <span className="mt-1 text-[15px] font-medium text-ice">{s.who}</span>
        <span className="mt-3 text-sm leading-relaxed text-frost">{s.note}</span>
      </div>
    </motion.li>
  );
}

function Link2({ i, p, reduced }: { i: number; p: MotionValue<number>; reduced: boolean }) {
  const a = at(i);
  const b = at(i + 1) - 0.12;
  const k = useTransform(p, [a, Math.max(a + 0.01, b)], [0, 1]);
  const st = reduced ? undefined : { scaleX: k };
  const stv = reduced ? undefined : { scaleY: k };
  return (
    <li aria-hidden className="relative h-12 md:h-auto md:w-14 lg:w-24">
      <span className="absolute bg-line-strong max-md:inset-y-0 max-md:left-1/2 max-md:w-px md:inset-x-0 md:top-1/2 md:h-px" />
      <motion.span className="absolute inset-y-0 left-1/2 w-px origin-top bg-aurora/80 md:hidden" style={stv} />
      <motion.span className="absolute inset-x-0 top-1/2 hidden h-px origin-left bg-aurora/80 md:block" style={st} />
    </li>
  );
}

export function Pipeline() {
  const reduced = !!useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 55%"] });

  return (
    <section aria-labelledby="home-pipeline" className="bg-deep py-24 md:py-28">
      <div className="wrap">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 id="home-pipeline" className="display max-w-[20ch] text-[clamp(34px,4.6vw,68px)]">
              <SplitReveal inView segments="How a discovery reaches the public" />
            </h2>
            <Reveal delay={0.15}>
              <p className="mt-4 max-w-[52ch] text-frost">
                Every item moves through the same four hands before it appears on the archive and on social channels.
              </p>
            </Reveal>
          </div>
          <Reveal delay={0.25}>
            <Link
              href="/studio/"
              className="inline-flex min-h-11 items-center text-[15px] font-medium text-ice underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-glacier"
            >
              Open the workspace
            </Link>
          </Reveal>
        </div>

        <div
          ref={ref}
          className="relative mt-10 overflow-hidden rounded-[var(--radius-lg)] border border-line bg-night/60 p-5 md:p-10"
        >
          <div aria-hidden className="grid-ground pointer-events-none absolute inset-0 opacity-60" />
          <ol className="relative flex flex-col items-stretch md:grid md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] md:items-stretch">
            {steps.map((s, i) => (
              <Fragment key={s.n}>
                <Node s={s} i={i} p={scrollYProgress} reduced={reduced} />
                {i < N - 1 && <Link2 i={i} p={scrollYProgress} reduced={reduced} />}
              </Fragment>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
