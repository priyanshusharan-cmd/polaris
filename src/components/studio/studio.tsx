"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Button, Choices, Loading } from "@/components/ui";
import { Field } from "@/components/workflow/fields";
import { photo } from "@/data/photos";
import { coverOf } from "@/components/archive/shared";
import { LIVE } from "@/lib/api";
import { BASE, SITE_URL } from "@/lib/base";
import { layers } from "@/lib/strata";
import { usePolaris } from "@/lib/store";
import type { Channel, OutreachPost, PostStatus } from "@/lib/types";
import { channelMeta, extractHashtags, generatePost, resourceLink, tones } from "./generate";
import { articleHtml, cardSize, drawCard } from "./card";
import { PostPreview } from "./previews";

const channels = (Object.keys(channelMeta) as Channel[]).map((id) => ({ id, label: channelMeta[id].label }));
const stateName: Record<PostStatus, string> = { draft: "Draft", scheduled: "Scheduled", posted: "Posted", failed: "Cancelled" };
const pad = (n: number) => String(n).padStart(2, "0");
function tomorrow() {
  const d = new Date(Date.now() + 86_400_000);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T10:00`;
}
const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export function Studio() {
  const { ready } = usePolaris();
  return ready ? <Desk /> : <Loading />;
}

function Desk() {
  const { resources, posts, role, addPost, updatePost, setRole } = usePolaris();
  const params = useSearchParams();
  const reduce = useReducedMotion();
  const published = useMemo(() => resources.filter((r) => r.status === "published"), [resources]);
  const [picked, setPicked] = useState(params.get("resource"));
  const [channel, setChannel] = useState<Channel>("instagram");
  const [tone, setTone] = useState<(typeof tones)[number]>("Informative");
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [typed, setTyped] = useState<number | null>(null);
  const [at, setAt] = useState(tomorrow);
  const [say, setSay] = useState("");
  const [err, setErr] = useState("");
  const raf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const r = published.find((x) => x.id === picked) ?? published[0];
  const key = `${r?.id}|${channel}|${tone}`;
  const draft = (t = tone, c = channel) => (r ? edits[`${r.id}|${c}|${t}`] ?? generatePost(r, c, tones.indexOf(t)) : "");
  const full = draft();
  const limit = channelMeta[channel].limit;
  const over = !!limit && full.length > limit;

  // a new voice is written out rather than swapped in
  const write = (text: string) => {
    cancelAnimationFrame(raf.current);
    if (reduce) return setTyped(null);
    const t0 = performance.now(), dur = Math.min(700, 220 + text.length);
    const step = (now: number) => {
      const p = (now - t0) / dur;
      if (p >= 1) return setTyped(null);
      setTyped(Math.floor(p * text.length));
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  };

  const save = async (status: "draft" | "scheduled") => {
    if (!r) return;
    const post: OutreachPost = {
      id: `post-${Date.now()}`, resourceId: r.id, channel, text: full, hashtags: extractHashtags(full), status,
      scheduledFor: status === "scheduled" ? new Date(at).toISOString() : undefined, createdAt: new Date().toISOString(),
    };
    const problem = await addPost(post);
    setErr(problem ?? "");
    setSay(problem ? "" : status === "draft" ? "Draft saved below." : `Scheduled for ${when(post.scheduledFor!)}.`);
  };

  const copy = (what: string, value: string) => navigator.clipboard.writeText(value).then(() => (setErr(""), setSay(`${what} copied.`)), () => setErr("It could not be copied. Select the text and copy it by hand."));
  const picture = async () => {
    if (!r) return;
    try {
      const el = await drawCard(r, channel);
      const blob = await new Promise<Blob | null>((ok) => el.toBlob(ok, "image/png"));
      if (!blob) throw new Error("The picture could not be made.");
      const url = URL.createObjectURL(blob);
      Object.assign(document.createElement("a"), { href: url, download: `polaris-${channel}.png` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      setErr("");
      setSay("Picture saved.");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "The picture could not be made.");
    }
  };

  if (!r) return <p className="wrap pt-16 text-[19px] text-ink-2">Nothing is published yet, so there is nothing to share.</p>;

  return (
    <div className="wrap pt-12">
      <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)]">
        <div className="grid min-w-0 content-start gap-7">
          <Field label="Record to share">
            {(p) => (
              <select id={p.id} className="field" value={r.id} onChange={(e) => setPicked(e.target.value)}>
                {layers.map((l) => {
                  const here = published.filter((x) => x.stratum === l.id);
                  return here.length > 0 && <optgroup key={l.id} label={l.name}>{here.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</optgroup>;
                })}
              </select>
            )}
          </Field>
          <div><p className="label mb-2">Where it goes</p><Choices label="Channel" value={channel} options={channels} onChange={setChannel} /></div>
          <div><p className="label mb-2">Voice</p><Choices label="Voice" value={tone} options={tones.map((t) => ({ id: t, label: t }))} onChange={(t) => (setTone(t), write(draft(t)))} /></div>
          <Field label="Post" aside={limit ? `${full.length} of ${limit}` : `${full.length}`} error={over ? `${full.length - limit!} characters too long for ${channelMeta[channel].label}.` : undefined}>
            {(p) => <textarea {...p} rows={12} className="field !leading-[1.5]" readOnly={typed !== null} value={typed === null ? full : full.slice(0, typed)} onChange={(e) => setEdits((s) => ({ ...s, [key]: e.target.value }))} />}
          </Field>
          <div className="flex flex-wrap gap-2.5">
            <Button variant="ghost" onClick={() => void copy("Text", full)}>Copy text</Button>
            {channel === "website" && <Button variant="ghost" onClick={() => void copy("Web page code", articleHtml(r, full, `https://${resourceLink(r)}`, SITE_URL + photo(coverOf(r), 960).replace(/^.*?(?=\/img\/)/, "")))}>Copy as HTML</Button>}
            <Button variant="ghost" onClick={() => void picture()}>Save picture, {cardSize[channel].join(" × ")}</Button>
          </div>
          {role === "admin" ? (
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-full sm:w-auto"><Field label="Post it at">{(p) => <input {...p} type="datetime-local" className="field" value={at} onChange={(e) => setAt(e.target.value)} />}</Field></div>
              <Button disabled={over || !at} onClick={() => void save("scheduled")}>Schedule</Button>
              <Button variant="ghost" disabled={over} onClick={() => void save("draft")}>Save draft</Button>
            </div>
          ) : (
            <div>
              <p className="max-w-[50ch] text-ink-2">Anyone can try the wording. Saving and scheduling is for admins.</p>
              {LIVE ? role === "visitor" && <Button className="mt-4" href="/signin/">Sign in</Button> : <Button className="mt-4" onClick={() => setRole("admin")}>Continue as an admin</Button>}
            </div>
          )}
          <p role="status" className="-mt-3 min-h-6 font-medium text-green">{say}</p>
          {err && <p role="alert" className="-mt-6 font-medium text-red">{err}</p>}
        </div>
        <div className="min-w-0">
          <div className="lg:sticky lg:top-[150px]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={channel + r.id} initial={reduce ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
                <PostPreview channel={channel} text={typed === null ? full : full.slice(0, typed)} r={r} />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      <section className="mt-20" aria-labelledby="queue">
        <h2 id="queue" className="display text-[clamp(30px,3.4vw,50px)]">Lined up</h2>
        {posts.length === 0 ? (
          <p className="mt-3 text-ink-2">No posts yet. Drafts and scheduled posts are listed here.</p>
        ) : (
          <ul className="mt-6 border-t-[1.5px] border-line">
            {posts.map((p) => (
              <li key={p.id} className="grid items-center gap-x-8 gap-y-1 border-b-[1.5px] border-line py-4 md:grid-cols-[110px_minmax(0,1fr)_190px_auto]">
                <span className="label">{channelMeta[p.channel].label}</span>
                <span className="truncate text-ink-2">{resources.find((x) => x.id === p.resourceId)?.title ?? "A record that is no longer here"}</span>
                <span className="text-ink-2">{p.status === "scheduled" && p.scheduledFor ? when(p.scheduledFor) : stateName[p.status]}</span>
                <span className="flex min-h-11 items-center justify-end">
                  {role === "admin" && p.status !== "posted" && <Button variant="quiet" onClick={async () => setErr((await updatePost(p.id, { status: "posted" })) ?? "")}>Mark as posted</Button>}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-5 max-w-[60ch] text-ink-3">Polaris prepares and times the posts. It is not connected to any social account, so a person still presses send. Websites can also take new records by themselves from the <a className="underline" href={`${BASE}/feed.xml`}>RSS</a> or <a className="underline" href={`${BASE}/feed.json`}>JSON</a> feed.</p>
      </section>
    </div>
  );
}
