"use client";

import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { activityNames } from "@/components/archive/shared";
import { Strip } from "@/components/strip";
import { MoveLink } from "@/components/transition";
import { Button, Choices, formatDate, StatusChip } from "@/components/ui";
import { expeditions } from "@/data/expeditions";
import { photo, photos } from "@/data/photos";
import { allTags } from "@/data/resources";
import { LIVE } from "@/lib/api";
import { formatHeight, layerOf, layers } from "@/lib/strata";
import { usePolaris } from "@/lib/store";
import type { Access, ActivityKind, Dataset, Resource, ResourceType, Stratum } from "@/lib/types";
import { Field } from "./fields";
import { Lifecycle } from "./lifecycle";

const blank = {
  type: "report" as ResourceType, title: "", summary: "", authors: "", expeditionId: "", date: new Date().toISOString().slice(0, 10),
  stratum: "ice" as Stratum, heightM: -68,
  place: "", endDate: "", audience: "", activity: "open-day" as ActivityKind, pages: "", variables: "", coverage: "", temporal: "", format: "CSV" as Dataset["format"], journal: "", volume: "", kind: "photo" as "photo" | "video", duration: "", credit: "",
  tags: [] as string[], access: "open" as Access, cover: photos.icebergBlue as string,
};
type Form = typeof blank;
const SUMMARY = 600;
const split = (s: string) => [...new Set(s.split(",").map((x) => x.trim()).filter(Boolean))];

function check(f: Form, file: File | null) {
  const e: Record<string, string> = {};
  if (f.title.trim().length < 8) e.title = "Give it a title of at least 8 characters.";
  if (f.summary.trim().length < 40) e.summary = "Write a sentence or two, at least 40 characters, so people can find it.";
  if (!split(f.authors).length) e.authors = "Name at least one author.";
  if (f.type === "report" && !(Number(f.pages) > 0)) e.pages = "Enter the number of pages.";
  if (f.type === "dataset") {
    if (!split(f.variables).length) e.variables = "List what was measured, such as temperature, salinity.";
    if (!f.coverage.trim()) e.coverage = "Say where the measurements were made.";
    if (!f.temporal.trim()) e.temporal = "Say when the measurements were made.";
  }
  if (f.type === "publication" && !f.journal.trim()) e.journal = "Name the journal.";
  if (f.type === "media" && !f.credit.trim()) e.credit = "Credit whoever took it.";
  if (f.type === "media" && f.kind === "video" && !(Number(f.duration) > 0)) e.duration = "Enter the length in seconds.";
  if (f.type === "activity") {
    if (!f.place.trim()) e.place = "Say where it takes place.";
    if (f.endDate && f.endDate < f.date) e.endDate = "The last day comes before the first.";
  }
  if (!f.tags.length) e.tags = "Add at least one tag.";
  if (!file && f.type !== "activity") e.file = "Attach the file.";
  return e;
}

function build(f: Form, file: File | null): Resource {
  const base = {
    id: `u-${Date.now()}`, title: f.title.trim(), summary: f.summary.trim(), expeditionId: f.expeditionId || undefined, authors: split(f.authors), date: f.date,
    tags: f.tags, status: "submitted" as const, access: f.access, stratum: f.stratum, heightM: f.heightM, cover: f.cover, views: 0, downloads: 0,
  };
  const sizeMb = Math.max(1, Math.round((file?.size ?? 0) / 1_048_576));
  switch (f.type) {
    case "report": return { ...base, type: "report", pages: Number(f.pages), format: "PDF", sizeMb };
    case "dataset": return { ...base, type: "dataset", variables: split(f.variables), coverage: f.coverage.trim(), temporal: f.temporal.trim(), format: f.format, sizeMb };
    case "publication": return { ...base, type: "publication", journal: f.journal.trim(), volume: f.volume.trim() || undefined };
    case "activity": return { ...base, type: "activity", kind: f.activity, place: f.place.trim(), endDate: f.endDate || undefined, audience: Number(f.audience) || undefined };
    default: return { ...base, type: "media", kind: f.kind, durationSec: f.kind === "video" ? Number(f.duration) : undefined, credit: f.credit.trim() };
  }
}

const part = "grid gap-6 border-t-[1.5px] border-line py-10 first:border-t-0 first:pt-0";
const Head = ({ children }: { children: string }) => <h2 className="display text-[clamp(28px,2.8vw,42px)]">{children}</h2>;

export function UploadForm() {
  const { addResource, resources, mine } = usePolaris();
  const [f, setF] = useState<Form>(blank);
  const [file, setFile] = useState<File | null>(null);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState("");
  const [sentId, setSentId] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((s) => ({ ...s, [k]: v }));
  const text = (k: keyof Form) => ({ value: f[k] as string, onChange: (e: { target: { value: string } }) => set(k, e.target.value as never), className: "field" });
  const digits = (k: keyof Form) => ({ value: f[k] as string, inputMode: "numeric" as const, className: "field", onChange: (e: { target: { value: string } }) => set(k, e.target.value.replace(/\D/g, "").slice(0, 5) as never) });
  const errors = useMemo(() => check(f, file), [f, file]);
  const show = tried ? errors : {};
  const own = resources.filter((r) => mine.has(r.id));
  const sent = resources.find((r) => r.id === sentId);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (Object.keys(errors).length) {
      setTimeout(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"] button')?.focus(), 30);
      return;
    }
    setBusy(true);
    setFail("");
    const out = await addResource(build(f, file), file);
    setBusy(false);
    if ("error" in out) return setFail(out.error);
    setSentId(out.id);
    setF(blank);
    setFile(null);
    setTried(false);
    document.getElementById("top")?.scrollIntoView();
  };

  return (
    <div className="wrap pt-12" id="top">
      {sent ? (
        <section className="rise grid gap-10 md:grid-cols-[minmax(0,1fr)_300px]" aria-live="polite">
          <div>
            <h2 className="display max-w-[14ch] text-[clamp(38px,5vw,80px)]">It is in the queue</h2>
            <p className="mt-5 max-w-[50ch] text-[19px] text-ink-2">“{sent.title}” is waiting for an admin. {LIVE ? "You can follow it on this page." : "To review it yourself, switch to Admin and open Review."}</p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <Button onClick={() => setSentId(null)}>Add another</Button>
              {!LIVE && <Button variant="ghost" href="/admin/">Open review</Button>}
            </div>
          </div>
          <Lifecycle current={sent.status} />
        </section>
      ) : (
        <form ref={form} onSubmit={submit} noValidate className="grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_270px] xl:gap-x-28">
          <div className="min-w-0">
            <section className={part}>
              <Head>What is it?</Head>
              <Choices<ResourceType> label="Type" value={f.type} onChange={(v) => setF((s) => ({ ...s, type: v, ...(v === "activity" ? { stratum: "surface" as const, heightM: 0 } : {}) }))} options={[{ id: "report", label: "Report" }, { id: "dataset", label: "Dataset" }, { id: "publication", label: "Paper" }, { id: "media", label: "Photograph or film" }, { id: "activity", label: "Activity" }]} />
              <Field label="Title" error={show.title}>{(p) => <input {...p} {...text("title")} maxLength={200} />}</Field>
              <Field label="Summary" error={show.summary} aside={`${f.summary.length} of ${SUMMARY}`}>{(p) => <textarea {...p} {...text("summary")} rows={4} maxLength={SUMMARY} />}</Field>
              <Field label="Authors" error={show.authors} hint="Separate names with commas.">{(p) => <input {...p} {...text("authors")} maxLength={600} />}</Field>
              <div className="grid gap-6 sm:grid-cols-2">
                <Field label="Expedition">
                  {(p) => (
                    <select id={p.id} {...text("expeditionId")}>
                      <option value="">None</option>
                      {expeditions.map((x) => <option key={x.id} value={x.id}>{x.code}, {x.season}</option>)}
                    </select>
                  )}
                </Field>
                <Field label="Date">{(p) => <input {...p} {...text("date")} type="date" required max="2100-01-01" />}</Field>
              </div>
            </section>

            <section className={part}>
              <Head>At what height?</Head>
              <p className="-mt-2 max-w-[52ch] text-ink-2">Drag the line to where it was collected, or type the height.</p>
              <Strip className="h-[380px] lg:hidden" stratum={f.stratum} heightM={f.heightM} onChange={(v) => setF((s) => ({ ...s, ...v }))} />
              <div className="grid gap-6 sm:grid-cols-2">
                <Field label="Layer">
                  {(p) => (
                    <select
                      id={p.id}
                      className="field"
                      value={f.stratum}
                      onChange={(e) => {
                        const stratum = e.target.value as Stratum;
                        const up = stratum === "air" || stratum === "surface";
                        setF((s) => ({ ...s, stratum, heightM: Math.abs(s.heightM) * (up ? 1 : -1) || 0 }));
                      }}
                    >
                      {layers.map((l) => <option key={l.id} value={l.id}>{l.name}, {l.where}</option>)}
                    </select>
                  )}
                </Field>
                <Field label="Metres above or below" hint={`Shown as ${formatHeight(f.heightM)}, ${layerOf(f.stratum).where}.`}>
                  {(p) => (
                    <input
                      {...p}
                      type="number"
                      min={0}
                      max={40_000_000}
                      className="field"
                      value={Math.abs(f.heightM)}
                      onChange={(e) => set("heightM", Math.min(40_000_000, Math.abs(Number(e.target.value) || 0)) * (f.stratum === "air" || f.stratum === "surface" ? 1 : -1) || 0)}
                    />
                  )}
                </Field>
              </div>
            </section>

            <section className={part}>
              <Head>The details</Head>
              {f.type === "report" && <Field label="Pages" error={show.pages}>{(p) => <input {...p} {...digits("pages")} />}</Field>}
              {f.type === "dataset" && (
                <>
                  <Field label="What was measured" error={show.variables} hint="Separate with commas.">{(p) => <input {...p} {...text("variables")} maxLength={600} />}</Field>
                  <div className="grid gap-6 sm:grid-cols-2">
                    <Field label="Where" error={show.coverage}>{(p) => <input {...p} {...text("coverage")} maxLength={160} />}</Field>
                    <Field label="When" error={show.temporal}>{(p) => <input {...p} {...text("temporal")} maxLength={120} />}</Field>
                  </div>
                  <Field label="Format">{(p) => <select id={p.id} {...text("format")}>{["CSV", "NetCDF", "HDF5", "GeoTIFF"].map((x) => <option key={x}>{x}</option>)}</select>}</Field>
                </>
              )}
              {f.type === "publication" && (
                <div className="grid gap-6 sm:grid-cols-2">
                  <Field label="Journal" error={show.journal}>{(p) => <input {...p} {...text("journal")} maxLength={160} />}</Field>
                  <Field label="Volume, if it has one">{(p) => <input {...p} {...text("volume")} maxLength={60} />}</Field>
                </div>
              )}
              {f.type === "activity" && (
                <>
                  <Choices<ActivityKind> label="Kind" value={f.activity} onChange={(v) => set("activity", v)} options={(Object.keys(activityNames) as ActivityKind[]).map((id) => ({ id, label: activityNames[id] }))} />
                  <Field label="Where" error={show.place}>{(p) => <input {...p} {...text("place")} maxLength={160} />}</Field>
                  <div className="grid gap-6 sm:grid-cols-2">
                    <Field label="Last day, if it runs longer than one" error={show.endDate}>{(p) => <input {...p} {...text("endDate")} type="date" />}</Field>
                    <Field label="How many people came, if it is over">{(p) => <input {...p} {...digits("audience")} />}</Field>
                  </div>
                </>
              )}
              {f.type === "media" && (
                <>
                  <Choices<"photo" | "video"> label="Kind" value={f.kind} onChange={(v) => set("kind", v)} options={[{ id: "photo", label: "Photograph" }, { id: "video", label: "Film" }]} />
                  <div className="grid gap-6 sm:grid-cols-2">
                    <Field label="Credit" error={show.credit}>{(p) => <input {...p} {...text("credit")} maxLength={160} />}</Field>
                    {f.kind === "video" && <Field label="Length in seconds" error={show.duration}>{(p) => <input {...p} {...digits("duration")} />}</Field>}
                  </div>
                </>
              )}
              <Drop file={file} error={show.file} optional={f.type === "activity"} onFile={setFile} />
              <fieldset>
                <legend className="label mb-2">Cover picture</legend>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                  {Object.entries(photos).map(([name, base]) => (
                    <label key={base} className="cover-pick">
                      <input type="radio" name="cover" className="sr-only" checked={f.cover === base} onChange={() => set("cover", base)} aria-label={name.replace(/([A-Z])/g, " $1").toLowerCase()} />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photo(base, 500)} alt="" loading="lazy" />
                    </label>
                  ))}
                </div>
              </fieldset>
            </section>

            <section className={part}>
              <Head>Who can find it?</Head>
              <Tags value={f.tags} error={show.tags} onChange={(v) => set("tags", v)} />
              <div>
                <p className="label mb-2" id="acc">Access</p>
                <Choices<Access> label="Access" value={f.access} onChange={(v) => set("access", v)} options={[{ id: "open", label: "Open" }, { id: "restricted", label: "On request" }]} />
                <p className="mt-3 max-w-[54ch] text-ink-2">{f.access === "open" ? "Anyone can read about it and download it once it is published." : "Anyone can read about it. An admin approves each person who wants the file."}</p>
              </div>
              <div>
                <button className="btn btn-primary" disabled={busy}>{busy ? "Sending" : "Send for review"}</button>
                {tried && Object.keys(errors).length > 0 && <p role="alert" className="mt-3 font-medium text-red">{Object.keys(errors).length === 1 ? "One thing still needs filling in." : `${Object.keys(errors).length} things still need filling in.`}</p>}
                {fail && <p role="alert" className="mt-3 font-medium text-red">{fail}</p>}
              </div>
            </section>
          </div>
          <aside className="max-lg:hidden"><div className="sticky top-[150px]"><Strip className="h-[min(66svh,560px)]" stratum={f.stratum} heightM={f.heightM} onChange={(v) => setF((s) => ({ ...s, ...v }))} /></div></aside>
        </form>
      )}

      {own.length > 0 && (
        <section className="mt-16" aria-labelledby="mine">
          <h2 id="mine" className="display text-[clamp(30px,3.4vw,50px)]">What you have added</h2>
          <ul className="mt-6 border-t-[1.5px] border-line">
            {own.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1 border-b-[1.5px] border-line py-4">
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  {r.status === "published" ? <MoveLink href={`/archive/item/?id=${encodeURIComponent(r.id)}`} className="label underline decoration-line-strong hover:decoration-orange">{r.title}</MoveLink> : <span className="label">{r.title}</span>}
                  <span className="ml-3 text-ink-3">{formatDate(r.date)}</span>
                </span>
                <Own r={r} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** A record sent back shows why, and can go in again. */
function Own({ r }: { r: Resource }) {
  const { history, transition } = usePolaris();
  const [err, setErr] = useState("");
  const note = history.find((h) => h.resourceId === r.id && h.to === "revision")?.note;
  return (
    <span className="flex flex-wrap items-center gap-x-5 gap-y-1">
      {r.status === "revision" && note && <span className="max-w-[44ch] text-ink-2 [overflow-wrap:anywhere]">“{note}”</span>}
      <StatusChip status={r.status} />
      {(r.status === "revision" || r.status === "draft") && <Button variant="ghost" onClick={async () => setErr((await transition(r.id, "submitted")) ?? "")}>Send {r.status === "draft" ? "for review" : "again"}</Button>}
      {err && <span role="alert" className="font-medium text-red">{err}</span>}
    </span>
  );
}

function Tags({ value, error, onChange }: { value: string[]; error?: string; onChange: (v: string[]) => void }) {
  const [input, setInput] = useState("");
  const reduce = useReducedMotion();
  const add = (raw: string) => {
    const t = raw.trim().toLowerCase().slice(0, 40);
    if (t && !value.includes(t) && value.length < 12) onChange([...value, t]);
    setInput("");
  };
  const offer = allTags.filter((t) => !value.includes(t) && t.includes(input.trim().toLowerCase())).slice(0, 7);
  return (
    <div>
      <Field label="Tags" error={error} hint="Press Enter after each one.">
        {(p) => (
          <input
            {...p}
            className="field"
            value={input}
            maxLength={40}
            onChange={(e) => (e.target.value.endsWith(",") ? add(e.target.value.slice(0, -1)) : setInput(e.target.value))}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add(input);
              } else if (e.key === "Backspace" && !input) onChange(value.slice(0, -1));
            }}
            onBlur={() => add(input)}
          />
        )}
      </Field>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <AnimatePresence initial={false} mode="popLayout">
          {value.map((t) => (
            <motion.button key={t} type="button" layout={!reduce} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.2 }} onClick={() => onChange(value.filter((x) => x !== t))} className="choice" aria-pressed="true" aria-label={`Remove ${t}`}>
              {t} <X size={15} aria-hidden />
            </motion.button>
          ))}
        </AnimatePresence>
        {offer.map((t) => <button key={t} type="button" className="choice" onMouseDown={(e) => e.preventDefault()} onClick={() => add(t)}>{t}</button>)}
      </div>
    </div>
  );
}

function Drop({ file, error, optional, onFile }: { file: File | null; optional?: boolean; error?: string; onFile: (f: File | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const size = file && (file.size >= 1_048_576 ? `${(file.size / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`);
  return (
    <div data-invalid={!!error}>
      <p className="label mb-2" id="file-l">{optional ? "A file, if there is one" : "The file"}</p>
      <div
        className="drop"
        data-over={over || undefined}
        onDragOver={(e) => (e.preventDefault(), setOver(true))}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => (e.preventDefault(), setOver(false), onFile(e.dataTransfer.files[0] ?? null))}
      >
        <input ref={input} type="file" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
        <p className="min-w-0 flex-1 [overflow-wrap:anywhere]">{file ? <><span className="font-semibold">{file.name}</span>, {size}</> : "Drop it here. PDF, CSV, NetCDF, HDF5, GeoTIFF, JPEG, PNG or MP4."}</p>
        <Button variant="ghost" onClick={() => input.current?.click()} aria-describedby="file-l">{file ? "Choose another" : "Choose a file"}</Button>
      </div>
      {error ? <p className="mt-2 text-[16px] font-medium text-red">{error}</p> : !LIVE && <p className="mt-2 text-[16px] text-ink-3">In this demo the file never leaves your computer.</p>}
    </div>
  );
}
