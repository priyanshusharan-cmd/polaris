"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { RotateCcw, X } from "lucide-react";
import { Button, Photo, StatusChip, TypeBadge, formatDate } from "@/components/ui";
import { expeditionById } from "@/data/expeditions";
import { usePolaris } from "@/lib/store";
import type { Resource, ResourceStatus } from "@/lib/types";
import { statusLabel, transitions } from "@/lib/workflow";
import { CoverFallback } from "./resource-card";
import { StateDiagram } from "./lifecycle";


const ease = [0.22, 1, 0.36, 1] as const;
const spring = { type: "spring", stiffness: 380, damping: 36, mass: 0.9 } as const;

const columns: { id: string; title: string; status: ResourceStatus; dot: string }[] = [
  { id: "submitted", title: "Submitted", status: "submitted", dot: "bg-sun" },
  { id: "under_review", title: "Under review", status: "under_review", dot: "bg-glacier" },
  { id: "revision", title: "Changes requested", status: "revision", dot: "bg-ember" },
  { id: "approved", title: "Approved", status: "approved", dot: "bg-aurora" },
  { id: "published", title: "Recently published", status: "published", dot: "bg-ice" },
];

export function ReviewBoard() {
  const { resources, transition, history, reset } = usePolaris();
  const reduce = useReducedMotion();
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const trigger = useRef<HTMLElement | null>(null);

  const grouped = useMemo(() => {
    const g: Record<string, Resource[]> = {};
    for (const c of columns) g[c.id] = resources.filter((r) => r.status === c.status);
    g.published = [...g.published].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
    return g;
  }, [resources]);

  const counts = (s: ResourceStatus) => resources.filter((r) => r.status === s).length;
  const open = resources.find((r) => r.id === openId) ?? null;

  const close = () => {
    setOpenId(null);
    trigger.current?.focus();
  };

  return (
    <div className="wrap pb-24">
      {/* summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {(["submitted", "under_review", "revision", "approved", "published", "archived"] as ResourceStatus[]).map((s, i) => (
          <motion.div
            key={s}
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: i * 0.05, ease }}
            className="rounded-[var(--radius)] border border-line bg-panel/60 p-4"
          >
            <div className="relative h-9 overflow-hidden">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={counts(s)}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, y: -16 }}
                  transition={{ duration: 0.3, ease }}
                  className="display absolute inset-0 text-4xl text-ice"
                >
                  {counts(s)}
                </motion.span>
              </AnimatePresence>
            </div>
            <div className="mt-1 text-[13px] text-mist">{statusLabel[s]}</div>
          </motion.div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="mono text-[12px] text-mist">{resources.length} resources in the repository</p>
        <div className="flex items-center gap-2">
          <AnimatePresence mode="wait" initial={false}>
            {confirming ? (
              <motion.div key="c" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18, ease }} className="flex items-center gap-2" role="group" aria-label="Confirm reset">
                <span className="text-[13px] text-frost">Erase uploads, history and posts?</span>
                <Button
                  variant="ghost"
                  className="border-ember/50 text-ember hover:border-ember"
                  onClick={() => {
                    reset();
                    setConfirming(false);
                    setOpenId(null);
                  }}
                >
                  Yes, reset data
                </Button>
                <Button variant="quiet" onClick={() => setConfirming(false)}>
                  Keep data
                </Button>
              </motion.div>
            ) : (
              <motion.div key="b" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                <Button variant="ghost" onClick={() => setConfirming(true)}>
                  <RotateCcw size={15} aria-hidden /> Reset demo data
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* board */}
      <LayoutGroup>
        <div className="mt-8 grid gap-8 md:grid-cols-2 xl:grid-cols-5 xl:gap-4">
          {columns.map((c, ci) => (
            <motion.section
              key={c.id}
              aria-labelledby={`col-${c.id}`}
              initial={reduce ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.15 + ci * 0.06, ease }}
              className="min-w-0 rounded-[var(--radius-lg)] border border-line bg-deep/50 p-3"
            >
              <h2 id={`col-${c.id}`} className="flex items-center gap-2 px-2 pb-3 pt-2 text-sm font-medium text-ice">
                <span className={clsx("h-2 w-2 rounded-full", c.dot)} aria-hidden />
                {c.title}
                <span className="mono ml-auto text-[12px] text-mist">{grouped[c.id].length}</span>
              </h2>
              <ul className="flex min-h-[88px] flex-col gap-3">
                {grouped[c.id].map((r) => (
                  <motion.li key={r.id} layout={!reduce} layoutId={`card-${r.id}`} transition={spring}>
                    <BoardCard
                      r={r}
                      onOpen={(el) => {
                        trigger.current = el;
                        setOpenId(r.id);
                      }}
                    />
                  </motion.li>
                ))}
                {grouped[c.id].length === 0 && (
                  <li className="flex min-h-[72px] items-center justify-center rounded-[var(--radius)] border border-dashed border-line text-[13px] text-mist">
                    Nothing here
                  </li>
                )}
              </ul>
            </motion.section>
          ))}
        </div>
      </LayoutGroup>

      <AnimatePresence>
        {open && <Drawer key="drawer" r={open} history={history.filter((h) => h.resourceId === open.id)} onClose={close} onAct={transition} />}
      </AnimatePresence>
    </div>
  );
}

function BoardCard({ r, onOpen }: { r: Resource; onOpen: (el: HTMLElement) => void }) {
  return (
    <button
      type="button"
      onClick={(e) => onOpen(e.currentTarget)}
      className="group block w-full overflow-hidden rounded-[var(--radius)] border border-line bg-panel text-left transition-[transform,border-color] duration-200 ease-[var(--ease-out)] hover:-translate-y-0.5 hover:border-line-strong active:scale-[0.98]"
    >
      <div className="relative">
        {r.cover ? <Photo base={r.cover} alt="" className="aspect-[16/8]" sizes="320px" /> : <CoverFallback className="aspect-[16/8]" />}
        <div className="absolute left-2 top-2">
          <TypeBadge type={r.type} restricted={r.access === "restricted"} />
        </div>
      </div>
      <div className="p-3.5">
        <h3 className="line-clamp-2 text-[14px] font-medium leading-snug text-ice">{r.title}</h3>
        <p className="mono mt-2 truncate text-[11px] text-mist">{r.authors.join(", ")}</p>
        <p className="mono mt-0.5 text-[11px] text-mist">{formatDate(r.date)}</p>
      </div>
    </button>
  );
}

function Drawer({
  r,
  history,
  onClose,
  onAct,
}: {
  r: Resource;
  history: ReturnType<typeof usePolaris>["history"];
  onClose: () => void;
  onAct: (id: string, to: ResourceStatus, note?: string) => boolean;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const exp = r.expeditionId ? expeditionById(r.expeditionId) : undefined;
  const actions = transitions[r.status];

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    el.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return onClose();
      if (e.key !== "Tab") return;
      const f = Array.from(el.querySelectorAll<HTMLElement>("a[href],button:not([disabled]),textarea,input,select,[tabindex]:not([tabindex='-1'])"));
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === el)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const run = (to: ResourceStatus, n?: string) => {
    onAct(r.id, to, n);
    setAsking(false);
    setNote("");
    setErr("");
  };

  return (
    <div className="fixed inset-0 z-[70]">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="absolute inset-0 bg-night/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        tabIndex={-1}
        data-lenis-prevent
        initial={reduce ? { opacity: 0 } : { x: "100%" }}
        animate={reduce ? { opacity: 1 } : { x: 0 }}
        exit={reduce ? { opacity: 0 } : { x: "100%" }}
        transition={{ duration: 0.38, ease: [0.32, 0.72, 0, 1] }}
        className="absolute inset-y-0 right-0 flex w-full max-w-[520px] flex-col overflow-y-auto border-l border-line-strong bg-deep shadow-2xl focus:outline-none"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-deep/90 px-5 py-3 backdrop-blur">
          <div className="flex items-center gap-2">
            <TypeBadge type={r.type} restricted={r.access === "restricted"} />
            <motion.div key={r.status} initial={reduce ? false : { scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 20 }}>
              <StatusChip status={r.status} />
            </motion.div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close details" className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line text-ice transition-[transform,background-color] hover:bg-white/5 active:scale-[0.94]">
            <X size={18} aria-hidden />
          </button>
        </div>

        <div className="space-y-8 p-5 pb-10">
          {r.cover && <Photo base={r.cover} alt="" className="aspect-[16/8] rounded-[var(--radius)]" sizes="520px" />}
          <div>
            <h2 id="drawer-title" className="display text-3xl leading-tight text-ice">{r.title}</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-frost">{r.summary}</p>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-4 text-[14px]">
            {[
              ["Authors", r.authors.join(", ")],
              ["Submitted", formatDate(r.date)],
              ["Expedition", exp ? `${exp.code} · ${exp.season}` : "Not linked"],
              ["Access", r.access === "open" ? "Open" : "Restricted"],
              ["Details", detail(r)],
              ["Tags", r.tags.join(", ")],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="mono text-[11px] uppercase tracking-[0.1em] text-mist">{k}</dt>
                <dd className="mt-1 text-ice">{v}</dd>
              </div>
            ))}
          </dl>

          <section aria-labelledby="sd">
            <h3 id="sd" className="eyebrow">Lifecycle state</h3>
            <div className="mt-3 rounded-[var(--radius)] border border-line bg-night/50 p-3">
              <StateDiagram current={r.status} />
            </div>
          </section>

          <section aria-labelledby="act">
            <h3 id="act" className="eyebrow">Actions</h3>
            {actions.length === 0 ? (
              <p className="mt-3 text-[14px] text-mist">This resource is archived. No further actions.</p>
            ) : (
              <div className="mt-3 space-y-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  {actions.map((a) => {
                    const needsNote = a.to === "revision";
                    return (
                      <Button
                        key={a.to}
                        variant={needsNote ? "ghost" : "primary"}
                        className={needsNote ? "border-ember/50 text-ember hover:border-ember" : undefined}
                        onClick={() => (needsNote ? setAsking((v) => !v) : run(a.to))}
                        aria-expanded={needsNote ? asking : undefined}
                      >
                        {a.action}
                      </Button>
                    );
                  })}
                </div>
                <AnimatePresence initial={false}>
                  {asking && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.22, ease }}
                    >
                      <label htmlFor="note" className="mb-2 block text-sm font-medium text-ice">
                        What should the researcher change?
                      </label>
                      <textarea
                        id="note"
                        rows={3}
                        value={note}
                        onChange={(e) => {
                          setNote(e.target.value);
                          setErr("");
                        }}
                        aria-invalid={!!err}
                        className="w-full rounded-[var(--radius)] border border-line bg-panel p-3 text-[15px] text-ice placeholder:text-mist focus:border-glacier/70 focus:outline-none"
                        placeholder="Name the section, figure or field and what is missing."
                      />
                      {err && <p role="alert" className="mt-2 text-[13px] text-ember">{err}</p>}
                      <Button
                        className="mt-3 w-full sm:w-auto"
                        onClick={() => (note.trim().length < 5 ? setErr("Add a note of at least 5 characters so the researcher knows what to fix.") : run("revision", note.trim()))}
                      >
                        Send change request
                      </Button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </section>

          <section aria-labelledby="hist">
            <h3 id="hist" className="eyebrow">Review history</h3>
            {history.length === 0 ? (
              <p className="mt-3 text-[14px] text-mist">No review events yet.</p>
            ) : (
              <ol className="relative mt-4 space-y-5 border-l border-line-strong pl-5">
                <AnimatePresence initial={false}>
                  {history.map((h) => (
                    <motion.li
                      key={h.at + h.to}
                      layout={!reduce}
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, ease }}
                      className="relative"
                    >
                      <span aria-hidden className="absolute -left-[25px] top-1.5 h-2 w-2 rounded-full bg-glacier ring-4 ring-deep" />
                      <p className="text-[14px] text-ice">
                        {statusLabel[h.from]} <span className="text-mist">→</span> {statusLabel[h.to]}
                      </p>
                      <p className="mono mt-0.5 text-[11px] text-mist">
                        {h.by} · {new Date(h.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                      </p>
                      {h.note && <p className="mt-2 rounded-[var(--radius-sm)] border border-line bg-panel p-3 text-[13px] leading-relaxed text-frost">{h.note}</p>}
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ol>
            )}
          </section>
        </div>
      </motion.div>
    </div>
  );
}

function detail(r: Resource) {
  switch (r.type) {
    case "report":
      return `${r.pages} pages`;
    case "dataset":
      return `${r.format} · ${r.variables.length} variables`;
    case "publication":
      return r.journal + (r.volume ? ` ${r.volume}` : "");
    default:
      return `${r.kind}${r.durationSec ? ` · ${r.durationSec}s` : ""} · ${r.credit}`;
  }
}
