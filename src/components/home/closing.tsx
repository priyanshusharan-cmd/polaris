"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Button } from "@/components/ui";
import { Parallax, Reveal, SplitReveal } from "@/components/fx";
import { photo, photos, srcSet } from "@/data/photos";

export function Closing() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.82, 1]);
  const clip = useTransform(scrollYProgress, [0, 0.85], ["inset(0% 50% 0% 50%)", "inset(0% 0% 0% 0%)"]);

  return (
    <section
      ref={ref}
      aria-labelledby="home-closing"
      className="relative flex min-h-[100svh] items-center overflow-hidden bg-night py-24"
    >
      <motion.div className="absolute inset-0" style={reduced ? undefined : { clipPath: clip }}>
        <Parallax className="h-full w-full" amount={8}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo(photos.auroraIgloo, 960)}
            srcSet={srcSet(photos.auroraIgloo)}
            sizes="100vw"
            alt="Green aurora over an igloo-shaped shelter on the ice"
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        </Parallax>
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(0deg,rgba(5,13,22,0.92)_0%,rgba(5,13,22,0.6)_50%,rgba(5,13,22,0.75)_100%)]"
        />
      </motion.div>
      <div className="wrap relative">
        <motion.h2
          id="home-closing"
          className="display max-w-[14ch] origin-left text-[clamp(44px,8vw,120px)] leading-[0.95]"
          style={reduced ? undefined : { scale }}
        >
          <SplitReveal inView segments="Ninety degrees south. No paywall." stagger={0.09} />
        </motion.h2>
        <Reveal delay={0.4} className="mt-10">
          <Button href="/archive/">Explore the archive</Button>
        </Reveal>
      </div>
    </section>
  );
}
