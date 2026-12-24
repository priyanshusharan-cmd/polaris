"use client";

import { useMemo, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { activityNames, coverOf, formatSpan } from "@/components/archive/shared";
import { Dialog } from "@/components/dialog";
import { StatusMark } from "@/components/status-mark";
import { Button, formatDate, Kind, Photo, StatusChip } from "@/components/ui";
import { expeditionById } from "@/data/expeditions";
import { LIVE } from "@/lib/api";
import { formatHeight, layerOf } from "@/lib/strata";
import { usePolaris } from "@/lib/store";
import type { Resource, ResourceStatus } from "@/lib/types";
import { statusLabel, transitions } from "@/lib/workflow";
import { Field } from "./fields";
import { Lifecycle } from "./lifecycle";
import { People } from "./people";

const columns: ResourceStatus[] = ["submitted", "under_review", "revision", "approved", "published"];

export function ReviewBoard() {
  const { resources, reset } = usePolaris();
  const reduce = useReducedMotion();
  const [openId, setOpenId] = useState<string | null>(null);
  const [sure, setSure] = useState(false);
  const open = resources.find((r) => r.id === openId);
  const groups = useMemo(
    () =>
      columns.map((status) => {
        const all = resources.filter((r) => r.status === status).sort((a, b) => b.date.localeCompare(a.date));
        return { status, total: all.length, list: status === "published" ? all.slice(0, 3) : all };
      }),
    [resources],
  );

  return (
    <div className="wrap pt-10">
      <LayoutGroup>
        <div className="grid gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {groups.map((g) => (
            <section key={g.status} aria-labelledby={`c-${g.status}`} className="min-w-0">
              <h2 id={`c-${g.status}`} className="flex items-center gap-2.5 border-b-[1.5px] border-line-strong pb-3">
                <StatusMark status={g.status} />
                <span className="label">{g.status === "published" ? "Just published" : statusLabel[g.status]}</span>
                <span className="tabular ml-auto text-ink-3">{g.total}</span>
              </h2>
              <ul>
                {g.list.map((r) => (
                  <motion.li key={r.id} layout={!reduce} layoutId={reduce ? undefined : `card-${r.id}`} transition={{ type: "spring", duration: 0.6, bounce: 0.12 }} className="border-b-[1.5px] border-line">
                    <button type="button" onClick={() => setOpenId(r.id)} className="group block w-full py-4 text-left">
                      <Photo base={coverOf(r)} ratio={16 / 9} sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 420px" />
                      <span className="label mt-3 block text-[18px] leading-[1.18] [overflow-wrap:anywhere]"><span className="hang-title group-hover:!bg-[length:100%_1.5px]">{r.title}</span></span>
                      <span className="mt-1 block text-[16px] text-ink-3"><Kind r={r} />, {formatHeight(r.heightM)}</span>
                    </button>
                  </motion.li>
                ))}
                {g.list.length === 0 && <li className="py-5 text-ink-3">Nothing waiting</li>}
              </ul>
            </section>
          ))}
        </div>
      </LayoutGroup>

      <Requests />
      {LIVE && <People />}

      {!LIVE && (
        <div className="mt-20 flex min-h-12 flex-wrap items-center gap-3 border-t-[1.5px] border-line pt-6">
          {sure ? (
            <>
              <p className="mr-2">Remove everything you added to this demo?</p>
              <Button variant="ghost" onClick={() => (reset(), setSure(false))}>Remove it</Button>
              <Button variant="quiet" onClick={() => setSure(false)}>Keep it</Button>
            </>
          ) : (
            <Button variant="quiet" className="-ml-2.5" onClick={() => setSure(true)}>Start the demo over</Button>
          )}
        </div>
      )}
      {open && <Sheet r={open} onClose={() => setOpenId(null)} />}
    </div>
  );
}

function details(r: Resource): string {
  if (r.type === "report") return `${r.pages} pages`;
  if (r.type === "dataset") return `${r.format}: ${r.variables.join(", ")}`;
  if (r.type === "publication") return [r.journal, r.volume].filter(Boolean).join(" ");
  if (r.type === "activity") return `${activityNames[r.kind]}, ${formatSpan(r.date, r.endDate)}, ${r.place}`;
  return r.credit;
}

function Sheet({ r, onClose }: { r: Resource; onClose: () => void }) {
  const { transition, history, mine } = usePolaris();
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const area = useRef<HTMLDivElement>(null);
  const exp = r.expeditionId ? expeditionById(r.expeditionId) : undefined;
  const log = history.filter((h) => h.resourceId === r.id);
  const own = LIVE && mine.has(r.id);
  // an admin moves records along; only their author can send them back in
  const actions = transitions[r.status].filter((a) => a.to !== "submitted");

  const act = async (to: ResourceStatus) => {
    if (to === "revision" && !asking) {
      setAsking(true);
      setTimeout(() => area.current?.querySelector("textarea")?.focus(), 30);
      return;
    }
    if (to === "revision" && note.trim().length < 5) return setErr("Say what is missing, so they can fix it.");
    setBusy(true);
    const problem = await transition(r.id, to, to === "revision" ? note.trim() : undefined);
    setBusy(false);
    setErr(problem ?? "");
    if (!problem) {
      setAsking(false);
      setNote("");
    }
  };

  return (
    <Dialog side label={r.title} onClose={onClose}>
      <StatusChip status={r.status} />
      <h2 className="display mt-3 pr-8 text-[clamp(28px,3vw,40px)] !leading-none [overflow-wrap:anywhere]">{r.title}</h2>
      <p className="mt-4 text-[18px] text-ink-2">{r.summary}</p>
      <Photo base={coverOf(r)} className="mt-6" ratio={2} sizes="560px" />
      <dl className="mt-6 grid grid-cols-[110px_minmax(0,1fr)] gap-x-5 gap-y-2.5">
        {[
          ["Type", <Kind key="k" r={r} />],
          ["Authors", r.authors.join(", ")],
          ["Collected", `${formatHeight(r.heightM)}, ${layerOf(r.stratum).where}`],
          ["Expedition", exp ? exp.name : "Not linked"],
          ["Details", details(r)],
          ["Tags", r.tags.join(", ")],
        ].map(([k, v]) => (
          <div key={String(k)} className="contents">
            <dt className="text-ink-3">{k}</dt>
            <dd className="[overflow-wrap:anywhere]">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8" ref={area}>
        {own ? (
          <p className="text-ink-2">You added this record, so another admin has to review it.</p>
        ) : actions.length ? (
          <>
            {asking && (
              <div className="rise mb-4">
                <Field label="What should change?" error={err || undefined}>
                  {(p) => <textarea {...p} rows={3} className="field" maxLength={1000} value={note} onChange={(e) => (setNote(e.target.value), setErr(""))} />}
                </Field>
              </div>
            )}
            <div className="flex flex-wrap gap-2.5">
              {(asking ? actions.filter((a) => a.to === "revision") : actions).map((a, i) => (
                <Button key={a.to} variant={i === 0 ? "primary" : "ghost"} disabled={busy} onClick={() => void act(a.to)}>{asking ? "Send it back" : a.action}</Button>
              ))}
              {asking && <Button variant="quiet" onClick={() => (setAsking(false), setErr(""))}>Never mind</Button>}
            </div>
            {err && !asking && <p role="alert" className="mt-3 font-medium text-red">{err}</p>}
          </>
        ) : (
          <p className="text-ink-2">{r.status === "revision" ? "Waiting for the researcher to send it back in." : "Archived. There is nothing more to do."}</p>
        )}
      </div>

      <div className="mt-10 grid gap-8 sm:grid-cols-2">
        <div>
          <h3 className="label mb-3 text-[19px]">Progress</h3>
          <Lifecycle current={r.status} />
        </div>
        <div>
          <h3 className="label mb-3 text-[19px]">History</h3>
          {log.length === 0 && <p className="text-ink-3">No decisions yet.</p>}
          <ol className="grid gap-4">
            <AnimatePresence initial={false}>
              {log.map((h) => (
                <motion.li key={h.at + h.to} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
                  <p className="font-medium">{statusLabel[h.to]}</p>
                  <p className="text-ink-3">{h.by}, {new Date(h.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</p>
                  {h.note && <p className="mt-1 text-ink-2 [overflow-wrap:anywhere]">“{h.note}”</p>}
                </motion.li>
              ))}
            </AnimatePresence>
          </ol>
        </div>
      </div>
    </Dialog>
  );
}

function Requests() {
  const { requests, decide } = usePolaris();
  const [err, setErr] = useState("");
  const words = { pending: "Waiting", approved: "Approved", denied: "Turned down" };
  return (
    <section className="mt-20" aria-labelledby="req">
      <h2 id="req" className="display text-[clamp(30px,3.4vw,50px)]">Access requests</h2>
      {requests.length === 0 ? (
        <p className="mt-3 max-w-[52ch] text-ink-2">Nobody is waiting. When a visitor asks for a restricted file, their request appears here.</p>
      ) : (
        <ul className="mt-6 border-t-[1.5px] border-line">
          {requests.map((q) => (
            <li key={q.id} className="grid gap-x-10 gap-y-3 border-b-[1.5px] border-line py-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto] md:items-start">
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <p className="label">{q.name}</p>
                <p className="text-ink-3">{q.affiliation}</p>
                <p className="text-ink-3">{q.email}</p>
              </div>
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <p className="font-medium">{q.resourceTitle}</p>
                <p className="mt-1 text-ink-2">{q.purpose}</p>
                <p className="mt-1 text-ink-3">{formatDate(q.createdAt)}</p>
              </div>
              {q.decision === "pending" ? (
                <div className="flex gap-2">
                  <Button onClick={async () => setErr((await decide(q.id, "approved")) ?? "")}>Approve</Button>
                  <Button variant="ghost" onClick={async () => setErr((await decide(q.id, "denied")) ?? "")}>Turn down</Button>
                </div>
              ) : (
                <p className={q.decision === "approved" ? "font-medium text-green" : "font-medium text-red"}>{words[q.decision]}</p>
              )}
            </li>
          ))}
        </ul>
      )}
      {err && <p role="alert" className="mt-3 font-medium text-red">{err}</p>}
    </section>
  );
}
