"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Search, X } from "lucide-react";
import { Button, Choices, formatDate, Kind, Loading, PageHeader, Photo } from "@/components/ui";
import { MoveLink } from "@/components/transition";
import { expeditionById } from "@/data/expeditions";
import { formatHeight, layers } from "@/lib/strata";
import { usePolaris } from "@/lib/store";
import type { Resource, ResourceType, Stratum } from "@/lib/types";
import { coverOf } from "./shared";

type TypeFilter = "all" | ResourceType;
type Sort = "height" | "newest" | "views";

const types: { id: TypeFilter; label: string }[] = [
  { id: "all", label: "Everything" },
  { id: "report", label: "Reports" },
  { id: "dataset", label: "Datasets" },
  { id: "publication", label: "Papers" },
  { id: "media", label: "Photographs and films" },
  { id: "activity", label: "Activities" },
];
const pick = <T extends string>(v: string | null, all: readonly T[], or: T) => (all.includes(v as T) ? (v as T) : or);
const words = (s: string) => s.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "").match(/[\p{L}\p{N}]+/gu) ?? [];

function haystack(r: Resource) {
  const e = r.expeditionId ? expeditionById(r.expeditionId) : undefined;
  return words([r.title, r.summary, r.authors.join(" "), r.tags.join(" "), e?.code, e?.name].join(" ")).join(" ");
}

/** Marks the searched words inside a title */
function Marked({ text, terms }: { text: string; terms: string[] }) {
  if (!terms.length) return text;
  const re = new RegExp(`(${terms.map((t) => t.replace(/[^\p{L}\p{N}]/gu, "")).filter(Boolean).join("|")})`, "giu");
  return text.split(re).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));
}

export function ArchiveBrowser() {
  const { resources, ready, problem } = usePolaris();
  const params = useSearchParams();
  const reduce = useReducedMotion();
  const [q, setQ] = useState(() => (params.get("q") ?? "").slice(0, 120));
  const [type, setType] = useState<TypeFilter>(() => pick(params.get("type"), types.map((t) => t.id), "all"));
  const [layer, setLayer] = useState<Stratum | null>(() => layers.find((l) => l.id === params.get("layer"))?.id ?? null);
  const [sort, setSort] = useState<Sort>(() => pick(params.get("sort"), ["height", "newest", "views"] as const, "height"));
  const [trip, setTrip] = useState(() => expeditionById(params.get("expedition") ?? "")?.id ?? null);
  const [near, setNear] = useState<string | null>(null);
  const rail = useRef<HTMLDivElement>(null);

  // the address always describes what is on screen, so a search can be shared
  useEffect(() => {
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (type !== "all") p.set("type", type);
    if (layer) p.set("layer", layer);
    if (trip) p.set("expedition", trip);
    if (sort !== "height") p.set("sort", sort);
    const s = p.toString();
    history.replaceState(history.state, "", s ? `?${s}` : location.pathname);
  }, [q, type, layer, trip, sort]);

  const published = useMemo(() => resources.filter((r) => r.status === "published").map((r) => ({ r, text: haystack(r) })), [resources]);
  const terms = useMemo(() => words(q), [q]);
  const inTypes = useMemo(
    () => published.filter(({ r, text }) => (type === "all" || r.type === type) && (!trip || r.expeditionId === trip) && terms.every((t) => ` ${text}`.includes(` ${t}`))).map((x) => x.r),
    [published, type, trip, terms],
  );
  const byHeight = useMemo(() => {
    const o = layers.map((l) => l.id);
    return [...inTypes].sort((a, b) => o.indexOf(a.stratum) - o.indexOf(b.stratum) || b.heightM - a.heightM);
  }, [inTypes]);
  const shown = useMemo(() => {
    const list = byHeight.filter((r) => !layer || r.stratum === layer);
    if (sort === "newest") return [...list].sort((a, b) => b.date.localeCompare(a.date));
    if (sort === "views") return [...list].sort((a, b) => b.views - a.views);
    return list;
  }, [byHeight, layer, sort]);

  // let the line down to the record under the pointer, or to the first one listed
  const target = shown.find((r) => r.id === near)?.id ?? shown[0]?.id;
  useEffect(() => {
    const place = () => {
      const box = rail.current;
      const dot = target ? box?.querySelector<HTMLElement>(`[data-dot="${CSS.escape(target)}"]`) : null;
      box?.style.setProperty("--to", dot ? `${dot.getBoundingClientRect().top - box.getBoundingClientRect().top + 4}px` : "0px");
    };
    place();
    const t = setTimeout(place, 620); // the layers have finished resizing by then
    return () => clearTimeout(t);
  }, [target, layer, ready, inTypes]);

  const clear = () => {
    setQ("");
    setType("all");
    setLayer(null);
    setTrip(null);
  };
  const filtered = !!(q.trim() || type !== "all" || layer || trip);

  return (
    <>
      <PageHeader title="The archive" lede="Every record hangs at the height it was collected. Search it, or pick a layer.">
        <form role="search" onSubmit={(e) => e.preventDefault()} className="relative max-w-[560px]">
          <label htmlFor="q" className="sr-only">Search the archive</label>
          <Search size={20} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#546a86]" />
          <input id="q" type="search" value={q} maxLength={120} onChange={(e) => setQ(e.target.value)} placeholder="Title, author, tag or expedition" className="field !min-h-[56px] !pl-12" />
        </form>
      </PageHeader>

      {!ready ? (
        <Loading className="h-[70svh]" />
      ) : (
        <div className="wrap grid gap-10 pt-14 md:grid-cols-[190px_minmax(0,1fr)] md:gap-14 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-20">
          <aside className="md:sticky md:top-[92px] md:self-start">
            <div ref={rail} className="section-rail max-md:!h-auto" role="group" aria-label="Filter by layer" data-some={layer ? "" : undefined}>
              {layers.map((l) => {
                const here = byHeight.filter((r) => r.stratum === l.id);
                return (
                  <button key={l.id} type="button" data-layer={l.id} aria-pressed={layer === l.id} onClick={() => setLayer(layer === l.id ? null : l.id)}>
                    <span className="label text-[17px]">{l.name}</span>
                    <span className="tabular ml-2 opacity-75">{here.length}</span>
                    {here.map((r, i) => (
                      <i key={r.id} data-dot={r.id} data-on={r.id === target ? "" : undefined} style={{ top: `${((i + 1) / (here.length + 1)) * 100}%` }} />
                    ))}
                  </button>
                );
              })}
              <span className="rail-line max-md:hidden" aria-hidden />
            </div>
          </aside>

          <div className="min-w-0">
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
              <Choices label="Type of record" value={type} options={types} onChange={setType} />
              <label className="flex items-center gap-3 text-ink-2">
                Sort by
                <select className="field !w-auto !min-h-[42px] !py-1.5" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                  <option value="height">height</option>
                  <option value="newest">newest</option>
                  <option value="views">most read</option>
                </select>
              </label>
            </div>

            <p className="mt-7 flex min-h-11 flex-wrap items-center gap-x-4 text-ink-2" role="status">
              <span>
                <span className="tabular font-semibold text-ink">{shown.length}</span> {shown.length === 1 ? "record" : "records"}
                {trip && ` from ${expeditionById(trip)!.code}`}
                {layer && ` ${layers.find((l) => l.id === layer)!.where}`}
                {q.trim() && ` for “${q.trim()}”`}
              </span>
              {filtered && (
                <button type="button" onClick={clear} className="inline-flex min-h-11 items-center gap-1.5 font-medium text-ink underline decoration-line-strong hover:decoration-orange">
                  <X size={16} aria-hidden /> Clear
                </button>
              )}
            </p>

            {problem && <p role="alert" className="mt-4 text-red">{problem}</p>}
            <ul className="border-t-[1.5px] border-line" onPointerLeave={() => setNear(null)}>
              <AnimatePresence mode="popLayout" initial={false}>
                {shown.map((r) => (
                  <motion.li
                    key={r.id}
                    layout={reduce ? false : "position"}
                    initial={reduce ? false : { opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, transition: { duration: 0.12 } }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="record group"
                    onPointerEnter={() => setNear(r.id)}
                    onFocus={() => setNear(r.id)}
                  >
                    <Photo base={coverOf(r)} className="aspect-[4/3]" sizes="180px" shared />
                    <div className="min-w-0">
                      <h2 className="label text-[clamp(20px,1.8vw,27px)] leading-[1.14]">
                        <MoveLink href={`/archive/item/?id=${encodeURIComponent(r.id)}`} shared=".record" className="after:absolute after:inset-0">
                          <span className="hang-title"><Marked text={r.title} terms={terms} /></span>
                        </MoveLink>
                      </h2>
                      <p className="mt-1.5 text-ink-2 [overflow-wrap:anywhere]">{r.authors.slice(0, 4).join(", ")}{r.authors.length > 4 && ` and ${r.authors.length - 4} more`}</p>
                      <p className="mt-0.5 flex flex-wrap gap-x-3 text-ink-3">
                        <Kind r={r} />
                        <span>{formatDate(r.date)}</span>
                        <span className="tabular font-semibold text-ink md:hidden">{formatHeight(r.heightM)}</span>
                      </p>
                    </div>
                    <p className="display tabular hidden text-right text-[clamp(26px,2.6vw,40px)] !tracking-[-0.02em] md:block">{formatHeight(r.heightM)}</p>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            {shown.length === 0 && (
              <div className="py-16">
                <p className="display text-[clamp(30px,3.4vw,50px)]">Nothing at this height</p>
                <p className="mt-3 max-w-[48ch] text-ink-2">No published record matches that search. Try fewer words, or look through every layer.</p>
                <Button className="mt-6" onClick={clear}>Show every record</Button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
