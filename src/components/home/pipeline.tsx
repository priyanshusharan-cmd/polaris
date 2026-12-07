"use client";

import { Fragment, useState } from "react";
import clsx from "clsx";
import { Pause, Play } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { Sweep } from "./fx";
import { Card } from "@/components/ui";

const steps = [
  { n: "01", title: "Upload", who: "Researcher", href: "/upload/", note: "Adds a report, dataset or media file with its expedition." },
  { n: "02", title: "Review", who: "Admin", href: "/admin/", note: "Checks the record and approves it or asks for changes." },
  { n: "03", title: "Publish", who: "Archive", href: "/archive/", note: "Approved items become searchable and open to read." },
  { n: "04", title: "Share", who: "Outreach studio", href: "/studio/", note: "Drafts and schedules posts that point back to the item." },
];

const css = `
.pipe-pulse{position:absolute;width:8px;height:8px;border-radius:99px;background:var(--aurora);box-shadow:0 0 12px 3px rgba(92,242,176,.7);opacity:0;top:calc(50% - 4px);left:0;animation:pipe-h 3s linear infinite;animation-delay:var(--d)}
@keyframes pipe-h{0%{left:0;opacity:0}4%{opacity:1}28%{opacity:1}32%,100%{left:calc(100% - 8px);opacity:0}}
@keyframes pipe-v{0%{top:0;opacity:0}4%{opacity:1}28%{opacity:1}32%,100%{top:calc(100% - 8px);opacity:0}}
@media (max-width:767px){.pipe-pulse{top:0;left:calc(50% - 4px);animation-name:pipe-v}}
.pipe-paused .pipe-pulse{animation-play-state:paused}
`;

export function Pipeline() {
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();

  return (
    <section aria-labelledby="home-pipeline" className="bg-deep py-24 md:py-28">
      <style>{css}</style>
      <div className="wrap">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 id="home-pipeline" className="display max-w-[18ch] text-[clamp(40px,5.5vw,76px)]">
              How a discovery reaches the public
            </h2>
            <p className="mt-4 max-w-[52ch] text-frost">
              Every item moves through the same four hands before it appears on the archive and on social channels.
            </p>
          </div>
          {!reduced && (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-pressed={paused}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line-strong px-5 text-[15px] text-ice transition-[background-color,border-color,transform] duration-200 hover:border-ice/60 hover:bg-white/[0.04] active:scale-[0.97] max-md:w-full"
            >
              {paused ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}
              {paused ? "Play the pulses" : "Pause the pulses"}
            </button>
          )}
        </div>

        <div
          className={clsx(
            "relative mt-10 overflow-hidden rounded-[var(--radius-lg)] border border-line bg-night/60 p-5 md:p-10",
            paused && "pipe-paused",
          )}
        >
          <div aria-hidden className="grid-ground pointer-events-none absolute inset-0 opacity-60" />
          <ol className="relative flex flex-col items-stretch md:grid md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] md:items-stretch">
            {steps.map((s, i) => (
              <Fragment key={s.n}>
                <li className="contents">
                  <Card href={s.href} className="h-full bg-panel">
                    <div className="flex h-full flex-col p-5 md:min-h-[230px]">
                      <span className="mono text-xs text-glacier">{s.n}</span>
                      <span className="display mt-3 text-4xl">{s.title}</span>
                      <span className="mt-1 text-[15px] font-medium text-ice">{s.who}</span>
                      <span className="mt-3 text-sm leading-relaxed text-frost">{s.note}</span>
                      <span className="mono mt-auto pt-4 text-xs text-mist transition-colors group-hover:text-glacier">
                        {s.href}
                      </span>
                    </div>
                    <Sweep />
                  </Card>
                </li>
                {i < steps.length - 1 && (
                  <li aria-hidden className="relative h-12 md:h-auto md:w-14 lg:w-24">
                    <span className="absolute bg-line-strong max-md:inset-y-0 max-md:left-1/2 max-md:w-px md:inset-x-0 md:top-1/2 md:h-px" />
                    {!reduced && <span className="pipe-pulse" style={{ ["--d" as string]: `${i}s` }} />}
                  </li>
                )}
              </Fragment>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
