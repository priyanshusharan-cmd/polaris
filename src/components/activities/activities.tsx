"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { activityNames, coverOf, formatSpan } from "@/components/archive/shared";
import { MoveLink } from "@/components/transition";
import { Choices, Loading, Photo } from "@/components/ui";
import { usePolaris } from "@/lib/store";
import type { Activity, ActivityKind } from "@/lib/types";

const part = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-IN", o);

/** A calendar file anyone can open, made in the browser */
function calendar(a: Activity) {
  const d = (iso: string, add = 0) => new Date(Date.parse(`${iso}T00:00:00Z`) + add * 864e5).toISOString().slice(0, 10).replaceAll("-", "");
  const esc = (s: string) => s.replace(/([\\;,])/g, "\\$1").replace(/\r?\n/g, "\\n");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Polaris//EN", "BEGIN:VEVENT", `UID:${a.id}@polaris`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART;VALUE=DATE:${d(a.date)}`, `DTEND;VALUE=DATE:${d(a.endDate ?? a.date, 1)}`, `SUMMARY:${esc(a.title)}`, `LOCATION:${esc(a.place)}`, `DESCRIPTION:${esc(a.summary)}`, "END:VEVENT", "END:VCALENDAR"];
  const url = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" }));
  Object.assign(document.createElement("a"), { href: url, download: "polaris-activity.ics" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function Activities() {
  const { resources, ready } = usePolaris();
  const [kind, setKind] = useState<ActivityKind | "all">("all");
  const all = useMemo(() => resources.filter((r): r is Activity => r.type === "activity" && r.status === "published"), [resources]);
  if (!ready) return <Loading />;
  const today = new Date().toISOString().slice(0, 10);
  const list = all.filter((a) => kind === "all" || a.kind === kind);
  const coming = list.filter((a) => (a.endDate ?? a.date) >= today).sort((a, b) => a.date.localeCompare(b.date));
  const past = list.filter((a) => (a.endDate ?? a.date) < today).sort((a, b) => b.date.localeCompare(a.date));
  const kinds = [...new Set(all.map((a) => a.kind))];
  return (
    <div className="wrap pt-14">
      <Choices label="Kind of activity" value={kind} onChange={setKind} options={[{ id: "all" as const, label: "Everything", count: all.length }, ...kinds.map((k) => ({ id: k, label: activityNames[k], count: all.filter((a) => a.kind === k).length }))]} />
      <Group title="Coming up" items={coming} empty="Nothing is planned yet. Look back soon." ahead />
      <Group title="Looking back" items={past} empty="Nothing of this kind has happened yet." />
    </div>
  );
}

function Group({ title, items, empty, ahead }: { title: string; items: Activity[]; empty: string; ahead?: boolean }) {
  const reduce = useReducedMotion();
  return (
    <section className="mt-16 first-of-type:mt-14" aria-label={title}>
      <h2 className="display text-[clamp(34px,4vw,62px)]">{title}</h2>
      {items.length === 0 && <p className="mt-4 text-ink-2">{empty}</p>}
      <ul className="mt-7 border-t-[1.5px] border-line empty:hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          {items.map((a) => (
            <motion.li
              key={a.id}
              layout={reduce ? false : "position"}
              initial={reduce ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="activity group"
            >
              <p className="activity-date tabular" data-ahead={ahead || undefined}>
                <span className="display">{part(a.date, { day: "numeric" })}</span>
                <span>{part(a.date, { month: "long" })}<br />{a.date.slice(0, 4)}</span>
              </p>
              <div className="min-w-0">
                <h3 className="label text-[clamp(22px,2.1vw,32px)] leading-[1.1]">
                  <MoveLink href={`/archive/item/?id=${encodeURIComponent(a.id)}`} shared=".activity"><span className="hang-title group-hover:!bg-[length:100%_1.5px]">{a.title}</span></MoveLink>
                </h3>
                <p className="mt-2 font-medium">{activityNames[a.kind]}, {a.place}</p>
                {a.endDate && <p className="text-ink-3">{formatSpan(a.date, a.endDate)}</p>}
                <p className="mt-2 max-w-[58ch] text-ink-2">{a.summary}</p>
                {ahead ? <button type="button" className="btn btn-ghost mt-4 min-h-[42px]" onClick={() => calendar(a)}>Add to calendar</button> : a.audience && <p className="mt-2 text-ink-3">{a.audience.toLocaleString("en-IN")} people came</p>}
              </div>
              <Photo base={coverOf(a)} className="aspect-[4/3] max-md:order-first" sizes="(max-width: 767px) 100vw, 280px" shared />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </section>
  );
}
