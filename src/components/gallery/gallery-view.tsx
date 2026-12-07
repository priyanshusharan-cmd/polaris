"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import clsx from "clsx";
import { ArrowRight, ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import { formatDate, PageHeader } from "@/components/ui";
import { usePolaris } from "@/lib/store";
import { photo, srcSet } from "@/data/photos";
import type { Resource } from "@/lib/types";
import { coverOf, creditOf, ease, formatDuration } from "@/components/archive/shared";
import { useDialog } from "@/components/archive/use-dialog";

type Filter = "all" | "photo" | "film";
const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "photo", label: "Photographs" },
  { id: "film", label: "Films" },
];

const ratios = ["aspect-[4/5]", "aspect-[1/1]", "aspect-[3/4]", "aspect-[16/11]", "aspect-[4/5]", "aspect-[5/4]"];

const isFilm = (r: Resource) => r.type === "media" && r.kind === "video";

export function GalleryView() {
  const { resources, ready } = usePolaris();
  const reduce = useReducedMotion();
  const [filter, setFilter] = useState<Filter>("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [startId, setStartId] = useState<string | null>(null);

  const items = useMemo(() => {
    const pub = resources.filter((r) => r.status === "published" && r.cover);
    const media = pub.filter((r) => r.type === "media");
    const other = pub.filter((r) => r.type !== "media");
    // one tile per photograph: skip items whose cover is already shown
    const seen = new Set<string>();
    return [...media, ...other].filter((r) => {
      if (seen.has(r.cover!)) return false;
      seen.add(r.cover!);
      return true;
    });
  }, [resources]);

  const shown = useMemo(
    () => items.filter((r) => (filter === "all" ? true : filter === "film" ? isFilm(r) : !isFilm(r))),
    [items, filter],
  );
  const openIndex = shown.findIndex((r) => r.id === openId);

  const open = (id: string) => {
    setStartId(id);
    setOpenId(id);
  };
  const step = useCallback(
    (d: number) => {
      if (!shown.length) return;
      const i = shown.findIndex((r) => r.id === openId);
      setOpenId(shown[(i + d + shown.length) % shown.length].id);
    },
    [shown, openId],
  );

  return (
    <>
      <PageHeader
        eyebrow="Media gallery"
        title={
          <>
            The poles, as the team <em>saw</em> them
          </>
        }
        lede="Photographs and films from Antarctica, the Arctic and the Himalaya. Open one to see it large, with credit and a link to its archive record."
      >
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter the gallery">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={clsx(
                "relative inline-flex min-h-11 items-center rounded-full border px-5 text-sm transition-[color,border-color,transform] duration-200 active:scale-[0.96]",
                filter === f.id ? "border-transparent text-ice" : "border-line text-frost hover:border-line-strong hover:text-ice",
              )}
            >
              {filter === f.id && (
                <motion.span
                  layoutId="gallery-filter-pill"
                  aria-hidden
                  className="absolute inset-0 rounded-full border border-glacier/60 bg-glacier/15"
                  transition={reduce ? { duration: 0 } : { type: "spring", duration: 0.45, bounce: 0.18 }}
                />
              )}
              <span className="relative">{f.label}</span>
            </button>
          ))}
        </div>
      </PageHeader>

      <section className="wrap pb-28" aria-label="Gallery">
        {!ready ? (
          <div className="columns-1 gap-4 sm:columns-2 lg:columns-3" aria-hidden>
            {ratios.map((r, i) => (
              <div key={i} className={clsx("mb-4 w-full animate-pulse rounded-[var(--radius-lg)] bg-panel/50", r)} />
            ))}
          </div>
        ) : shown.length === 0 ? (
          <p className="rounded-[var(--radius-lg)] border border-dashed border-line-strong px-6 py-20 text-center text-frost">
            No published films yet. Switch to All to see every photograph.
          </p>
        ) : (
          <motion.ul key={filter} className="columns-1 gap-4 sm:columns-2 lg:columns-3" initial="hide" animate="show" variants={{ show: { transition: { staggerChildren: reduce ? 0 : 0.04 } } }}>
            {shown.map((r, i) => (
              <motion.li
                key={r.id}
                className="mb-4 break-inside-avoid"
                variants={{
                  hide: { opacity: 0, y: reduce ? 0 : 24 },
                  show: { opacity: 1, y: 0, transition: { type: "spring", duration: 0.6, bounce: 0.1 } },
                }}
              >
                <Tile r={r} ratio={ratios[i % ratios.length]} onOpen={() => open(r.id)} hidden={openId === r.id} reduce={!!reduce} />
              </motion.li>
            ))}
          </motion.ul>
        )}
      </section>

      <AnimatePresence>
        {openIndex >= 0 && (
          <Lightbox
            key="lightbox"
            r={shown[openIndex]}
            index={openIndex}
            total={shown.length}
            sharedId={startId === shown[openIndex].id ? startId : null}
            onClose={() => setOpenId(null)}
            onStep={step}
            reduce={!!reduce}
          />
        )}
      </AnimatePresence>
    </>
  );
}

function Tile({ r, ratio, onOpen, hidden, reduce }: { r: Resource; ratio: string; onOpen: () => void; hidden: boolean; reduce: boolean }) {
  const film = isFilm(r);
  const base = coverOf(r);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Open ${r.title}${film ? ", film" : ""}`}
      className="group relative block w-full overflow-hidden rounded-[var(--radius-lg)] border border-line bg-deep text-left transition-[border-color,transform] duration-300 ease-[var(--ease-out)] hover:border-line-strong active:scale-[0.985]"
    >
      <motion.div layoutId={reduce ? undefined : `gal-${r.id}`} className={clsx("relative w-full overflow-hidden", ratio)} style={{ opacity: hidden ? 0 : 1 }} transition={{ type: "spring", duration: 0.55, bounce: 0.12 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo(base, 960)}
          srcSet={srcSet(base)}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 420px"
          alt={r.title}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.03]"
        />
      </motion.div>
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night/90 via-night/20 to-transparent opacity-0 transition-opacity duration-300 ease-[var(--ease-out)] group-hover:opacity-100 group-focus-visible:opacity-100" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-2 p-4 opacity-0 transition-[opacity,transform] duration-300 ease-[var(--ease-out)] group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
        <p className="line-clamp-2 text-[15px] font-medium leading-snug text-ice">{r.title}</p>
      </div>
      {film && (
        <>
          <span aria-hidden className="absolute left-1/2 top-1/2 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-night/55 text-ice backdrop-blur transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-110">
            <Play size={20} fill="currentColor" className="translate-x-0.5" />
          </span>
          {r.type === "media" && r.durationSec ? (
            <span className="mono absolute right-3 top-3 rounded-full bg-night/70 px-2.5 py-1 text-[11px] text-ice backdrop-blur">{formatDuration(r.durationSec)}</span>
          ) : null}
        </>
      )}
    </button>
  );
}

function Lightbox({
  r,
  index,
  total,
  sharedId,
  onClose,
  onStep,
  reduce,
}: {
  r: Resource;
  index: number;
  total: number;
  sharedId: string | null;
  onClose: () => void;
  onStep: (d: number) => void;
  reduce: boolean;
}) {
  const ref = useDialog<HTMLDivElement>(true, onClose);
  const [noteFor, setNoteFor] = useState<string | null>(null);
  const film = isFilm(r);
  const base = coverOf(r);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") onStep(1);
      if (e.key === "ArrowLeft") onStep(-1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onStep]);

  return (
    <motion.div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={`${r.title}, image ${index + 1} of ${total}`}
      tabIndex={-1}
      data-lenis-prevent
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-[90] flex flex-col bg-night/95 backdrop-blur-xl outline-none lg:flex-row"
    >
      <div className="relative flex min-h-0 flex-1 items-center justify-center p-4 pt-16 lg:p-10">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={r.id}
            layoutId={reduce || !sharedId ? undefined : `gal-${sharedId}`}
            initial={sharedId ? false : { opacity: 0, scale: reduce ? 1 : 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            transition={{ type: "spring", duration: 0.55, bounce: 0.12 }}
            className="relative max-h-full max-w-full overflow-hidden rounded-[var(--radius)]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo(base, 1280)} alt={r.title} className="block max-h-[calc(100dvh-14rem)] max-w-full object-contain lg:max-h-[calc(100dvh-8rem)]" />
            {film && (
              <button
                type="button"
                onClick={() => setNoteFor((n) => (n === r.id ? null : r.id))}
                aria-label="Play the film"
                aria-expanded={noteFor === r.id}
                className="absolute left-1/2 top-1/2 grid h-20 w-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-night/60 text-ice backdrop-blur transition-[transform,background-color] duration-200 hover:scale-105 hover:bg-night/80 active:scale-95"
              >
                <Play size={28} fill="currentColor" className="translate-x-0.5" />
              </button>
            )}
            <AnimatePresence>
              {film && noteFor === r.id && (
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2, ease }}
                  role="status"
                  className="absolute inset-x-4 bottom-4 rounded-full bg-night/85 px-4 py-2.5 text-center text-sm text-ice backdrop-blur"
                >
                  Preview unavailable in the prototype
                </motion.p>
              )}
            </AnimatePresence>
          </motion.div>
        </AnimatePresence>

        <button type="button" onClick={() => onStep(-1)} aria-label="Show the previous item" className="absolute left-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full border border-line-strong bg-night/70 text-ice backdrop-blur transition-[transform,background-color] hover:bg-panel-2 active:scale-95 lg:left-5">
          <ChevronLeft size={22} aria-hidden />
        </button>
        <button type="button" onClick={() => onStep(1)} aria-label="Show the next item" className="absolute right-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full border border-line-strong bg-night/70 text-ice backdrop-blur transition-[transform,background-color] hover:bg-panel-2 active:scale-95 lg:right-5">
          <ChevronRight size={22} aria-hidden />
        </button>
      </div>

      <motion.aside
        initial={{ opacity: 0, y: reduce ? 0 : 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1, ease }}
        className="shrink-0 border-t border-line bg-deep/80 p-5 lg:w-[360px] lg:border-l lg:border-t-0 lg:p-8 lg:pt-20"
      >
        <p className="mono text-xs text-mist">
          {index + 1} / {total}
        </p>
        <h2 className="display mt-3 text-3xl lg:text-4xl">{r.title}</h2>
        <dl className="mt-4 grid gap-1 text-sm">
          <div className="flex gap-2">
            <dt className="text-mist">Date</dt>
            <dd className="text-frost">{formatDate(r.date)}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="text-mist">Credit</dt>
            <dd className="text-frost">{creditOf(r)}</dd>
          </div>
        </dl>
        <Link
          href={`/archive/item/?id=${r.id}`}
          className="group mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-ice px-5 text-[15px] font-medium text-night transition-[transform,background-color] duration-200 hover:bg-white active:scale-[0.97] lg:w-auto"
        >
          Open the archive record
          <ArrowRight size={16} aria-hidden className="transition-transform duration-200 group-hover:translate-x-0.5" />
        </Link>
      </motion.aside>

      <button type="button" onClick={onClose} aria-label="Close the viewer" className="absolute right-3 top-3 z-10 grid h-11 w-11 place-items-center rounded-full border border-line-strong bg-night/70 text-ice backdrop-blur transition-[transform,background-color] hover:bg-panel-2 active:scale-95 lg:right-5 lg:top-5">
        <X size={18} aria-hidden />
      </button>
    </motion.div>
  );
}
