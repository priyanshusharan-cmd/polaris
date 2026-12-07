"use client";

import { useState } from "react";
import clsx from "clsx";
import { motion, useReducedMotion } from "motion/react";
import { photo, photos, srcSet } from "@/data/photos";
import { stations } from "@/data/stations";
import { ClipReveal, Reveal, SplitReveal } from "@/components/fx";

const stationPhoto: Record<string, { base: string; alt: string }> = {
  maitri: { base: photos.fieldCamp, alt: "Field camp tents on the ice near an Antarctic station" },
  bharati: { base: photos.shipDeck, alt: "Ship deck in polar waters on the way to the Larsemann Hills" },
  himadri: { base: photos.svalbardGlacier, alt: "A glacier meeting the fjord at Svalbard" },
  himansh: { base: photos.glacierAerial, alt: "Aerial view of a Himalayan glacier" },
  "dakshin-gangotri": { base: photos.icebergGrey, alt: "Grey iceberg off the Antarctic coast" },
};

const order = ["maitri", "bharati", "himadri", "himansh", "dakshin-gangotri"];
const list = order.flatMap((id) => stations.find((s) => s.id === id) ?? []);
const ease = [0.22, 1, 0.36, 1] as const;

export function Stations() {
  const [active, setActive] = useState(list[0].id);
  const [prev, setPrev] = useState<string | null>(null);
  const reduced = useReducedMotion();

  const choose = (id: string) => {
    if (id === active) return;
    setPrev(active);
    setActive(id);
  };

  return (
    <section aria-labelledby="home-stations" className="bg-deep py-24 md:py-28">
      <div className="wrap">
        <h2 id="home-stations" className="display text-[clamp(34px,4.6vw,68px)]">
          <SplitReveal inView segments="Stations" />
        </h2>
        <Reveal delay={0.15}>
          <p className="mt-4 max-w-[52ch] text-frost">
            Four working stations at the poles and in the Himalaya, and the first one, now closed.
          </p>
        </Reveal>

        <div className="mt-10 grid gap-8 md:grid-cols-[1.15fr_1fr] md:gap-14">
          <ClipReveal className="rounded-[var(--radius-lg)] md:min-h-[520px]">
          <div className="relative aspect-[4/3] h-full overflow-hidden rounded-[var(--radius-lg)] border border-line bg-panel md:aspect-auto md:min-h-[520px]">
            {list.map((s) => {
              const p = stationPhoto[s.id];
              const on = s.id === active;
              const shown = on || s.id === prev;
              return (
                <motion.img
                  key={s.id}
                  src={photo(p.base, 960)}
                  srcSet={srcSet(p.base)}
                  sizes="(max-width: 768px) 100vw, 55vw"
                  alt={p.alt}
                  aria-hidden={!on}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover"
                  style={{ zIndex: on ? 2 : shown ? 1 : 0 }}
                  initial={false}
                  animate={
                    reduced
                      ? { opacity: on ? 1 : 0 }
                      : {
                          clipPath: shown ? "inset(0% 0% 0% 0%)" : "inset(0% 0% 0% 100%)",
                          scale: shown ? 1 : 1.12,
                        }
                  }
                  transition={shown ? { duration: reduced ? 0.3 : 0.9, ease } : { duration: 0 }}
                />
              );
            })}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 z-[3] bg-[linear-gradient(0deg,rgba(5,13,22,0.35),transparent_40%)]"
            />
          </div>
          </ClipReveal>

          <ul className="flex flex-col">
            {list.map((s, i) => {
              const on = s.id === active;
              return (
                <li key={s.id} className="relative">
                  <DrawRule delay={i * 0.12} reduced={!!reduced} />
                  {i === list.length - 1 && <DrawRule delay={(i + 1) * 0.12} reduced={!!reduced} bottom />}
                  {on && (
                    <motion.span
                      layoutId="station-rail"
                      aria-hidden
                      className="absolute inset-y-0 left-0 w-0.5 bg-glacier"
                      transition={{ type: "spring", duration: 0.5, bounce: 0.15 }}
                    />
                  )}
                  <button
                    type="button"
                    aria-current={on}
                    onMouseEnter={() => choose(s.id)}
                    onFocus={() => choose(s.id)}
                    onClick={() => choose(s.id)}
                    className="flex min-h-11 w-full items-baseline justify-between gap-4 py-5 text-left"
                  >
                    <span className="min-w-0">
                      <span
                        className={clsx(
                          "display block text-[clamp(28px,3.4vw,46px)] transition-[color,transform] duration-300 ease-[var(--ease-out)]",
                          on ? "translate-x-4 text-ice" : "text-mist",
                        )}
                      >
                        {s.name}
                      </span>
                      <span
                        className={clsx(
                          "mt-1 block text-sm text-frost transition-transform duration-300 ease-[var(--ease-out)]",
                          on && "translate-x-4",
                        )}
                      >
                        {s.location}
                        {s.status === "decommissioned" && (
                          <span className="ml-2 rounded-full border border-line px-2 py-0.5 text-xs text-mist">
                            Decommissioned
                          </span>
                        )}
                      </span>
                    </span>
                    <span className={clsx("tabular shrink-0 text-sm transition-colors duration-300", on ? "text-glacier" : "text-mist")}>
                      Est. {s.established}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** Hairline that draws left to right when it scrolls into view */
function DrawRule({ delay, reduced, bottom }: { delay: number; reduced: boolean; bottom?: boolean }) {
  return (
    <motion.span
      aria-hidden
      className={clsx("pointer-events-none absolute inset-x-0 h-px origin-left bg-line-strong", bottom ? "bottom-0" : "top-0")}
      initial={reduced ? false : { scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true, amount: 1 }}
      transition={{ duration: 1.1, delay, ease }}
    />
  );
}
