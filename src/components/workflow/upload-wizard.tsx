"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { BookOpen, Check, Database, FileText, Image as ImageIcon, Lock, Unlock, UploadCloud, X } from "lucide-react";
import { Button, StatusChip, formatDate } from "@/components/ui";
import { expeditions } from "@/data/expeditions";
import { photo, photos } from "@/data/photos";
import { allTags } from "@/data/resources";
import { usePolaris } from "@/lib/store";
import type { Access, Dataset, MediaAsset, Publication, Report, Resource, ResourceType } from "@/lib/types";
import { Field, inputCls } from "./fields";
import { LifecycleStepper } from "./lifecycle";
import { ResourcePreviewCard } from "./resource-card";

const ease = [0.22, 1, 0.36, 1] as const;

const typeCards: { id: ResourceType; label: string; blurb: string; icon: typeof FileText; tint: string }[] = [
  { id: "report", label: "Report", blurb: "Voyage, station or season reports", icon: FileText, tint: "text-glacier" },
  { id: "dataset", label: "Dataset", blurb: "Measurements with variables and coverage", icon: Database, tint: "text-aurora" },
  { id: "publication", label: "Publication", blurb: "Peer-reviewed or conference papers", icon: BookOpen, tint: "text-sun" },
  { id: "media", label: "Media", blurb: "Photographs and video from the field", icon: ImageIcon, tint: "text-ember" },
];

const steps = ["Type and details", "Files and cover", "Tags and access", "Review"];

interface Form {
  type: ResourceType;
  title: string;
  summary: string;
  expeditionId: string;
  authorsText: string;
  pages: string;
  variables: string[];
  variablesInput: string;
  coverage: string;
  temporal: string;
  dformat: Dataset["format"];
  journal: string;
  volume: string;
  mediaKind: "photo" | "video";
  duration: string;
  credit: string;
  fileName: string;
  fileSize: number;
  cover: string;
  tags: string[];
  tagInput: string;
  access: Access;
}

const initial: Form = {
  type: "report",
  title: "",
  summary: "",
  expeditionId: "",
  authorsText: "",
  pages: "",
  variables: [],
  variablesInput: "",
  coverage: "",
  temporal: "",
  dformat: "NetCDF",
  journal: "",
  volume: "",
  mediaKind: "photo",
  duration: "",
  credit: "",
  fileName: "",
  fileSize: 0,
  cover: photos.icebergBlue,
  tags: [],
  tagInput: "",
  access: "open",
};

const SUMMARY_MAX = 320;
const parseAuthors = (t: string) => t.split(",").map((s) => s.trim()).filter(Boolean);

function validate(step: number, f: Form): Record<string, string> {
  const e: Record<string, string> = {};
  if (step === 0) {
    if (f.title.trim().length < 8) e.title = "Give the resource a title of at least 8 characters.";
    if (f.summary.trim().length < 40) e.summary = "Write a summary of at least 40 characters so others can find it.";
    if (f.summary.length > SUMMARY_MAX) e.summary = `Keep the summary under ${SUMMARY_MAX} characters.`;
    if (parseAuthors(f.authorsText).length === 0) e.authors = "Add at least one author, separated by commas.";
  }
  if (step === 1) {
    if (f.type === "report" && !(Number(f.pages) > 0)) e.pages = "Enter the page count as a whole number.";
    if (f.type === "dataset") {
      if (f.variables.length === 0) e.variables = "Add at least one variable and press Enter.";
      if (!f.coverage.trim()) e.coverage = "Describe the spatial coverage.";
      if (!f.temporal.trim()) e.temporal = "Describe the temporal coverage.";
    }
    if (f.type === "publication" && !f.journal.trim()) e.journal = "Enter the journal name.";
    if (f.type === "media") {
      if (f.mediaKind === "video" && !(Number(f.duration) > 0)) e.duration = "Enter the duration in seconds.";
      if (!f.credit.trim()) e.credit = "Credit the photographer or camera operator.";
    }
    if (!f.fileName) e.file = "Choose the file to attach. It stays in your browser; nothing is uploaded.";
  }
  if (step === 2 && f.tags.length === 0) e.tags = "Add at least one tag.";
  return e;
}

function buildResource(f: Form): Resource {
  const base = {
    id: `u-${Date.now()}`,
    title: f.title.trim(),
    summary: f.summary.trim(),
    expeditionId: f.expeditionId || undefined,
    authors: parseAuthors(f.authorsText),
    date: new Date().toISOString().slice(0, 10),
    tags: f.tags,
    status: "submitted" as const,
    access: f.access,
    cover: f.cover,
    views: 0,
    downloads: 0,
  };
  const sizeMb = Math.max(1, Math.round(f.fileSize / 1_048_576));
  switch (f.type) {
    case "report":
      return { ...base, type: "report", pages: Number(f.pages), format: "PDF", sizeMb } satisfies Report;
    case "dataset":
      return {
        ...base,
        type: "dataset",
        variables: f.variables,
        coverage: f.coverage.trim(),
        temporal: f.temporal.trim(),
        format: f.dformat,
        sizeMb,
      } satisfies Dataset;
    case "publication":
      return { ...base, type: "publication", journal: f.journal.trim(), volume: f.volume.trim() || undefined } satisfies Publication;
    default:
      return {
        ...base,
        type: "media",
        kind: f.mediaKind,
        durationSec: f.mediaKind === "video" ? Number(f.duration) : undefined,
        credit: f.credit.trim(),
      } satisfies MediaAsset;
  }
}

function fmtSize(n: number) {
  return n > 1_048_576 ? `${(n / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

/* ───────── reusable chip input ───────── */
function ChipInput({
  label,
  values,
  input,
  onInput,
  onChange,
  suggestions,
  error,
  placeholder,
}: {
  label: string;
  values: string[];
  input: string;
  onInput: (v: string) => void;
  onChange: (v: string[]) => void;
  suggestions?: string[];
  error?: string;
  placeholder?: string;
}) {
  const reduce = useReducedMotion();
  const add = (raw: string) => {
    const v = raw.trim().toLowerCase();
    if (v && !values.includes(v)) onChange([...values, v]);
    onInput("");
  };
  const shown = (suggestions ?? [])
    .filter((s) => !values.includes(s) && s.includes(input.trim().toLowerCase()))
    .slice(0, 8);
  return (
    <Field label={label} error={error} hint="Press Enter or comma to add.">
      {(p) => (
        <>
          <div className="flex min-h-11 flex-wrap items-center gap-2 rounded-[var(--radius)] border border-line bg-deep p-2 transition-colors focus-within:border-glacier/70 hover:border-line-strong">
            <AnimatePresence initial={false}>
              {values.map((v) => (
                <motion.span
                  key={v}
                  layout={!reduce}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.18, ease }}
                  className="inline-flex min-h-8 items-center gap-1 rounded-full border border-glacier/40 bg-glacier/10 pl-3 pr-1 text-[13px] text-ice"
                >
                  {v}
                  <button
                    type="button"
                    aria-label={`Remove ${v}`}
                    onClick={() => onChange(values.filter((x) => x !== v))}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full text-frost hover:bg-white/10 hover:text-ice"
                  >
                    <X size={13} aria-hidden />
                  </button>
                </motion.span>
              ))}
            </AnimatePresence>
            <input
              {...p}
              value={input}
              onChange={(e) => {
                const v = e.target.value;
                if (v.endsWith(",")) add(v.slice(0, -1));
                else onInput(v);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  add(input);
                } else if (e.key === "Backspace" && !input && values.length) onChange(values.slice(0, -1));
              }}
              onBlur={() => input.trim() && add(input)}
              placeholder={values.length ? "" : placeholder}
              className="min-h-9 min-w-[8ch] flex-1 bg-transparent px-2 text-[15px] text-ice placeholder:text-mist focus:outline-none"
            />
          </div>
          {shown.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2" aria-label="Suggested tags">
              {shown.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => add(s)}
                  className="min-h-11 rounded-full border border-line px-4 text-[13px] text-frost transition-[border-color,color,transform] duration-200 hover:border-glacier/60 hover:text-ice active:scale-[0.96] sm:min-h-9 sm:px-3"
                >
                  + {s}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </Field>
  );
}

/* ───────── drop zone ───────── */
function DropZone({ name, size, error, onFile }: { name: string; size: number; error?: string; onFile: (f: File | null) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const reduce = useReducedMotion();
  return (
    <Field label="Attach the file" error={error}>
      {(p) => (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            onFile(e.dataTransfer.files?.[0] ?? null);
          }}
          className={clsx(
            "relative rounded-[var(--radius-lg)] border border-dashed p-6 text-center transition-[border-color,background-color,transform] duration-200 ease-[var(--ease-out)]",
            over ? "scale-[1.01] border-glacier bg-glacier/10" : "border-line-strong bg-deep/60 hover:border-glacier/50",
          )}
        >
          <input
            ref={ref}
            id={p.id}
            aria-describedby={p["aria-describedby"]}
            type="file"
            className="sr-only"
            onChange={(e) => onFile(e.target.files?.[0] ?? null)}
          />
          <AnimatePresence mode="wait" initial={false}>
            {name ? (
              <motion.div
                key="file"
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease }}
                className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center"
              >
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-aurora/15 text-aurora">
                  <Check size={20} aria-hidden />
                </span>
                <div className="min-w-0 text-left">
                  <p className="max-w-[32ch] truncate text-[15px] text-ice">{name}</p>
                  <p className="mono text-[12px] text-mist">{fmtSize(size)} · stays in your browser</p>
                </div>
                <Button type="button" variant="ghost" onClick={() => ref.current?.click()}>
                  Choose another file
                </Button>
              </motion.div>
            ) : (
              <motion.button
                key="empty"
                type="button"
                onClick={() => ref.current?.click()}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex min-h-24 w-full flex-col items-center justify-center gap-2 rounded-[var(--radius)] text-frost"
              >
                <motion.span
                  animate={over && !reduce ? { y: -4 } : { y: 0 }}
                  className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-line-strong text-glacier"
                >
                  <UploadCloud size={22} aria-hidden />
                </motion.span>
                <span className="text-[15px] text-ice">Drop a file here or click to browse</span>
                <span className="text-[13px] text-mist">Only the name and size are read.</span>
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      )}
    </Field>
  );
}

/* ───────── wizard ───────── */
export function UploadWizard() {
  const { addResource, resources } = usePolaris();
  const reduce = useReducedMotion();
  const [f, setF] = useState<Form>(initial);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [attempted, setAttempted] = useState(false);
  const [doneId, setDoneId] = useState<string | null>(null);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((s) => ({ ...s, [k]: v }));

  const errors = useMemo(() => validate(step, f), [step, f]);
  const show = attempted ? errors : {};

  const go = (n: number) => {
    setDir(n > step ? 1 : -1);
    setStep(n);
    setAttempted(false);
    document.getElementById("wizard-top")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };
  const next = () => {
    if (Object.keys(errors).length) return setAttempted(true);
    if (step < 3) go(step + 1);
    else {
      const r = buildResource(f);
      addResource(r);
      setDoneId(r.id);
    }
  };
  const reset = () => {
    setF(initial);
    setStep(0);
    setDoneId(null);
    setAttempted(false);
  };

  const preview = useMemo(() => buildResource(f), [f]);
  const mine = resources.filter((r) => r.id.startsWith("u-"));
  const done = doneId ? resources.find((r) => r.id === doneId) : undefined;

  const slide = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, x: 48 * dir, filter: "blur(6px)" },
        animate: { opacity: 1, x: 0, filter: "blur(0px)" },
        exit: { opacity: 0, x: -48 * dir, filter: "blur(6px)" },
      };

  return (
    <div className="wrap pb-24">
      <div id="wizard-top" className="scroll-mt-28" />
      <div className="mx-auto max-w-3xl">
        <AnimatePresence mode="wait" initial={false}>
          {doneId ? (
            <motion.section
              key="done"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease }}
              className="rounded-[var(--radius-lg)] border border-line bg-panel/70 p-6 text-center md:p-12"
              aria-live="polite"
            >
              <svg viewBox="0 0 80 80" className="mx-auto h-20 w-20" aria-hidden fill="none">
                <motion.circle
                  cx="40"
                  cy="40"
                  r="34"
                  stroke="var(--aurora)"
                  strokeWidth="3"
                  initial={{ pathLength: 0, rotate: -90 }}
                  animate={{ pathLength: 1, rotate: -90 }}
                  style={{ transformOrigin: "40px 40px" }}
                  transition={{ duration: reduce ? 0 : 0.7, ease }}
                />
                <motion.path
                  d="M25 41 l10 10 l20 -22"
                  stroke="var(--aurora)"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: reduce ? 0 : 0.45, delay: reduce ? 0 : 0.55, ease }}
                />
              </svg>
              <h2 className="display mt-6 text-4xl text-ice">Sent to the review queue</h2>
              <p className="mx-auto mt-3 max-w-[46ch] text-[15px] leading-relaxed text-frost">
                {done?.title ?? "Your resource"} is waiting for an admin to start the review. The status below updates live as it moves.
              </p>
              <div className="mx-auto mt-10 max-w-xl text-left">
                <LifecycleStepper current={done?.status ?? "submitted"} />
              </div>
              <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
                <Button href="/admin/">Track in review queue</Button>
                <Button variant="ghost" onClick={reset}>
                  Upload another
                </Button>
              </div>
            </motion.section>
          ) : (
            <motion.section key="wizard" exit={{ opacity: 0 }} className="rounded-[var(--radius-lg)] border border-line bg-panel/70 p-5 md:p-8">
              {/* stepper */}
              <ol className="relative mb-8 grid grid-cols-4" aria-label="Upload steps">
                <div aria-hidden className="absolute left-[12.5%] right-[12.5%] top-[17px] h-px bg-line-strong" />
                <motion.div
                  aria-hidden
                  className="absolute left-[12.5%] right-[12.5%] top-[16px] h-[3px] origin-left rounded-full bg-gradient-to-r from-glacier to-aurora"
                  animate={{ scaleX: step / 3 }}
                  transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 140, damping: 22 }}
                />
                {steps.map((s, i) => (
                  <li key={s} className="relative flex flex-col items-center text-center" aria-current={i === step ? "step" : undefined}>
                    <button
                      type="button"
                      disabled={i >= step}
                      onClick={() => go(i)}
                      aria-label={`Step ${i + 1}: ${s}${i < step ? " (completed, go back)" : ""}`}
                      className="relative z-10 flex h-11 w-11 items-center justify-center rounded-full disabled:cursor-default"
                    >
                      <motion.span
                        animate={{ scale: i === step ? 1.08 : 1 }}
                        transition={{ type: "spring", stiffness: 400, damping: 24 }}
                        className={clsx(
                          "inline-flex h-9 w-9 items-center justify-center rounded-full border text-[13px] transition-colors duration-300",
                          i < step && "border-aurora bg-aurora text-night",
                          i === step && "border-glacier bg-night text-glacier shadow-[0_0_0_4px_rgba(127,216,234,0.15)]",
                          i > step && "border-line-strong bg-night text-mist",
                        )}
                      >
                        {i < step ? <Check size={16} aria-hidden /> : <span className="mono">{i + 1}</span>}
                      </motion.span>
                    </button>
                    <span className={clsx("mt-1 hidden px-1 text-[12px] sm:block", i === step ? "text-ice" : "text-mist")}>{s}</span>
                  </li>
                ))}
              </ol>
              <p className="mono mb-6 text-[12px] uppercase tracking-[0.1em] text-glacier sm:hidden">
                Step {step + 1} of 4 · {steps[step]}
              </p>

              <div className="overflow-hidden">
                <AnimatePresence mode="wait" initial={false} custom={dir}>
                  <motion.div key={step} {...slide} transition={{ duration: 0.28, ease }}>
                    {step === 0 && <StepOne f={f} set={set} errors={show} />}
                    {step === 1 && <StepTwo f={f} set={set} errors={show} />}
                    {step === 2 && <StepThree f={f} set={set} errors={show} />}
                    {step === 3 && (
                      <div className="grid gap-6 md:grid-cols-[1fr_1fr]">
                        <div>
                          <h2 className="display text-3xl text-ice">Check how it will look</h2>
                          <p className="mt-3 text-[15px] leading-relaxed text-frost">
                            This is the card visitors see in the archive once an admin approves and publishes it.
                          </p>
                          <dl className="mono mt-6 space-y-2 text-[12px] text-mist">
                            <div className="flex justify-between gap-4"><dt>File</dt><dd className="truncate text-frost">{f.fileName}</dd></div>
                            <div className="flex justify-between gap-4"><dt>Size</dt><dd className="text-frost">{fmtSize(f.fileSize)}</dd></div>
                            <div className="flex justify-between gap-4"><dt>Expedition</dt><dd className="text-frost">{expeditions.find((e) => e.id === f.expeditionId)?.code ?? "None"}</dd></div>
                          </dl>
                        </div>
                        <ResourcePreviewCard resource={preview} />
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="mt-8 flex flex-col-reverse gap-3 border-t border-line pt-6 sm:flex-row sm:justify-between">
                <Button variant="ghost" type="button" onClick={() => go(step - 1)} className={clsx(step === 0 && "invisible")} disabled={step === 0}>
                  Go back
                </Button>
                <Button type="button" onClick={next}>
                  {step < 3 ? "Continue to next step" : "Submit for review"}
                </Button>
              </div>
              <AnimatePresence>
                {attempted && Object.keys(errors).length > 0 && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    role="alert"
                    className="mt-4 text-right text-[13px] text-ember"
                  >
                    Fix the {Object.keys(errors).length} highlighted field{Object.keys(errors).length > 1 ? "s" : ""} to continue.
                  </motion.p>
                )}
              </AnimatePresence>
            </motion.section>
          )}
        </AnimatePresence>

        {mine.length > 0 && (
          <section className="mt-12" aria-labelledby="mine">
            <h2 id="mine" className="eyebrow">Your submissions</h2>
            <ul className="mt-4 divide-y divide-line overflow-hidden rounded-[var(--radius-lg)] border border-line bg-panel/50">
              <AnimatePresence initial={false}>
                {mine.map((r) => (
                  <motion.li
                    key={r.id}
                    layout={!reduce}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease }}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <Link href={`/archive/item/?id=${r.id}`} className="block truncate text-[15px] text-ice hover:text-glacier">
                        {r.title}
                      </Link>
                      <p className="mono mt-1 text-[11px] uppercase tracking-[0.08em] text-mist">
                        {r.type} · {formatDate(r.date)}
                      </p>
                    </div>
                    <motion.div key={r.status} initial={reduce ? false : { scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 400, damping: 22 }}>
                      <StatusChip status={r.status} />
                    </motion.div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

type StepProps = { f: Form; set: <K extends keyof Form>(k: K, v: Form[K]) => void; errors: Record<string, string> };

function StepOne({ f, set, errors }: StepProps) {
  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="mb-3 text-sm font-medium text-ice">What are you adding?</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {typeCards.map((t) => {
            const on = f.type === t.id;
            return (
              <label
                key={t.id}
                className={clsx(
                  "relative flex min-h-[88px] cursor-pointer items-start gap-4 rounded-[var(--radius)] border p-4 transition-[border-color,background-color,transform] duration-200 ease-[var(--ease-out)] active:scale-[0.98] focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-glacier",
                  on ? "border-glacier/70 bg-glacier/10" : "border-line bg-deep hover:border-line-strong",
                )}
              >
                <input type="radio" name="type" value={t.id} checked={on} onChange={() => set("type", t.id)} className="sr-only" />
                <t.icon size={22} className={t.tint} aria-hidden />
                <span>
                  <span className="block text-[16px] font-medium text-ice">{t.label}</span>
                  <span className="mt-1 block text-[13px] leading-snug text-mist">{t.blurb}</span>
                </span>
                {on && (
                  <motion.span layoutId="type-tick" className="absolute right-3 top-3 inline-flex h-6 w-6 items-center justify-center rounded-full bg-glacier text-night" transition={{ type: "spring", stiffness: 500, damping: 30 }}>
                    <Check size={14} aria-hidden />
                  </motion.span>
                )}
              </label>
            );
          })}
        </div>
      </fieldset>
      <Field label="Title" error={errors.title}>
        {(p) => <input {...p} className={inputCls} value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Firn temperature profiles at Bharati, 2026" />}
      </Field>
      <Field label="Summary" error={errors.summary} aside={<span className={f.summary.length > SUMMARY_MAX ? "text-ember" : ""}>{f.summary.length}/{SUMMARY_MAX}</span>}>
        {(p) => <textarea {...p} rows={4} className={clsx(inputCls, "py-3 leading-relaxed")} value={f.summary} onChange={(e) => set("summary", e.target.value)} placeholder="What was measured or written, where, and why it matters." />}
      </Field>
      <Field label="Linked expedition" hint="Optional. Connects the resource to an expedition page.">
        {(p) => (
          <select id={p.id} aria-describedby={p["aria-describedby"]} className={inputCls} value={f.expeditionId} onChange={(e) => set("expeditionId", e.target.value)}>
            <option value="">No linked expedition</option>
            {expeditions.map((x) => (
              <option key={x.id} value={x.id}>
                {x.code} · {x.season}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Authors" error={errors.authors} hint="Separate names with commas.">
        {(p) => (
          <>
            <input {...p} className={inputCls} value={f.authorsText} onChange={(e) => set("authorsText", e.target.value)} placeholder="A. Rao, N. Iyer" />
            <div className="mt-3 flex flex-wrap gap-2">
              <AnimatePresence initial={false}>
                {parseAuthors(f.authorsText).map((a) => (
                  <motion.span key={a} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.18, ease }} className="rounded-full border border-line bg-panel-2 px-3 py-1 text-[13px] text-ice">
                    {a}
                  </motion.span>
                ))}
              </AnimatePresence>
            </div>
          </>
        )}
      </Field>
    </div>
  );
}

function StepTwo({ f, set, errors }: StepProps) {
  const pick = (file: File | null) => {
    if (!file) return;
    set("fileName", file.name);
    set("fileSize", file.size);
  };
  const covers = Object.values(photos);
  return (
    <div className="space-y-6">
      <h2 className="display text-3xl text-ice">
        {{ report: "Report", dataset: "Dataset", publication: "Publication", media: "Media" }[f.type]} specifics
      </h2>
      {f.type === "report" && (
        <Field label="Pages" error={errors.pages}>
          {(p) => <input {...p} inputMode="numeric" className={inputCls} value={f.pages} onChange={(e) => set("pages", e.target.value.replace(/\D/g, ""))} placeholder="e.g. 120" />}
        </Field>
      )}
      {f.type === "dataset" && (
        <>
          <ChipInput label="Variables" values={f.variables} input={f.variablesInput} onInput={(v) => set("variablesInput", v)} onChange={(v) => set("variables", v)} error={errors.variables} placeholder="temperature, salinity" />
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label="Spatial coverage" error={errors.coverage}>
              {(p) => <input {...p} className={inputCls} value={f.coverage} onChange={(e) => set("coverage", e.target.value)} placeholder="69.2°S–69.6°S, 75.8°E–76.6°E" />}
            </Field>
            <Field label="Temporal coverage" error={errors.temporal}>
              {(p) => <input {...p} className={inputCls} value={f.temporal} onChange={(e) => set("temporal", e.target.value)} placeholder="Dec 2025 – Feb 2026" />}
            </Field>
          </div>
          <Field label="File format">
            {(p) => (
              <select id={p.id} className={inputCls} value={f.dformat} onChange={(e) => set("dformat", e.target.value as Dataset["format"])}>
                {["NetCDF", "CSV", "HDF5", "GeoTIFF"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            )}
          </Field>
        </>
      )}
      {f.type === "publication" && (
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Journal" error={errors.journal}>
            {(p) => <input {...p} className={inputCls} value={f.journal} onChange={(e) => set("journal", e.target.value)} placeholder="Journal name" />}
          </Field>
          <Field label="Volume" hint="Optional.">
            {(p) => <input {...p} className={inputCls} value={f.volume} onChange={(e) => set("volume", e.target.value)} placeholder="e.g. 47" />}
          </Field>
        </div>
      )}
      {f.type === "media" && (
        <>
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-ice">Media kind</legend>
            <div className="flex gap-2">
              {(["photo", "video"] as const).map((k) => (
                <label key={k} className={clsx("flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-full border text-[15px] capitalize transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-glacier", f.mediaKind === k ? "border-glacier/70 bg-glacier/10 text-ice" : "border-line text-frost hover:border-line-strong")}>
                  <input type="radio" name="kind" className="sr-only" checked={f.mediaKind === k} onChange={() => set("mediaKind", k)} />
                  {k}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-6 sm:grid-cols-2">
            {f.mediaKind === "video" && (
              <Field label="Duration in seconds" error={errors.duration}>
                {(p) => <input {...p} inputMode="numeric" className={inputCls} value={f.duration} onChange={(e) => set("duration", e.target.value.replace(/\D/g, ""))} placeholder="e.g. 95" />}
              </Field>
            )}
            <Field label="Credit" error={errors.credit}>
              {(p) => <input {...p} className={inputCls} value={f.credit} onChange={(e) => set("credit", e.target.value)} placeholder="Photographer or crew" />}
            </Field>
          </div>
        </>
      )}
      <DropZone name={f.fileName} size={f.fileSize} error={errors.file} onFile={pick} />
      <fieldset>
        <legend className="mb-3 text-sm font-medium text-ice">Cover image from the photo library</legend>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {covers.map((c, i) => {
            const on = f.cover === c;
            return (
              <label key={c} className={clsx("group relative block aspect-square min-h-11 cursor-pointer overflow-hidden rounded-[var(--radius-sm)] border-2 transition-[border-color,transform] duration-200 active:scale-[0.96] focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-glacier", on ? "border-glacier" : "border-transparent hover:border-line-strong")}>
                <input type="radio" name="cover" className="sr-only" checked={on} onChange={() => set("cover", c)} aria-label={`Cover option ${i + 1}`} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo(c, 500)} alt="" loading="lazy" className="h-full w-full object-cover" />
                {on && (
                  <span className="absolute right-1 top-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-glacier text-night">
                    <Check size={12} aria-hidden />
                  </span>
                )}
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}

function StepThree({ f, set, errors }: StepProps) {
  return (
    <div className="space-y-6">
      <h2 className="display text-3xl text-ice">Tags and access</h2>
      <ChipInput label="Tags" values={f.tags} input={f.tagInput} onInput={(v) => set("tagInput", v)} onChange={(v) => set("tags", v)} suggestions={allTags} error={errors.tags} placeholder="Type a tag" />
      <fieldset>
        <legend className="mb-3 text-sm font-medium text-ice">Who can download it?</legend>
        <div role="radiogroup" className="relative grid grid-cols-2 gap-1 rounded-full border border-line bg-night/60 p-1">
          {(["open", "restricted"] as const).map((a) => (
            <label key={a} className={clsx("relative flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full text-[15px] transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-glacier", f.access === a ? "text-night" : "text-frost hover:text-ice")}>
              <input type="radio" name="access" className="sr-only" checked={f.access === a} onChange={() => set("access", a)} />
              {f.access === a && <motion.span layoutId="access-pill" className="absolute inset-0 rounded-full bg-ice" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
              <span className="relative z-10 inline-flex items-center gap-2">
                {a === "open" ? <Unlock size={15} aria-hidden /> : <Lock size={15} aria-hidden />}
                {a === "open" ? "Open" : "Restricted"}
              </span>
            </label>
          ))}
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.p key={f.access} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease }} className="mt-4 rounded-[var(--radius)] border border-line bg-deep p-4 text-[14px] leading-relaxed text-frost">
            {f.access === "open"
              ? "Open: anyone can browse and download the file once it is published. Choose this for data without sharing limits."
              : "Restricted: the record is public but the file is released only after a visitor sends an access request that an admin approves. Choose this for unpublished or sensitive data."}
          </motion.p>
        </AnimatePresence>
      </fieldset>
    </div>
  );
}
