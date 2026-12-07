"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import clsx from "clsx";
import { ArrowDownUp, ArrowUpRight, Download, Eye, LayoutGrid, List, Search, X } from "lucide-react";
import { ClipReveal } from "@/components/fx";
import { Card, Enter, formatDate, formatNumber, PageHeader, Photo, TypeBadge } from "@/components/ui";
import { usePolaris } from "@/lib/store";
import { expeditionById } from "@/data/expeditions";
import type { Resource, ResourceType } from "@/lib/types";
import { coverOf, ease, regionLabel } from "./shared";

type TypeFilter = "all" | ResourceType;
type Sort = "newest" | "views" | "downloads";
type View = "grid" | "list";

const typeChips: { id: TypeFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "report", label: "Reports" },
  { id: "dataset", label: "Datasets" },
  { id: "publication", label: "Publications" },
  { id: "media", label: "Media" },
];

const sortLabel: Record<Sort, string> = { newest: "Newest", views: "Most viewed", downloads: "Most downloaded" };

const selectCls =
  "min-h-11 w-full appearance-none rounded-full border border-line bg-panel/70 pl-4 pr-9 text-sm text-ice transition-colors duration-200 hover:border-line-strong focus-visible:border-glacier";

function isType(v: string | null): v is ResourceType {
  return v === "report" || v === "dataset" || v === "publication" || v === "media";
}

export function ArchiveBrowser() {
  const { resources, ready } = usePolaris();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const reduce = useReducedMotion();
  const searchRef = useRef<HTMLInputElement>(null);

  const [q, setQ] = useState(params.get("q") ?? "");
  const [debounced, setDebounced] = useState(q);
  const [type, setType] = useState<TypeFilter>(() => {
    const t = params.get("type");
    return isType(t) ? t : "all";
  });
  const [expedition, setExpedition] = useState(params.get("expedition") ?? "");
  const [region, setRegion] = useState(params.get("region") ?? "");
  const [year, setYear] = useState(params.get("year") ?? "");
  const [access, setAccess] = useState(params.get("access") ?? "");
  const [sort, setSort] = useState<Sort>(() => {
    const s = params.get("sort");
    return s === "views" || s === "downloads" ? s : "newest";
  });
  const [view, setView] = useState<View>("grid");
  const [intro, setIntro] = useState(true);
  useEffect(() => {
    if (!ready) return;
    const t = window.setTimeout(() => setIntro(false), 1400);
    return () => window.clearTimeout(t);
  }, [ready]);

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(q), 180);
    return () => window.clearTimeout(t);
  }, [q]);

  /* "/" focuses search */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = document.activeElement as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  /* keep URL in sync, no scroll jump */
  useEffect(() => {
    const next = new URLSearchParams();
    if (debounced.trim()) next.set("q", debounced.trim());
    if (type !== "all") next.set("type", type);
    if (expedition) next.set("expedition", expedition);
    if (region) next.set("region", region);
    if (year) next.set("year", year);
    if (access) next.set("access", access);
    if (sort !== "newest") next.set("sort", sort);
    const qs = next.toString();
    if (qs === params.toString()) return;
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [debounced, type, expedition, region, year, access, sort, pathname, router, params]);

  const published = useMemo(() => resources.filter((r) => r.status === "published"), [resources]);

  const years = useMemo(
    () => Array.from(new Set(published.map((r) => r.date.slice(0, 4)))).sort().reverse(),
    [published],
  );

  const results = useMemo(() => {
    const needle = debounced.trim().toLowerCase();
    const list = published.filter((r) => {
      if (type !== "all" && r.type !== type) return false;
      if (expedition && r.expeditionId !== expedition) return false;
      if (region) {
        const reg = r.expeditionId ? expeditionById(r.expeditionId)?.region : undefined;
        if (region === "none" ? !!reg : reg !== region) return false;
      }
      if (year && !r.date.startsWith(year)) return false;
      if (access && r.access !== access) return false;
      if (needle) {
        const hay = [r.title, r.summary, ...r.tags, ...r.authors].join(" ").toLowerCase();
        if (!needle.split(/\s+/).every((w) => hay.includes(w))) return false;
      }
      return true;
    });
    const by: Record<Sort, (a: Resource, b: Resource) => number> = {
      newest: (a, b) => b.date.localeCompare(a.date),
      views: (a, b) => b.views - a.views,
      downloads: (a, b) => b.downloads - a.downloads,
    };
    return [...list].sort(by[sort]);
  }, [published, debounced, type, expedition, region, year, access, sort]);

  const pills: { key: string; label: string; clear: () => void }[] = [];
  if (debounced.trim()) pills.push({ key: "q", label: `“${debounced.trim()}”`, clear: () => setQ("") });
  if (type !== "all")
    pills.push({ key: "type", label: typeChips.find((c) => c.id === type)?.label ?? type, clear: () => setType("all") });
  if (expedition)
    pills.push({
      key: "exp",
      label: expeditionById(expedition)?.name ?? expedition,
      clear: () => setExpedition(""),
    });
  if (region)
    pills.push({
      key: "region",
      label: region === "none" ? "Not linked" : regionLabel[region as keyof typeof regionLabel] ?? region,
      clear: () => setRegion(""),
    });
  if (year) pills.push({ key: "year", label: year, clear: () => setYear("") });
  if (access) pills.push({ key: "access", label: access === "open" ? "Open access" : "Restricted", clear: () => setAccess("") });

  const clearAll = useCallback(() => {
    setQ("");
    setDebounced("");
    setType("all");
    setExpedition("");
    setRegion("");
    setYear("");
    setAccess("");
  }, []);

  const count = results.length;

  return (
    <>
      <PageHeader
        title="Every report, dataset and paper in one place"
        lede="Search published records from India's polar expeditions. Open items download straight away; restricted datasets take a short access request."
      >
        <form role="search" onSubmit={(e) => e.preventDefault()} className="relative max-w-3xl">
          <label htmlFor="archive-search" className="sr-only">
            Search the archive
          </label>
          <Search aria-hidden size={20} className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-mist" />
          <input
            id="archive-search"
            ref={searchRef}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search titles, authors, tags, summaries"
            autoComplete="off"
            className="h-16 w-full rounded-full border border-line-strong bg-panel/80 pl-14 pr-28 text-base text-ice backdrop-blur placeholder:text-mist transition-[border-color,background-color] duration-200 focus:border-glacier focus:bg-panel [&::-webkit-search-cancel-button]:hidden"
          />
          <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-2">
            {q ? (
              <button
                type="button"
                onClick={() => {
                  setQ("");
                  searchRef.current?.focus();
                }}
                aria-label="Clear search"
                className="grid h-11 w-11 place-items-center rounded-full text-frost transition-[color,transform] duration-200 hover:text-ice active:scale-[0.94]"
              >
                <X size={18} aria-hidden />
              </button>
            ) : (
              <kbd className="mono hidden h-7 min-w-7 items-center justify-center rounded-md border border-line-strong px-2 text-xs text-mist sm:inline-flex" aria-hidden>
                /
              </kbd>
            )}
          </div>
        </form>
      </PageHeader>

      <section className="wrap pb-28" aria-label="Archive results">
        {/* filter bar */}
        <Enter delay={0.2} className="sticky top-[68px] z-20 -mx-4 border-y border-line bg-night/85 px-4 py-4 backdrop-blur-xl sm:mx-0 sm:rounded-[var(--radius-lg)] sm:border sm:px-5">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Resource type">
              {typeChips.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={type === c.id}
                  onClick={() => setType(c.id)}
                  className={clsx(
                    "relative inline-flex min-h-11 items-center rounded-full border px-4 text-sm transition-[color,border-color,transform] duration-200 active:scale-[0.96]",
                    type === c.id ? "border-transparent text-ice" : "border-line text-frost hover:border-line-strong hover:text-ice",
                  )}
                >
                  {type === c.id && (
                    <motion.span
                      layoutId="type-chip-pill"
                      aria-hidden
                      className="absolute inset-0 rounded-full border border-glacier/60 bg-glacier/15"
                      transition={reduce ? { duration: 0 } : { type: "spring", duration: 0.45, bounce: 0.18 }}
                    />
                  )}
                  <span className="relative">{c.label}</span>
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
              <SelectField label="Region" value={region} onChange={setRegion}>
                <option value="">All regions</option>
                {Object.entries(regionLabel).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
                <option value="none">Not linked</option>
              </SelectField>
              <SelectField label="Year" value={year} onChange={setYear}>
                <option value="">Any year</option>
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </SelectField>
              <SelectField label="Access" value={access} onChange={setAccess}>
                <option value="">Open and restricted</option>
                <option value="open">Open</option>
                <option value="restricted">Restricted</option>
              </SelectField>
              <SelectField label="Sort by" value={sort} onChange={(v) => setSort(v as Sort)} icon>
                {(Object.keys(sortLabel) as Sort[]).map((s) => (
                  <option key={s} value={s}>
                    {sortLabel[s]}
                  </option>
                ))}
              </SelectField>
              <div className="col-span-2 flex items-center justify-end gap-1 rounded-full border border-line p-1 md:col-span-4 lg:col-span-1" role="group" aria-label="Layout">
                {(["grid", "list"] as const).map((v) => {
                  const Icon = v === "grid" ? LayoutGrid : List;
                  return (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={view === v}
                      aria-label={v === "grid" ? "Show as grid" : "Show as list"}
                      onClick={() => setView(v)}
                      className={clsx(
                        "grid h-9 min-w-11 flex-1 place-items-center rounded-full transition-[background-color,color,transform] duration-200 active:scale-[0.94] lg:flex-none",
                        view === v ? "bg-glacier/15 text-ice" : "text-mist hover:text-ice",
                      )}
                    >
                      <Icon size={17} aria-hidden />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </Enter>

        {/* count + pills */}
        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
          <p className="tabular text-sm text-frost" aria-live="polite">
            {ready ? `${count} ${count === 1 ? "resource" : "resources"}` : "Loading resources"}
          </p>
          <ul className="flex flex-wrap items-center gap-2">
            <AnimatePresence initial={false} mode="popLayout">
              {pills.map((p) => (
                <motion.li
                  key={p.key}
                  layout={!reduce}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2, ease }}
                >
                  <button
                    type="button"
                    onClick={p.clear}
                    aria-label={`Remove filter ${p.label}`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-glacier/40 bg-glacier/10 pl-4 pr-3 text-[13px] text-ice transition-[background-color,transform] duration-200 hover:bg-glacier/20 active:scale-[0.96]"
                  >
                    {p.label}
                    <X size={14} aria-hidden />
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          {pills.length > 0 && (
            <button
              type="button"
              onClick={clearAll}
              className="min-h-11 px-2 text-[13px] text-glacier underline decoration-glacier/40 underline-offset-4 transition-colors hover:text-ice"
            >
              Clear filters
            </button>
          )}
        </div>

        {/* results */}
        <div className="mt-4">
          {!ready ? (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
              {Array.from({ length: 6 }).map((_, i) => (
                <li key={i} className="h-[340px] animate-pulse rounded-[var(--radius-lg)] border border-line bg-panel/50" />
              ))}
            </ul>
          ) : count === 0 ? (
            <EmptyState onClear={clearAll} hasFilters={pills.length > 0} />
          ) : (
            <motion.ul
              layout={!reduce}
              className={clsx(view === "grid" ? "grid gap-5 sm:grid-cols-2 lg:grid-cols-3" : "flex flex-col gap-2.5")}
            >
              <AnimatePresence mode="popLayout" initial={false}>
                {results.map((r, i) => (
                  <motion.li
                    key={r.id}
                    layout={!reduce}
                    initial={{ opacity: 0, y: reduce ? 0 : intro ? 24 : 0, scale: reduce ? 1 : 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: reduce ? 1 : 0.97, transition: { duration: 0.16 } }}
                    transition={{
                      type: "spring",
                      duration: 0.55,
                      bounce: 0.12,
                      delay: intro && !reduce ? Math.min(i, 12) * 0.04 : 0,
                      opacity: { duration: 0.3, delay: intro && !reduce ? Math.min(i, 12) * 0.04 : 0 },
                    }}
                  >
                    {view === "grid" ? <GridCard r={r} /> : <ListRow r={r} />}
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>
          )}
        </div>
      </section>
    </>
  );
}

function SelectField({
  label,
  value,
  onChange,
  children,
  icon,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
  icon?: boolean;
}) {
  return (
    <label className="relative block">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={selectCls} aria-label={label}>
        {children}
      </select>
      {icon ? (
        <ArrowDownUp aria-hidden size={15} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-mist" />
      ) : (
        <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-mist">
          <path d="M2 4.5 6 8l4-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </label>
  );
}

function Stats({ r }: { r: Resource }) {
  return (
    <span className="tabular flex items-center gap-4 text-xs text-mist">
      <span className="inline-flex items-center gap-1.5" title="Views">
        <Eye size={13} aria-hidden />
        <span className="sr-only">Views</span>
        {formatNumber(r.views)}
      </span>
      <span className="inline-flex items-center gap-1.5" title="Downloads">
        <Download size={13} aria-hidden />
        <span className="sr-only">Downloads</span>
        {formatNumber(r.downloads)}
      </span>
    </span>
  );
}

function GridCard({ r }: { r: Resource }) {
  return (
    <Card href={`/archive/item/?id=${r.id}`} className="h-full">
      <div className="relative">
        <ClipReveal className="aspect-[16/10]">
          <Photo base={coverOf(r)} alt={`Cover image for ${r.title}`} className="h-full w-full" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 420px" />
        </ClipReveal>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night/70 via-transparent to-transparent opacity-0 transition-opacity duration-500 ease-[var(--ease-out)] group-hover:opacity-100"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -translate-x-full -skew-x-12 bg-gradient-to-r from-transparent via-white/10 to-transparent transition-transform duration-[900ms] ease-[var(--ease-out)] group-hover:translate-x-[520%]"
        />
        <div className="absolute left-3 top-3">
          <TypeBadge type={r.type} restricted={r.access === "restricted"} />
        </div>
        <span
          aria-hidden
          className="absolute bottom-3 right-3 grid h-9 w-9 translate-y-1 place-items-center rounded-full bg-ice text-night opacity-0 transition-[opacity,transform] duration-300 ease-[var(--ease-out)] group-hover:translate-y-0 group-hover:opacity-100"
        >
          <ArrowUpRight size={16} />
        </span>
      </div>
      <div className="flex flex-col gap-3 p-5">
        <h3 className="line-clamp-2 text-[17px] font-medium leading-snug tracking-[-0.01em] text-ice">{r.title}</h3>
        <p className="line-clamp-1 text-sm text-frost">
          {r.authors.join(", ")}, {formatDate(r.date)}
        </p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <Stats r={r} />
          <ul className="flex flex-wrap gap-1.5">
            {r.tags.slice(0, 2).map((t) => (
              <li key={t} className="rounded-full border border-line px-2.5 py-0.5 text-xs text-mist">
                {t}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}

function ListRow({ r }: { r: Resource }) {
  return (
    <Card href={`/archive/item/?id=${r.id}`}>
      <div className="flex flex-col gap-4 p-3 sm:flex-row sm:items-center sm:gap-5">
        <Photo base={coverOf(r)} alt={`Cover image for ${r.title}`} className="aspect-[16/10] w-full shrink-0 rounded-[var(--radius)] sm:w-40" sizes="160px" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <TypeBadge type={r.type} restricted={r.access === "restricted"} />
            <span className="text-xs text-mist">{formatDate(r.date)}</span>
          </div>
          <h3 className="mt-2 line-clamp-2 text-base font-medium leading-snug text-ice sm:line-clamp-1">{r.title}</h3>
          <p className="mt-1 line-clamp-1 text-sm text-frost">{r.authors.join(", ")}</p>
        </div>
        <ul className="hidden flex-wrap gap-1.5 lg:flex lg:w-52 lg:shrink-0">
          {r.tags.slice(0, 3).map((t) => (
            <li key={t} className="rounded-full border border-line px-2.5 py-0.5 text-xs text-mist">
              {t}
            </li>
          ))}
        </ul>
        <div className="sm:w-28 sm:shrink-0 sm:pr-3">
          <Stats r={r} />
        </div>
      </div>
    </Card>
  );
}

function EmptyState({ onClear, hasFilters }: { onClear: () => void; hasFilters: boolean }) {
  return (
    <div className="grid place-items-center rounded-[var(--radius-lg)] border border-dashed border-line-strong px-6 py-20 text-center">
      <svg aria-hidden width="64" height="64" viewBox="0 0 64 64" fill="none" className="text-glacier/70">
        <circle cx="28" cy="28" r="16" stroke="currentColor" strokeWidth="1.5" />
        <path d="m40 40 14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M21 28h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <h3 className="display mt-6 text-4xl">Nothing matches yet</h3>
      <p className="mt-3 max-w-[44ch] text-frost">
        No published resource fits these filters. Try a broader search, another region, or remove a filter.
      </p>
      {hasFilters && (
        <button
          type="button"
          onClick={onClear}
          className="mt-7 inline-flex min-h-11 items-center rounded-full bg-ice px-6 text-[15px] font-medium text-night transition-[transform,background-color] duration-200 hover:bg-white active:scale-[0.97]"
        >
          Clear all filters
        </button>
      )}
    </div>
  );
}

