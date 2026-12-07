"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Card, Photo } from "@/components/ui";
import { Sweep } from "@/components/home/fx";
import { photos } from "@/data/photos";
import { stations } from "@/data/stations";

/* Stylised continent: radii (in map units) every 15 degrees around (50,52), smoothed with Catmull-Rom */
const CX = 50;
const CY = 52;
const RADII = [27, 29, 31, 30, 28, 30, 27, 30, 34, 40, 34, 28, 30, 31, 31, 32, 33, 36, 33, 34, 32, 31, 30, 28];

function continentPath() {
  const pts = RADII.map((r, i) => {
    const a = (i * 15 * Math.PI) / 180;
    return [CX + r * Math.cos(a), CY + r * Math.sin(a)] as const;
  });
  const n = pts.length;
  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${c1[0].toFixed(2)} ${c1[1].toFixed(2)}, ${c2[0].toFixed(2)} ${c2[1].toFixed(2)}, ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d + " Z";
}

const antarctic = stations.filter((s) => s.region === "antarctic");
const others = stations.filter((s) => s.id === "himadri" || s.id === "himansh");

const css = `
.marker-ring{animation:marker-ring 3.2s ease-out infinite;animation-delay:var(--d)}
@keyframes marker-ring{0%{transform:scale(.6);opacity:.55}70%,100%{transform:scale(2.6);opacity:0}}
`;

export function StationMap() {
  const [active, setActive] = useState<string | null>(null);
  const reduced = useReducedMotion();
  const path = useMemo(continentPath, []);
  const current = antarctic.find((s) => s.id === active);

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <style>{css}</style>
      <Card className="bg-panel/60 p-4 md:p-8">
        <div className="relative mx-auto aspect-square w-full max-w-[640px]">
          <svg viewBox="0 0 100 100" role="img" aria-label="Stylised map of Antarctica with India's three Antarctic stations" className="absolute inset-0 h-full w-full">
            <g fill="none" stroke="var(--line-strong)" strokeWidth="0.25" strokeDasharray="0.8 1.2">
              {[12, 24, 36, 48].map((r) => (
                <circle key={r} cx={CX} cy={CY} r={r} />
              ))}
            </g>
            <g stroke="var(--line)" strokeWidth="0.2">
              {[0, 45, 90, 135].map((a) => {
                const rad = (a * Math.PI) / 180;
                return (
                  <line key={a} x1={CX - 48 * Math.cos(rad)} y1={CY - 48 * Math.sin(rad)} x2={CX + 48 * Math.cos(rad)} y2={CY + 48 * Math.sin(rad)} />
                );
              })}
            </g>
            <motion.path
              d={path}
              fill="rgba(127,216,234,0.06)"
              stroke="var(--glacier)"
              strokeWidth="0.45"
              strokeLinejoin="round"
              initial={reduced ? false : { pathLength: 0, fillOpacity: 0 }}
              whileInView={{ pathLength: 1, fillOpacity: 1 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 2.2, ease: [0.22, 1, 0.36, 1] }}
            />
            <path d={path} fill="none" stroke="var(--glacier)" strokeOpacity="0.18" strokeWidth="1.6" transform={`translate(${CX} ${CY}) scale(0.94) translate(${-CX} ${-CY})`} />
            <text x="50" y="3.5" textAnchor="middle" fontSize="2.2" fill="var(--mist)" className="tabular">
              0°
            </text>
            <text x="97" y="89" textAnchor="end" fontSize="2.2" fill="var(--mist)" className="tabular">
              60°S
            </text>
          </svg>

          {antarctic.map((s, i) => {
            const live = s.status === "active";
            const labelLeft = s.map.x > 60;
            return (
              <button
                key={s.id}
                type="button"
                aria-label={`${s.name}, established ${s.established}`}
                onMouseEnter={() => setActive(s.id)}
                onMouseLeave={() => setActive((a) => (a === s.id ? null : a))}
                onFocus={() => setActive(s.id)}
                onBlur={() => setActive((a) => (a === s.id ? null : a))}
                onClick={() => setActive(s.id)}
                className="absolute grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
                style={{ left: `${s.map.x}%`, top: `${s.map.y}%` }}
              >
                {live && !reduced && (
                  <span aria-hidden className="marker-ring absolute h-4 w-4 rounded-full bg-aurora" style={{ ["--d" as string]: `${i * 0.8}s` }} />
                )}
                <motion.span
                  aria-hidden
                  animate={{ scale: active === s.id ? 1.4 : 1 }}
                  transition={{ type: "spring", duration: 0.4, bounce: 0.3 }}
                  className={live ? "h-3 w-3 rounded-full bg-aurora" : "h-3 w-3 rounded-full border border-mist bg-night"}
                />
                <span
                  aria-hidden
                  className={`tabular pointer-events-none absolute top-1/2 -translate-y-1/2 whitespace-nowrap text-xs text-frost ${labelLeft ? "right-full mr-1" : "left-full ml-1"}`}
                >
                  {s.name}
                </span>
              </button>
            );
          })}

          <AnimatePresence>
            {current && (
              <motion.div
                key={current.id}
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                style={{ left: `${Math.min(Math.max(current.map.x, 30), 70)}%`, top: `${current.map.y > 45 ? current.map.y - 8 : current.map.y + 9}%`, transformOrigin: current.map.y > 45 ? "bottom" : "top" }}
                className={`pointer-events-none absolute z-10 w-[min(260px,70%)] -translate-x-1/2 rounded-[var(--radius)] border border-line-strong bg-night/95 p-4 shadow-xl backdrop-blur ${current.map.y > 45 ? "-translate-y-full" : ""}`}
                role="status"
              >
                <p className="display text-2xl">{current.name}</p>
                <p className="tabular mt-1 text-xs text-glacier">
                  Est. {current.established}, {current.status === "active" ? "active" : "decommissioned"}
                </p>
                <p className="mt-2 text-[13px] leading-snug text-frost">{current.location}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Card>

      <div className="flex flex-col gap-4">
        {others.map((s) => (
          <Card key={s.id} className="bg-panel">
            <div className="grid sm:grid-cols-[150px_1fr] lg:grid-cols-1 xl:grid-cols-[150px_1fr]">
              <Photo
                base={s.id === "himadri" ? photos.svalbardGlacier : photos.glacierAerial}
                alt={s.id === "himadri" ? "Glacier front at Svalbard near Himadri" : "Aerial view of the Himalayan glacier basin near Himansh"}
                className="h-36 sm:h-full lg:h-36 xl:h-full"
                sizes="(max-width: 768px) 100vw, 300px"
              />
              <div className="p-5">
                <p className="tabular text-xs text-glacier">
                  {s.region === "arctic" ? "Arctic" : "Himalaya"}, est. {s.established}
                </p>
                <h3 className="display mt-1 text-3xl">{s.name}</h3>
                <p className="mt-1 text-sm text-frost">{s.location}</p>
                <p className="mt-3 text-[13px] leading-relaxed text-mist">{s.summary}</p>
              </div>
            </div>
            <Sweep />
          </Card>
        ))}
      </div>
    </div>
  );
}
