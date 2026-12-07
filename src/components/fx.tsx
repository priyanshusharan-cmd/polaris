"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import clsx from "clsx";
import { BASE } from "@/lib/base";

const EASE = [0.22, 1, 0.36, 1] as const;

/* ───────────── Intro: first visit per session, then the page "lifts" ───────────── */

const IntroCtx = createContext(true);
/** true once the intro curtain has lifted (or was skipped) */
export const useIntroDone = () => useContext(IntroCtx);

export function IntroProvider({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const [show, setShow] = useState<boolean | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem("polaris:intro") === "1";
      sessionStorage.setItem("polaris:intro", "1");
    } catch {
      /* private mode */
    }
    const skip = seen || reduced || window.location.pathname.replace(BASE, "") !== "/";
    setShow(!skip);
    if (skip) setDone(true);
  }, [reduced]);

  return (
    <IntroCtx.Provider value={done}>
      {children}
      <AnimatePresence onExitComplete={() => setDone(true)}>
        {show && <IntroCurtain onFinish={() => setShow(false)} />}
      </AnimatePresence>
      {show === null && <div aria-hidden className="fixed inset-0 z-[90] bg-night" />}
    </IntroCtx.Provider>
  );
}

function IntroCurtain({ onFinish }: { onFinish: () => void }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 1500);
      setN(Math.round((1 - Math.pow(1 - p, 3)) * 100));
      if (p < 1) raf = requestAnimationFrame(tick);
      else setTimeout(onFinish, 250);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onFinish]);

  const letters = "POLARIS".split("");
  return (
    <motion.div
      aria-hidden
      className="fixed inset-0 z-[90] flex items-center justify-center bg-night"
      initial={{ clipPath: "inset(0% 0% 0% 0%)" }}
      exit={{ clipPath: "inset(0% 0% 100% 0%)" }}
      transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
    >
      <div className="flex flex-col items-center">
        <svg viewBox="0 0 32 32" className="h-14 w-14 text-ice" fill="none">
          <motion.circle
            cx="16" cy="16" r="14.5" stroke="currentColor" strokeOpacity="0.4"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: EASE }}
          />
          <motion.circle
            cx="16" cy="16" r="9" stroke="currentColor" strokeOpacity="0.7"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, delay: 0.15, ease: EASE }}
          />
          <motion.path
            d="M16 3.5 18 14 28.5 16 18 18 16 28.5 14 18 3.5 16 14 14Z"
            fill="currentColor"
            initial={{ scale: 0, rotate: -90, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            style={{ transformOrigin: "16px 16px" }}
            transition={{ type: "spring", stiffness: 160, damping: 14, delay: 0.35 }}
          />
        </svg>
        <div className="mt-6 flex overflow-hidden text-[13px] tracking-[0.5em] text-ice">
          {letters.map((l, i) => (
            <motion.span
              key={i}
              initial={{ y: "110%" }}
              animate={{ y: "0%" }}
              transition={{ duration: 0.7, delay: 0.3 + i * 0.05, ease: EASE }}
              className="mono inline-block"
            >
              {l}
            </motion.span>
          ))}
        </div>
      </div>
      <div className="absolute bottom-8 left-[clamp(16px,4vw,48px)] right-[clamp(16px,4vw,48px)] flex items-end justify-between">
        <span className="text-sm text-mist">NCPOR, SIH26063</span>
        <span className="display text-[64px] leading-none text-ice tabular-nums">{String(n).padStart(2, "0")}</span>
      </div>
      <motion.div
        className="absolute bottom-0 left-0 h-px bg-gradient-to-r from-glacier to-aurora"
        style={{ width: `${n}%` }}
      />
    </motion.div>
  );
}

/* ───────────── Split-text headline reveal ───────────── */

type Seg = { text: string; className?: string };

/** Each word slides up out of its own mask, staggered. Pass segments to style parts (e.g. italics). */
export function SplitReveal({
  segments,
  delay = 0,
  stagger = 0.055,
  start = true,
  inView = false,
  className,
}: {
  segments: Seg[] | string;
  delay?: number;
  stagger?: number;
  start?: boolean;
  /** trigger when scrolled into view instead of on mount */
  inView?: boolean;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const segs: Seg[] = typeof segments === "string" ? [{ text: segments }] : segments;
  // Observe the whole line: each word starts hidden inside its mask, so it can never be "in view" itself.
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.4 });
  const go = start && (!inView || seen);
  let i = 0;
  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{segs.map((s) => s.text).join("")}</span>
      <span aria-hidden>
        {segs.map((s, si) =>
          s.text.split(/(\s+)/).map((w, wi) => {
            if (/^\s+$/.test(w) || w === "") return w ? <span key={`${si}-${wi}`}> </span> : null;
            const idx = i++;
            return (
              <span key={`${si}-${wi}`} className="inline-block overflow-hidden pb-[0.12em] -mb-[0.12em] align-bottom">
                <motion.span
                  className={clsx("inline-block will-change-transform", s.className)}
                  initial={reduced ? false : { y: "105%", rotate: 4, opacity: 0 }}
                  animate={go ? { y: "0%", rotate: 0, opacity: 1 } : undefined}
                  transition={{ duration: 0.95, delay: delay + idx * stagger, ease: EASE }}
                >
                  {w}
                </motion.span>
              </span>
            );
          }),
        )}
      </span>
    </span>
  );
}

/* ───────────── Scroll reveals ───────────── */

/** Fades, lifts and de-blurs once when scrolled into view */
export function Reveal({
  children,
  delay = 0,
  y = 28,
  className,
  as = "div",
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  as?: "div" | "li" | "section" | "p";
}) {
  const reduced = useReducedMotion();
  const Tag = motion[as] as typeof motion.div;
  if (reduced) return <Tag className={className}>{children}</Tag>;
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.9, delay, ease: EASE }}
    >
      {children}
    </Tag>
  );
}

/** Image that wipes open from the bottom with a settling zoom, once, on view. Give it the frame's size via className. */
export function ClipReveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  // Observe an unclipped wrapper: a fully clipped element never counts as in view.
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.2 });
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <div ref={ref} className={className}>
      <motion.div
        className="h-full w-full"
        initial={{ clipPath: "inset(100% 0% 0% 0%)", scale: 1.05 }}
        animate={seen ? { clipPath: "inset(0% 0% 0% 0%)", scale: 1 } : undefined}
        transition={{ duration: 1.1, delay, ease: [0.76, 0, 0.24, 1] }}
      >
        {children}
      </motion.div>
    </div>
  );
}

/** Drifts its content -6% to 6% vertically as it crosses the viewport. Parent should clip (overflow-hidden) and content be oversized (scale-110). */

export function Parallax({
  children,
  amount = 6,
  className,
}: {
  children: React.ReactNode;
  amount?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [`-${amount}%`, `${amount}%`]);
  return (
    <div ref={ref} className={className}>
      <motion.div style={reduced ? undefined : { y, scale: 1.14 }} className="h-full w-full">
        {children}
      </motion.div>
    </div>
  );
}

/* ───────────── Scroll progress bar ───────────── */

export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });
  return (
    <motion.div
      aria-hidden
      style={{ scaleX }}
      className="fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-gradient-to-r from-glacier via-aurora to-glacier"
    />
  );
}

/* ───────────── Cursor glow (fine pointers only) ───────────── */

export function CursorGlow() {
  const x = useMotionValue(-400);
  const y = useMotionValue(-400);
  const sx = useSpring(x, { stiffness: 120, damping: 20, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 120, damping: 20, mass: 0.6 });
  const [on, setOn] = useState(false);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setOn(true);
    const move = (e: PointerEvent) => {
      x.set(e.clientX - 300);
      y.set(e.clientY - 300);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [x, y]);

  if (!on) return null;
  return (
    <motion.div
      aria-hidden
      style={{ x: sx, y: sy }}
      className="pointer-events-none fixed left-0 top-0 z-[1] h-[600px] w-[600px] rounded-full bg-[radial-gradient(circle,rgba(127,216,234,0.07)_0%,transparent_60%)] mix-blend-screen"
    />
  );
}

/* ───────────── Magnetic wrapper ───────────── */

export function Magnetic({ children, strength = 0.28 }: { children: React.ReactNode; strength?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 260, damping: 18, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 260, damping: 18, mass: 0.4 });

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * strength);
    y.set((e.clientY - (r.top + r.height / 2)) * strength);
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.span ref={ref} style={{ x: sx, y: sy }} onPointerMove={onMove} onPointerLeave={reset} className="inline-flex">
      {children}
    </motion.span>
  );
}
