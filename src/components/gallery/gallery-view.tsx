"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Dialog } from "@/components/dialog";
import { Choices, formatDate, Kind, Loading, PageHeader, Photo } from "@/components/ui";
import { MoveLink } from "@/components/transition";
import { photo, ratioOf, srcSet } from "@/data/photos";
import { formatHeight } from "@/lib/strata";
import { usePolaris } from "@/lib/store";
import type { Resource } from "@/lib/types";
import { coverOf, creditOf } from "@/components/archive/shared";

type Filter = "all" | "photo" | "film";
const ratios = ["4 / 5", "1 / 1", "3 / 4", "16 / 11", "4 / 5", "5 / 4", "3 / 4"];
/** Width of the picture in the viewer */
const STAGE = "(max-width: 1023px) calc(100vw - 32px), calc(100vw - 460px)";
const isFilm = (r: Resource) => r.type === "media" && r.kind === "video";

/** Grow the tile into the viewer and shrink it back, where the browser can. */
function morph(from: () => HTMLElement | null | undefined, to: () => HTMLElement | null | undefined, change: () => void) {
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return change();
  const a = from();
  if (a) a.style.viewTransitionName = "photo";
  const t = document.startViewTransition(() => {
    if (a) a.style.viewTransitionName = "";
    flushSync(change);
    const b = to();
    if (b) b.style.viewTransitionName = "photo";
  });
  const done = () => {
    const b = to();
    if (b) b.style.viewTransitionName = "";
  };
  t.finished.then(done, done);
}

export function GalleryView() {
  const { resources, ready } = usePolaris();
  const [filter, setFilter] = useState<Filter>("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const tiles = useRef(new Map<string, HTMLElement>());
  const stage = useRef<HTMLDivElement>(null);

  const items = useMemo(() => {
    const seen = new Set<string>();
    const pub = resources.filter((r) => r.status === "published" && r.cover);
    // one tile for each photograph, the media records first
    return [...pub.filter((r) => r.type === "media"), ...pub.filter((r) => r.type !== "media")].filter((r) => !seen.has(r.cover!) && seen.add(r.cover!));
  }, [resources]);
  const shown = useMemo(() => items.filter((r) => filter === "all" || (filter === "film") === isFilm(r)), [items, filter]);
  const index = shown.findIndex((r) => r.id === openId);
  const r = shown[index];

  const open = async (id: string) => {
    // have the large copy ready, so the tile grows into a picture and not into an empty frame
    const img = new Image();
    img.sizes = STAGE;
    img.srcset = srcSet(coverOf(shown.find((x) => x.id === id)!));
    await Promise.race([img.decode().catch(() => {}), new Promise((ok) => setTimeout(ok, 400))]);
    morph(() => tiles.current.get(id), () => stage.current, () => setOpenId(id));
  };
  const close = useCallback(() => morph(() => stage.current, () => tiles.current.get(openId ?? ""), () => setOpenId(null)), [openId]);
  const step = useCallback((d: number) => setOpenId((id) => shown[(shown.findIndex((x) => x.id === id) + d + shown.length) % shown.length]?.id ?? null), [shown]);

  useEffect(() => {
    if (!openId) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [openId, step]);

  return (
    <>
      <PageHeader scene="night" title="What it looks like" lede="Photographs and films from the ice, the ships and the air above them.">
        <Choices
          label="Show"
          value={filter}
          onChange={setFilter}
          options={[
            { id: "all", label: "All", count: items.length },
            { id: "photo", label: "Photographs", count: items.filter((x) => !isFilm(x)).length },
            { id: "film", label: "Films", count: items.filter(isFilm).length },
          ]}
        />
      </PageHeader>
      {!ready ? (
        <Loading />
      ) : (
        <section className="wrap pt-12" aria-label="Pictures">
          <div className="tiles" key={filter}>
            {shown.map((x, i) => (
              <button key={x.id} type="button" onClick={() => void open(x.id)} className="tile group" aria-label={`Open ${x.title}`}>
                <div ref={(el) => void (el ? tiles.current.set(x.id, el) : tiles.current.delete(x.id))}>
                  <Photo base={coverOf(x)} ratio={ratioOf(ratios[i % ratios.length])} sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw" eager={i < 3} />
                </div>
                <span className="tile-name">{x.title}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {r && (
        <Dialog label={r.title} onClose={close} className="viewer on-dark">
          <div className="flex h-full flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_380px]">
            <div className="grid min-h-0 flex-1 place-items-center p-4 pt-20 lg:p-10">
              <div ref={stage} className="max-h-full max-w-full overflow-hidden rounded-[var(--radius-sm)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo(coverOf(r), 1280)} srcSet={srcSet(coverOf(r))} sizes={STAGE} alt={r.title} className="max-h-[56dvh] max-w-full object-contain lg:max-h-[calc(100dvh-80px)]" />
              </div>
            </div>
            <div className="flex flex-col p-6 lg:justify-end lg:p-10 lg:pl-0" aria-live="polite">
              <h2 className="display text-[clamp(28px,2.7vw,42px)] !leading-none">{r.title}</h2>
              <p className="mt-4 text-ink-2"><Kind r={r} />, <span className="tabular">{formatHeight(r.heightM)}</span></p>
              <p className="text-ink-2">{formatDate(r.date)}</p>
              <p className="text-ink-2">{creditOf(r)}</p>
              <div className="mt-6 flex items-center gap-2">
                <button type="button" onClick={() => step(-1)} aria-label="Previous picture" className="btn btn-ghost !px-3.5"><ArrowLeft size={20} aria-hidden /></button>
                <button type="button" onClick={() => step(1)} aria-label="Next picture" className="btn btn-ghost !px-3.5"><ArrowRight size={20} aria-hidden /></button>
                <MoveLink href={`/archive/item/?id=${encodeURIComponent(r.id)}`} className="btn btn-primary ml-1">Open record</MoveLink>
              </div>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}
