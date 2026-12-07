"use client";

import { useEffect, useRef } from "react";
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";

/** Gradient that sweeps across a `.group` parent on hover (transform only) */
export function Sweep() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0 z-10 -translate-x-full bg-[linear-gradient(100deg,transparent_30%,rgba(127,216,234,0.14)_50%,transparent_70%)] transition-transform duration-[900ms] ease-[var(--ease-out)] group-hover:translate-x-full"
    />
  );
}

/** Underline that draws left to right when the parent `.group` is hovered or focused */
export function DrawUnderline() {
  return (
    <span
      aria-hidden
      className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-glacier transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-x-100 group-focus-visible:scale-x-100"
    />
  );
}

/** Number that rolls up once, when it first scrolls into view (or on mount if already visible) */
export function Count({ to, className, suffix = "" }: { to: number; className?: string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduced = useReducedMotion();
  const mv = useMotionValue(reduced ? to : 0);
  const text = useTransform(mv, (v) => `${Math.round(v).toLocaleString("en-IN")}${suffix}`);

  useEffect(() => {
    if (!inView || reduced) return;
    const c = animate(mv, to, { type: "spring", duration: 1.6, bounce: 0 });
    return () => c.stop();
  }, [inView, reduced, to, mv]);

  return (
    <motion.span ref={ref} className={className}>
      {text}
    </motion.span>
  );
}

/** Words that rise out of a mask, staggered, once on mount */
export function SplitWords({ text, className, delay = 0 }: { text: string; className?: string; delay?: number }) {
  const reduced = useReducedMotion();
  return (
    <span className={className} aria-label={text}>
      {text.split(" ").map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.12em] align-bottom">
          <motion.span
            className="inline-block"
            initial={reduced ? { opacity: 0 } : { y: "105%" }}
            animate={reduced ? { opacity: 1 } : { y: "0%" }}
            transition={{ duration: 0.8, delay: delay + i * 0.07, ease: [0.22, 1, 0.36, 1] }}
          >
            {w}&nbsp;
          </motion.span>
        </span>
      ))}
    </span>
  );
}
