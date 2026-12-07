"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import clsx from "clsx";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CalendarClock, Globe, Instagram, Linkedin, Loader2, RefreshCw, Search, Send, Twitter, Youtube, Check } from "lucide-react";
import { Button, Photo } from "@/components/ui";
import { CoverFallback } from "@/components/workflow/resource-card";
import { GatePanel } from "@/components/workflow/gate";
import { usePolaris } from "@/lib/store";
import type { Channel, OutreachPost, PostStatus } from "@/lib/types";
import { channelMeta, extractHashtags, generatePost, tones } from "./generate";
import { PostPreview } from "./previews";

const ease = [0.22, 1, 0.36, 1] as const;

export const channelIcon: Record<Channel, typeof Globe> = { instagram: Instagram, x: Twitter, linkedin: Linkedin, youtube: Youtube, website: Globe };
const channels = Object.keys(channelMeta) as Channel[];

const pill: Record<PostStatus, string> = {
  draft: "text-mist border-line-strong",
  scheduled: "text-sun border-sun/40",
  posted: "text-aurora border-aurora/40",
  failed: "text-ember border-ember/40",
};

function tomorrow10() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(10, 0, 0, 0);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function Studio() {
  const { ready } = usePolaris();
  if (!ready) return <div className="wrap pb-24"><div className="h-96 animate-pulse rounded-[var(--radius-lg)] bg-panel/40" /></div>;
  return <StudioInner />;
}

function StudioInner() {
  const { resources, posts, role, addPost, updatePost } = usePolaris();
  const reduce = useReducedMotion();
  const rv = (delay: number) => ({
    initial: reduce ? false : { opacity: 0, y: 28 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.15 },
    transition: { duration: 0.9, delay, ease },
  } as const);
  const params = useSearchParams();
  const published = useMemo(() => resources.filter((r) => r.status === "published"), [resources]);
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [channel, setChannel] = useState<Channel>("instagram");
  const [tone, setTone] = useState(0);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [typed, setTyped] = useState<number | null>(null);
  const [when, setWhen] = useState(tomorrow10);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState("");
  const raf = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => {
    cancelAnimationFrame(raf.current);
    clearTimeout(timer.current);
  }, []);

  const fromUrl = params.get("resource");
  const id = picked ?? (published.some((r) => r.id === fromUrl) ? fromUrl : published[0]?.id);
  const r = published.find((x) => x.id === id);
  const key = `${id}|${channel}|${tone}`;
  const generated = r ? generatePost(r, channel, tone) : "";
  const full = drafts[key] ?? generated;
  const shown = typed === null ? full : full.slice(0, typed);
  const meta = channelMeta[channel];
  const over = meta.limit ? full.length > meta.limit : false;

  const list = published.filter((x) => (x.title + x.tags.join(" ")).toLowerCase().includes(q.trim().toLowerCase()));

  const regenerate = () => {
    const nextTone = (tone + 1) % 3;
    setTone(nextTone);
    if (!r || reduce) return;
    const target = drafts[`${id}|${channel}|${nextTone}`] ?? generatePost(r, channel, nextTone);
    cancelAnimationFrame(raf.current);
    const t0 = performance.now();
    const dur = Math.min(900, 250 + target.length * 2);
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      if (p >= 1) return setTyped(null);
      setTyped(Math.floor(p * target.length));
      raf.current = requestAnimationFrame(step);
    };
    setTyped(0);
    raf.current = requestAnimationFrame(step);
  };

  const mk = (status: PostStatus): OutreachPost | undefined =>
    r && {
      id: `p-${Date.now()}`,
      resourceId: r.id,
      channel,
      text: full,
      hashtags: extractHashtags(full),
      status,
      scheduledFor: status === "scheduled" ? new Date(when).toISOString() : undefined,
      createdAt: new Date().toISOString(),
    };

  const schedule = () => {
    const p = mk("scheduled");
    if (!p) return;
    addPost(p);
    setFlash(`Scheduled for ${new Date(when).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} on ${meta.label}.`);
  };
  const publishNow = () => {
    const p = mk("posted");
    if (!p) return;
    setBusy(true);
    timer.current = setTimeout(() => {
      addPost(p);
      setBusy(false);
      setFlash(`Posted to ${meta.label}.`);
    }, 1200);
  };

  if (!r)
    return (
      <div className="wrap pb-24">
        <p className="rounded-[var(--radius-lg)] border border-line bg-panel/60 p-8 text-frost">No published resources yet. Publish one from the review queue first.</p>
      </div>
    );

  return (
    <div className="wrap pb-24">
      <div className="grid gap-6 xl:grid-cols-[300px_minmax(0,1fr)_400px]">
        {/* picker */}
        <motion.section aria-labelledby="pick" className="min-w-0" {...rv(0)}>
          <h2 id="pick" className="eyebrow">Pick a resource</h2>
          <div className="relative mt-3">
            <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-mist" aria-hidden />
            <label htmlFor="rq" className="sr-only">Search published resources</label>
            <input id="rq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search published resources" className="min-h-11 w-full rounded-[var(--radius)] border border-line bg-deep pl-10 pr-4 text-[15px] text-ice placeholder:text-mist focus:border-glacier/70 focus:outline-none" />
          </div>
          <ul className="mt-3 max-h-[420px] space-y-2 overflow-y-auto pr-1 xl:max-h-[620px]" data-lenis-prevent>
            {list.map((x) => {
              const on = x.id === id;
              return (
                <li key={x.id}>
                  <button type="button" aria-pressed={on} onClick={() => { setPicked(x.id); setTyped(null); }} className={clsx("relative flex min-h-16 w-full items-center gap-3 rounded-[var(--radius)] border p-2 text-left transition-[border-color,background-color,transform] duration-200 active:scale-[0.98]", on ? "border-glacier/60 bg-glacier/10" : "border-line bg-panel/50 hover:border-line-strong")}>
                    <span className="h-12 w-12 shrink-0 overflow-hidden rounded-[var(--radius-sm)]">
                      {x.cover ? <Photo base={x.cover} alt="" className="h-12 w-12" sizes="48px" /> : <CoverFallback className="h-12 w-12" />}
                    </span>
                    <span className="min-w-0">
                      <span className="line-clamp-2 text-[13px] leading-snug text-ice">{x.title}</span>
                      <span className="tabular text-xs text-mist">{x.type}</span>
                    </span>
                  </button>
                </li>
              );
            })}
            {list.length === 0 && <li className="p-4 text-[14px] text-mist">No match for that search.</li>}
          </ul>
        </motion.section>

        {/* editor */}
        <motion.section aria-labelledby="ed" className="min-w-0" {...rv(0.1)}>
          <h2 id="ed" className="eyebrow">Write the post</h2>
          <div role="tablist" aria-label="Channel" className="mt-3 flex gap-1 overflow-x-auto rounded-full border border-line bg-night/60 p-1">
            {channels.map((c) => {
              const Icon = channelIcon[c];
              const on = c === channel;
              return (
                <button key={c} role="tab" aria-selected={on} onClick={() => { cancelAnimationFrame(raf.current); setTyped(null); setChannel(c); }} className={clsx("relative inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] transition-colors", on ? "text-night" : "text-frost hover:text-ice")}>
                  {on && <motion.span layoutId="chan-tab" className="absolute inset-0 rounded-full bg-ice" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                  <Icon size={16} className="relative" aria-hidden />
                  <span className="relative">{c === "youtube" ? "YouTube" : channelMeta[c].label}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-4">
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <label htmlFor="post" className="text-sm font-medium text-ice">Post text for {meta.label}, {tones[tone]} tone</label>
              <span className={clsx("tabular text-xs transition-colors", over ? "text-ember" : "text-mist")} aria-live="polite">
                {full.length}{meta.limit ? ` / ${meta.limit}` : ""}
              </span>
            </div>
            <textarea id="post" rows={13} readOnly={typed !== null} value={shown} onChange={(e) => setDrafts((d) => ({ ...d, [key]: e.target.value }))} aria-invalid={over} className={clsx("w-full rounded-[var(--radius)] border bg-deep p-4 text-[15px] leading-relaxed text-ice focus:outline-none", over ? "border-ember/70" : "border-line focus:border-glacier/70")} />
            {over && <p role="alert" className="mt-2 text-[13px] text-ember">{full.length - (meta.limit ?? 0)} characters over the {meta.label} limit.</p>}
            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
              <Button variant="ghost" onClick={regenerate}>
                <motion.span animate={{ rotate: tone * 120 }} transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 200, damping: 18 }} className="inline-flex"><RefreshCw size={15} aria-hidden /></motion.span>
                Regenerate in {tones[(tone + 1) % 3]} tone
              </Button>
              {drafts[key] !== undefined && (
                <Button variant="quiet" onClick={() => setDrafts((d) => { const n = { ...d }; delete n[key]; return n; })}>Discard my edits</Button>
              )}
            </div>
          </div>

          {/* actions */}
          <div className="mt-6 rounded-[var(--radius-lg)] border border-line bg-panel/60 p-4">
            <h3 className="text-sm font-medium text-ice">Send it out</h3>
            {role !== "admin" ? (
              <div className="mt-3"><GatePanel need="admin" compact /></div>
            ) : (
              <div className="mt-3 space-y-4">
                <div>
                  <label htmlFor="when" className="mb-2 block text-sm text-frost">Schedule for</label>
                  <input id="when" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="min-h-11 w-full rounded-[var(--radius)] border border-line bg-deep px-4 text-[15px] text-ice focus:border-glacier/70 focus:outline-none sm:w-auto" />
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Button onClick={schedule} disabled={over || busy || !when}><CalendarClock size={16} aria-hidden /> Schedule post</Button>
                  <Button variant="ghost" onClick={publishNow} disabled={over || busy}>
                    {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Send size={16} aria-hidden />}
                    {busy ? "Publishing…" : "Publish now"}
                  </Button>
                </div>
                <AnimatePresence>
                  {flash && (
                    <motion.p key={flash} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, ease }} role="status" className="flex items-center gap-2 text-[14px] text-aurora">
                      <Check size={15} aria-hidden /> {flash}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        </motion.section>

        {/* preview */}
        <motion.section aria-labelledby="pv" className="min-w-0" {...rv(0.2)}>
          <h2 id="pv" className="eyebrow">Live preview</h2>
          <div className="mt-3 xl:sticky xl:top-24">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={channel + id} initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, ease }}>
                <PostPreview channel={channel} text={shown} r={r} />
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.section>
      </div>

      {/* queue */}
      <motion.section aria-labelledby="qu" className="mt-16" {...rv(0)}>
        <h2 id="qu" className="eyebrow">Post queue</h2>
        <div className="mt-4 overflow-hidden rounded-[var(--radius-lg)] border border-line bg-panel/50">
          <div className="tabular hidden grid-cols-[150px_minmax(0,1fr)_170px_120px_260px] gap-4 border-b border-line px-5 py-3 text-xs text-mist md:grid" aria-hidden>
            <span>Channel</span><span>Resource</span><span>When</span><span>Status</span><span>Actions</span>
          </div>
          {posts.length === 0 ? (
            <p className="p-8 text-center text-[14px] text-mist">No posts yet. Schedule or publish one above.</p>
          ) : (
            <ul>
              <AnimatePresence initial={false}>
                {posts.map((p) => {
                  const Icon = channelIcon[p.channel];
                  const res = resources.find((x) => x.id === p.resourceId);
                  const t = p.scheduledFor ?? p.createdAt;
                  return (
                    <motion.li key={p.id} layout={!reduce} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease }} className="grid gap-3 border-b border-line px-5 py-4 last:border-b-0 md:grid-cols-[150px_minmax(0,1fr)_170px_120px_260px] md:items-center md:gap-4">
                      <span className="flex items-center gap-2 text-[14px] text-ice"><Icon size={17} className="text-glacier" aria-hidden />{channelMeta[p.channel].label.replace(" community post", "")}</span>
                      <span className="truncate text-[14px] text-frost">{res?.title ?? p.resourceId}</span>
                      <span className="tabular text-xs text-mist">{new Date(t).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                      <span><span className={clsx("tabular inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs", pill[p.status])}><span className="h-1.5 w-1.5 rounded-full bg-current" />{p.status}</span></span>
                      <span className="flex flex-wrap gap-2">
                        {p.status === "scheduled" && role === "admin" ? (
                          <>
                            <Button variant="ghost" onClick={() => updatePost(p.id, { status: "posted" })}>Mark as posted</Button>
                            <Button variant="quiet" onClick={() => updatePost(p.id, { status: "failed" })}>Cancel post</Button>
                          </>
                        ) : (
                          <span className="text-xs text-mist">{p.status === "scheduled" ? "Admin only" : "No actions"}</span>
                        )}
                      </span>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          )}
        </div>
      </motion.section>
    </div>
  );
}
