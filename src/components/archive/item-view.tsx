"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Copy, Download, Eye, Lock, LockOpen, Megaphone } from "lucide-react";
import { Button, Enter, formatDate, formatNumber, Photo, TypeBadge } from "@/components/ui";
import { usePolaris } from "@/lib/store";
import { expeditionById } from "@/data/expeditions";
import type { Resource } from "@/lib/types";
import { Card } from "@/components/ui";
import { coverOf, ease, formatDuration, regionLabel } from "./shared";
import { RequestDialog } from "./request-dialog";
import { useToast } from "./toast";

function metaRows(r: Resource): [string, string][] {
  switch (r.type) {
    case "dataset":
      return [
        ["Variables", r.variables.join(", ")],
        ["Spatial coverage", r.coverage],
        ["Temporal coverage", r.temporal],
        ["Format", r.format],
        ["Size", `${r.sizeMb} MB`],
      ];
    case "report":
      return [
        ["Pages", String(r.pages)],
        ["Format", r.format],
        ["Size", `${r.sizeMb} MB`],
      ];
    case "publication":
      return [
        ["Journal", r.journal],
        ["Volume", r.volume ?? "Not assigned"],
      ];
    case "media":
      return [
        ["Kind", r.kind === "video" ? "Video" : "Photograph"],
        ...(r.kind === "video" && r.durationSec ? ([["Duration", formatDuration(r.durationSec)]] as [string, string][]) : []),
        ["Credit", r.credit],
      ];
  }
}

function downloadLabel(r: Resource) {
  if (r.type === "dataset" || r.type === "report") return `Download ${r.format}`;
  if (r.type === "publication") return "Download PDF";
  return r.kind === "video" ? "Download film" : "Download photograph";
}

export function ItemView() {
  const id = useSearchParams().get("id");
  const { resources, ready } = usePolaris();
  const resource = useMemo(() => resources.find((r) => r.id === id), [resources, id]);

  if (!ready) return <div className="min-h-screen pt-44"><div className="wrap"><div className="h-[420px] animate-pulse rounded-[var(--radius-lg)] bg-panel/50" /></div></div>;
  if (!resource || resource.status !== "published") return <NotFound unpublished={!!resource} />;
  return <Detail r={resource} all={resources} />;
}

function NotFound({ unpublished }: { unpublished: boolean }) {
  return (
    <section className="wrap grid min-h-[70vh] place-items-center pt-36 pb-24 text-center">
      <Enter>
        <p className="eyebrow">Archive record</p>
        <h1 className="display mt-5 text-[clamp(40px,6vw,80px)]">{unpublished ? "Not published yet" : "We could not find that record"}</h1>
        <p className="mx-auto mt-5 max-w-[48ch] text-frost">
          {unpublished
            ? "This resource is still moving through review. It appears here once an administrator publishes it."
            : "The link may be old, or the resource may have been withdrawn. Browse the archive to find what you need."}
        </p>
        <div className="mt-8 flex justify-center">
          <Button href="/archive/">
            <ArrowLeft size={16} aria-hidden /> Back to the archive
          </Button>
        </div>
      </Enter>
    </section>
  );
}

function Detail({ r, all }: { r: Resource; all: Resource[] }) {
  const reduce = useReducedMotion();
  const { push, region } = useToast();
  const [requesting, setRequesting] = useState(false);
  const exp = r.expeditionId ? expeditionById(r.expeditionId) : undefined;
  const restricted = r.access === "restricted";

  const related = useMemo(() => {
    return all
      .filter((x) => x.id !== r.id && x.status === "published")
      .map((x) => ({
        x,
        score: (x.expeditionId && x.expeditionId === r.expeditionId ? 3 : 0) + x.tags.filter((t) => r.tags.includes(t)).length,
      }))
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score || b.x.views - a.x.views)
      .slice(0, 3)
      .map((s) => s.x);
  }, [all, r]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      push("Link copied to the clipboard");
    } catch {
      push("Copy failed. Select the address bar instead");
    }
  };

  const rows = metaRows(r);

  return (
    <article className="pt-28 pb-28 md:pt-36">
      {region}
      <div className="wrap">
        <Enter>
          <Link href="/archive/" className="group inline-flex min-h-11 items-center gap-2 text-sm text-frost transition-colors hover:text-ice">
            <ArrowLeft size={16} aria-hidden className="transition-transform duration-200 group-hover:-translate-x-0.5" />
            All resources
          </Link>
        </Enter>

        <motion.div
          initial={{ opacity: 0, clipPath: "inset(0 0 12% 0 round 22px)" }}
          animate={{ opacity: 1, clipPath: "inset(0 0 0% 0 round 22px)" }}
          transition={{ duration: reduce ? 0.2 : 0.9, ease }}
          className="group relative mt-3 overflow-hidden rounded-[var(--radius-lg)] border border-line"
        >
          <Photo base={coverOf(r)} alt={`Cover image for ${r.title}`} className="aspect-[16/10] w-full md:aspect-[21/9]" sizes="(max-width: 1320px) 100vw, 1320px" eager />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-night/60 via-transparent to-transparent" />
          <div className="absolute left-4 top-4 md:left-6 md:top-6">
            <TypeBadge type={r.type} restricted={restricted} />
          </div>
        </motion.div>

        <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div>
            <Enter delay={0.1}>
              <h1 className="display text-[clamp(38px,5.4vw,76px)]">{r.title}</h1>
            </Enter>
            <Enter delay={0.18}>
              <p className="mt-6 text-lg text-ice">{r.authors.join(", ")}</p>
              <ul className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-frost">
                <li>{formatDate(r.date)}</li>
                {exp && (
                  <li>
                    <Link href="/expeditions/" className="underline decoration-line-strong underline-offset-4 transition-colors hover:text-ice hover:decoration-glacier">
                      {exp.name} · {regionLabel[exp.region]}
                    </Link>
                  </li>
                )}
                <li className={`inline-flex items-center gap-1.5 ${restricted ? "text-sun" : "text-aurora"}`}>
                  {restricted ? <Lock size={14} aria-hidden /> : <LockOpen size={14} aria-hidden />}
                  {restricted ? "Restricted access" : "Open access"}
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <Eye size={14} aria-hidden /> {formatNumber(r.views)} views · {formatNumber(r.downloads)} downloads
                </li>
              </ul>
            </Enter>
            <Enter delay={0.26}>
              <p className="mt-8 max-w-[62ch] text-[17px] leading-relaxed text-frost">{r.summary}</p>
              <ul className="mt-6 flex flex-wrap gap-2">
                {r.tags.map((t) => (
                  <li key={t}>
                    <Link
                      href={`/archive/?q=${encodeURIComponent(t)}`}
                      className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-[13px] text-frost transition-[border-color,color] hover:border-line-strong hover:text-ice"
                    >
                      {t}
                    </Link>
                  </li>
                ))}
              </ul>
            </Enter>
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start" aria-label="Details and actions">
            <Enter delay={0.3}>
              <div className="rounded-[var(--radius-lg)] border border-line bg-panel/70 p-6 backdrop-blur-sm">
                <h2 className="eyebrow">Details</h2>
                <dl className="mt-4">
                  {rows.map(([k, v], i) => (
                    <motion.div
                      key={k}
                      initial={{ opacity: 0, y: reduce ? 0 : 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ type: "spring", duration: 0.5, bounce: 0.1, delay: reduce ? 0 : 0.45 + i * 0.06 }}
                      className="flex flex-col gap-1 border-t border-line py-3 sm:flex-row sm:justify-between sm:gap-6"
                    >
                      <dt className="text-sm text-mist">{k}</dt>
                      <dd className="text-sm text-ice sm:max-w-[60%] sm:text-right">{v}</dd>
                    </motion.div>
                  ))}
                </dl>
                <div className="mt-5 flex flex-col gap-3">
                  {restricted ? (
                    <Button onClick={() => setRequesting(true)} className="w-full">
                      <Lock size={16} aria-hidden /> Request access
                    </Button>
                  ) : (
                    <Button onClick={() => push(`Download started: ${r.title}`)} className="w-full">
                      <Download size={16} aria-hidden /> {downloadLabel(r)}
                    </Button>
                  )}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Button variant="ghost" onClick={copy}>
                      <Copy size={15} aria-hidden /> Copy link
                    </Button>
                    <Button variant="ghost" href={`/studio/?resource=${r.id}`}>
                      <Megaphone size={15} aria-hidden /> Create outreach post
                    </Button>
                  </div>
                </div>
              </div>
            </Enter>
          </aside>
        </div>

        {related.length > 0 && (
          <section className="mt-24" aria-labelledby="related-h">
            <h2 id="related-h" className="display text-4xl md:text-5xl">
              Related resources
            </h2>
            <ul className="mt-8 grid gap-5 md:grid-cols-3">
              {related.map((x, i) => (
                <motion.li
                  key={x.id}
                  initial={{ opacity: 0, y: reduce ? 0 : 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ type: "spring", duration: 0.6, bounce: 0.1, delay: reduce ? 0 : 0.7 + i * 0.05 }}
                >
                  <Card href={`/archive/item/?id=${x.id}`} className="h-full">
                    <div className="relative">
                      <Photo base={coverOf(x)} alt={`Cover image for ${x.title}`} className="aspect-[16/10]" sizes="(max-width: 768px) 100vw, 420px" />
                      <div className="absolute left-3 top-3">
                        <TypeBadge type={x.type} restricted={x.access === "restricted"} />
                      </div>
                    </div>
                    <div className="p-5">
                      <h3 className="line-clamp-2 text-[17px] font-medium leading-snug text-ice">{x.title}</h3>
                      <p className="mt-2 text-sm text-frost">{formatDate(x.date)}</p>
                    </div>
                  </Card>
                </motion.li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <AnimatePresence>
        {requesting && <RequestDialog title={r.title} onClose={() => setRequesting(false)} />}
      </AnimatePresence>
    </article>
  );
}
