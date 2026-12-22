"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Button, formatDate, Kind, kindOf, Loading, PageHeader, Photo } from "@/components/ui";
import { Strip } from "@/components/strip";
import { MoveLink } from "@/components/transition";
import { expeditionById } from "@/data/expeditions";
import { photo } from "@/data/photos";
import { api, ApiError, LIVE } from "@/lib/api";
import { BASE } from "@/lib/base";
import { formatHeight, layerOf } from "@/lib/strata";
import { usePolaris } from "@/lib/store";
import type { Resource } from "@/lib/types";
import { activityNames, coverOf, formatDuration, formatSpan } from "./shared";
import { RequestDialog } from "./request-dialog";

const size = (mb: number) => (mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${mb} MB`);

function facts(r: Resource): [string, string][] {
  switch (r.type) {
    case "dataset":
      return [["Measures", r.variables.join(", ")], ["Where", r.coverage], ["When", r.temporal], ["File", `${r.format}, ${size(r.sizeMb)}`]];
    case "report":
      return [["Length", `${r.pages} pages`], ["File", `${r.format}, ${size(r.sizeMb)}`]];
    case "publication":
      return [["Journal", [r.journal, r.volume].filter(Boolean).join(" ")]];
    case "media":
      return [...(r.kind === "video" && r.durationSec ? ([["Length", formatDuration(r.durationSec)]] as [string, string][]) : []), ["Credit", r.credit]];
    case "activity":
      return [["Kind", activityNames[r.kind]], ["When", formatSpan(r.date, r.endDate)], ["Where", r.place], ...(r.audience ? ([["Came", `${r.audience.toLocaleString("en-IN")} people`]] as [string, string][]) : [])];
  }
}

export function ItemView() {
  const id = useSearchParams().get("id");
  const { resources, ready, problem } = usePolaris();
  const r = useMemo(() => resources.find((x) => x.id === id), [resources, id]);
  useEffect(() => {
    if (r) document.title = `${r.title} · Polaris`;
  }, [r]);

  if (!ready) return <><PageHeader compact title="Record" /><Loading className="h-[60svh]" /></>;
  if (!r || r.status !== "published")
    return (
      <PageHeader
        title={problem ? "Out of reach" : r ? "Not published yet" : "No such record"}
        lede={problem ?? (r ? "This record is still in review. It appears here when an admin publishes it." : "The link may be old, or the record may have been withdrawn.")}
      >
        <Button href="/archive/">Search the archive</Button>
      </PageHeader>
    );
  return <Record key={r.id} r={r} all={resources} />;
}

const refKey = (id: string) => `polaris:request:${id}`;

function Record({ r, all }: { r: Resource; all: Resource[] }) {
  const { requests } = usePolaris();
  const [asking, setAsking] = useState(false);
  const [say, setSay] = useState("");
  const [decision, setDecision] = useState<"none" | "pending" | "approved" | "denied">("none");
  const [ref, setRef] = useState<string | null>(null);
  const exp = r.expeditionId ? expeditionById(r.expeditionId) : undefined;
  const shut = r.access === "restricted" && decision !== "approved";

  useEffect(() => {
    if (r.access !== "restricted") return;
    if (!LIVE) return setDecision(requests.find((q) => q.resourceId === r.id)?.decision ?? "none");
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(refKey(r.id));
    } catch { /* storage unavailable */ }
    const key = ref ?? saved;
    if (!key) return;
    setRef(key);
    api<{ decision: "pending" | "approved" | "denied" }>("GET", "/requests/status", undefined, { "x-request-ref": key }).then((x) => setDecision(x.decision), () => {});
  }, [r, ref, requests]);

  const related = useMemo(
    () =>
      all
        .filter((x) => x.id !== r.id && x.status === "published")
        .map((x) => ({ x, n: (x.expeditionId && x.expeditionId === r.expeditionId ? 3 : 0) + (x.stratum === r.stratum ? 1 : 0) + 2 * x.tags.filter((t) => r.tags.includes(t)).length }))
        .filter((s) => s.n > 1)
        .sort((a, b) => b.n - a.n || b.x.views - a.x.views)
        .slice(0, 3)
        .map((s) => s.x),
    [all, r],
  );

  const download = async () => {
    if (r.type === "media" && r.src) return Object.assign(document.createElement("a"), { href: BASE + r.src, download: "polaris-film.mp4" }).click();
    if (!LIVE) return setSay("This demo keeps no files. In the full version, the file downloads here.");
    setSay("");
    const res = await fetch(`${BASE}/api/resources/${encodeURIComponent(r.id)}/file`, { headers: ref ? { "x-request-ref": ref } : {} }).catch(() => null);
    if (!res?.ok) return setSay((await res?.json().catch(() => null))?.error ?? new ApiError("The download did not start. Try again.", 0).message);
    const name = decodeURIComponent(/filename\*=UTF-8''([^;]+)/.exec(res.headers.get("content-disposition") ?? "")?.[1] ?? "polaris-file");
    const url = URL.createObjectURL(await res.blob());
    Object.assign(document.createElement("a"), { href: url, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  const copy = () => navigator.clipboard.writeText(location.href).then(() => setSay("Link copied."), () => setSay("The link could not be copied. Copy it from the address bar."));

  return (
    <article>
      <header data-scene="dawn" data-paint="dawn" className="on-light">
        <div className="wrap flex min-h-[clamp(380px,56svh,540px)] flex-col justify-end pb-[clamp(56px,9svh,90px)] pt-[118px]">
          <MoveLink href="/archive/" className="group rise inline-flex min-h-11 items-center gap-2 self-start font-medium text-ink-2 hover:text-ink">
            <ArrowLeft size={18} aria-hidden className="transition-transform duration-300 group-hover:-translate-x-1" /> Archive
          </MoveLink>
          <h1 className="display rise mt-2 max-w-[76%] text-[clamp(34px,4.7vw,76px)] !leading-[0.98] [overflow-wrap:anywhere] lg:max-w-[70%]">{r.title}</h1>
          <p className="rise mt-5 max-w-[74%] text-[19px] text-ink-2" style={{ animationDelay: "0.12s" }}>{r.authors.join(", ")}</p>
        </div>
      </header>
      <div data-edge="surface" />

      <div className="wrap grid gap-12 pt-12 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-20">
        <div className="min-w-0">
          <div style={{ viewTransitionName: "record" }} className="overflow-hidden rounded-[var(--radius-sm)]">
            {r.type === "media" && r.src ? (
              <video className="aspect-[16/9] w-full bg-[#071838] object-cover" src={BASE + r.src} poster={photo(coverOf(r), 1280)} controls playsInline preload="metadata" />
            ) : (
              <Photo base={coverOf(r)} alt="" className="aspect-[16/9]" sizes="(max-width: 1023px) 100vw, 900px" eager />
            )}
          </div>
          <p className="mt-9 max-w-[58ch] text-[clamp(20px,1.7vw,25px)] leading-[1.42]">{r.summary}</p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            {r.type === "activity" ? null : shut ? (
              decision === "pending" ? <p className="font-medium text-amber">Your request is waiting for an admin.</p>
              : decision === "denied" ? <p className="font-medium text-red">Your request for this file was turned down.</p>
              : <Button onClick={() => setAsking(true)}>Request access</Button>
            ) : (
              <Button onClick={download}>Download the {r.type === "media" ? kindOf(r).toLowerCase() : r.type === "publication" ? "paper" : r.type}</Button>
            )}
            <Button variant="ghost" onClick={copy}>Copy link</Button>
            <Button variant="ghost" href={`/studio/?resource=${encodeURIComponent(r.id)}`}>Write a post</Button>
          </div>
          <p role="status" className="mt-3 min-h-7 text-ink-2">{say}</p>

          <dl className="mt-8 border-t-[1.5px] border-line">
            {([
              ["Type", <Kind key="k" r={r} />],
              ...(r.type === "activity" ? [] : [["Collected", `${formatHeight(r.heightM)}, ${layerOf(r.stratum).where}`]]),
              ...(r.type === "activity" ? [] : [["Published", formatDate(r.date)]]),
              ...(exp ? [["Expedition", <MoveLink key="e" href={`/expeditions/#${exp.id}`} className="underline decoration-line-strong hover:decoration-orange">{exp.name}</MoveLink>]] : []),
              ...facts(r),
              ["Access", r.access === "open" ? "Open to everyone" : "On request"],
            ] as [string, React.ReactNode][]).map(([k, v]) => (
              <div key={k} className="grid gap-x-8 border-b-[1.5px] border-line py-3.5 sm:grid-cols-[150px_minmax(0,1fr)]">
                <dt className="text-ink-3">{k}</dt>
                <dd className="font-medium [overflow-wrap:anywhere]">{v}</dd>
              </div>
            ))}
          </dl>
          <ul className="mt-7 flex flex-wrap gap-1.5" aria-label="Tags">
            {r.tags.map((t) => <li key={t}><MoveLink href={`/archive/?q=${encodeURIComponent(t)}`} className="choice">{t}</MoveLink></li>)}
          </ul>
        </div>
        <aside className="max-lg:hidden"><div className="sticky top-[96px]"><Strip stratum={r.stratum} heightM={r.heightM} className="h-[min(70svh,600px)]" /></div></aside>
      </div>

      {related.length > 0 && (
        <section className="wrap pt-24" aria-labelledby="near">
          <h2 id="near" className="display text-[clamp(34px,4vw,62px)]">Near this one</h2>
          <ul className="mt-6 border-t-[1.5px] border-line">
            {related.map((x) => (
              <li key={x.id} className="record group">
                <Photo base={coverOf(x)} className="aspect-[4/3]" sizes="180px" shared />
                <div className="min-w-0">
                  <h3 className="label text-[clamp(20px,1.8vw,27px)] leading-[1.14]">
                    <MoveLink href={`/archive/item/?id=${encodeURIComponent(x.id)}`} shared=".record" className="after:absolute after:inset-0"><span className="hang-title">{x.title}</span></MoveLink>
                  </h3>
                  <p className="mt-1.5 text-ink-3"><Kind r={x} /></p>
                </div>
                <p className="display tabular hidden text-right text-[clamp(26px,2.6vw,40px)] md:block">{formatHeight(x.heightM)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {asking && (
        <RequestDialog
          r={r}
          onClose={() => setAsking(false)}
          onSent={(key) => {
            setDecision("pending");
            if (!LIVE) return;
            setRef(key);
            try {
              localStorage.setItem(refKey(r.id), key);
            } catch { /* they were told to keep the reference */ }
          }}
        />
      )}
    </article>
  );
}
