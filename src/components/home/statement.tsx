"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";

const TEXT =
  "Since 1981, Indian scientists have spent more than forty winters at the bottom of the world. What they bring back belongs to everyone.";
const words = TEXT.split(" ");
const EMPHASIS_FROM = words.length - 4;

function Word({ word, i, p }: { word: string; i: number; p: MotionValue<number> }) {
  const n = words.length;
  const start = 0.1 + (i / n) * 0.68;
  const color = useTransform(p, [start, start + 0.1], ["#4f6879", "#eef6f9"]);
  return (
    <motion.span style={{ color }} className={i >= EMPHASIS_FROM ? "italic" : undefined}>
      {word}{" "}
    </motion.span>
  );
}

const textCls = "display max-w-[22ch] text-[clamp(32px,5.6vw,84px)] leading-[1.04] md:max-w-[24ch]";

export function Statement() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  if (reduced) {
    return (
      <section aria-label="Statement" className="bg-night py-32">
        <div className="wrap">
          <h2 className={textCls + " text-ice"}>{TEXT}</h2>
        </div>
      </section>
    );
  }

  return (
    <section ref={ref} aria-label="Statement" className="relative h-[200vh] bg-night">
      <div className="sticky top-0 flex h-[100svh] items-center">
        <div className="wrap">
          <h2 className={textCls} aria-label={TEXT}>
            <span aria-hidden>
              {words.map((w, i) => (
                <Word key={i} word={w} i={i} p={scrollYProgress} />
              ))}
            </span>
          </h2>
        </div>
      </div>
    </section>
  );
}
