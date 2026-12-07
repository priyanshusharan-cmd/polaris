"use client";

import { useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { animate, motion, useReducedMotion } from "motion/react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { expeditionById } from "@/data/expeditions";
import { usePolaris } from "@/lib/store";
import type { Channel, PostStatus, Region, ResourceType } from "@/lib/types";
import { channelMeta } from "@/components/studio/generate";
import { channelIcon } from "@/components/studio/studio";

const ease = [0.22, 1, 0.36, 1] as const;
const C = { glacier: "#7fd8ea", aurora: "#5cf2b0", sun: "#ffd166", ember: "#ff8a5c", mist: "#6d8798" };
const typeColor: Record<ResourceType, string> = { report: C.glacier, dataset: C.aurora, publication: C.sun, media: C.ember };
const typeName: Record<ResourceType, string> = { report: "Reports", dataset: "Datasets", publication: "Publications", media: "Media" };
const regionName: Record<Region | "none", string> = { antarctic: "Antarctic", arctic: "Arctic", himalaya: "Himalaya", "southern-ocean": "Southern Ocean", none: "Multi-region" };
const regionColor: Record<Region | "none", string> = { antarctic: C.glacier, arctic: C.aurora, himalaya: C.sun, "southern-ocean": C.ember, none: C.mist };
const tick = { fill: "#6d8798", fontSize: 11, fontFamily: "var(--font-mono-face), ui-monospace, monospace" };
const MONTHS = ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
const nf = (n: number) => n.toLocaleString("en-IN");

function series(total: number, phase: number) {
  const w = MONTHS.map((_, i) => 0.55 + i * 0.075 + 0.2 * Math.sin(i * 1.15 + phase) + (i === 4 ? 0.22 : 0) + (i === 9 ? 0.15 : 0));
  const sum = w.reduce((a, b) => a + b, 0);
  return w.map((x) => Math.round((x / sum) * total));
}

function CountUp({ to, suffix = "" }: { to: number; suffix?: string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce) {
      el.textContent = nf(to) + suffix;
      return;
    }
    const c = animate(0, to, { duration: 1.4, ease, onUpdate: (v) => (el.textContent = nf(Math.round(v)) + suffix) });
    return () => c.stop();
  }, [to, suffix, reduce]);
  return <span ref={ref}>0{suffix}</span>;
}

function Panel({ title, id, children, className }: { title: string; id: string; children: React.ReactNode; className?: string }) {
  return (
    <motion.section
      aria-labelledby={id}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease }}
      className={"min-w-0 rounded-[var(--radius-lg)] border border-line bg-panel/60 p-5 md:p-6 " + (className ?? "")}
    >
      <h2 id={id} className="text-[17px] font-medium text-ice">{title}</h2>
      {children}
    </motion.section>
  );
}

function Tip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color?: string; fill?: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-[var(--radius)] border border-line-strong bg-night/95 px-3 py-2 shadow-xl backdrop-blur">
      {label && <p className="mono mb-1 text-[11px] text-mist">{label}</p>}
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2 text-[13px] text-ice">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color ?? p.fill }} aria-hidden />
          {p.name}
          <span className="mono ml-auto pl-4 text-frost">{nf(p.value)}</span>
        </p>
      ))}
    </div>
  );
}

function Legend({ items }: { items: { label: string; color: string; value?: string }[] }) {
  return (
    <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-2 text-[13px] text-frost">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: i.color }} aria-hidden />
          {i.label}
          {i.value && <span className="mono text-mist">{i.value}</span>}
        </li>
      ))}
    </ul>
  );
}

function SrTable({ caption, head, rows }: { caption: string; head: string[]; rows: (string | number)[][] }) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
    </table>
  );
}

export function Analytics() {
  const { resources, posts, ready } = usePolaris();
  const reduce = useReducedMotion();
  const pub = useMemo(() => resources.filter((r) => r.status === "published"), [resources]);
  const views = pub.reduce((a, r) => a + r.views, 0);
  const downloads = pub.reduce((a, r) => a + r.downloads, 0);
  const openShare = pub.length ? Math.round((pub.filter((r) => r.access === "open").length / pub.length) * 100) : 0;

  const monthly = useMemo(() => {
    const v = series(views, 0);
    const d = series(downloads, 1.4);
    return MONTHS.map((m, i) => ({ month: `${m} ${i === 0 ? "25" : "26"}`, Views: v[i], Downloads: d[i] }));
  }, [views, downloads]);

  const byType = (Object.keys(typeName) as ResourceType[]).map((t) => ({ key: t, name: typeName[t], Downloads: pub.filter((r) => r.type === t).reduce((a, r) => a + r.downloads, 0) }));
  const regions = useMemo(() => {
    const m = new Map<Region | "none", number>();
    pub.forEach((r) => {
      const k = (r.expeditionId ? expeditionById(r.expeditionId)?.region : undefined) ?? "none";
      m.set(k, (m.get(k) ?? 0) + 1);
    });
    return Array.from(m, ([k, v]) => ({ key: k, name: regionName[k], value: v })).sort((a, b) => b.value - a.value);
  }, [pub]);
  const top = [...pub].sort((a, b) => b.views - a.views).slice(0, 8);
  const maxV = top[0]?.views ?? 1;

  const statuses: PostStatus[] = ["scheduled", "posted", "draft", "failed"];
  const statusColor: Record<PostStatus, string> = { scheduled: C.sun, posted: C.aurora, draft: C.mist, failed: C.ember };
  const chanCounts = (Object.keys(channelMeta) as Channel[]).map((c) => ({ c, n: posts.filter((p) => p.channel === c).length }));
  const maxC = Math.max(1, ...chanCounts.map((x) => x.n));

  if (!ready) return <div className="wrap pb-24"><div className="h-96 animate-pulse rounded-[var(--radius-lg)] bg-panel/40" /></div>;

  return (
    <div className="wrap space-y-6 pb-24">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { l: "Resources published", n: pub.length, s: "" },
          { l: "Total views", n: views, s: "" },
          { l: "Total downloads", n: downloads, s: "" },
          { l: "Open-data share", n: openShare, s: "%" },
        ].map((t, i) => (
          <motion.div key={t.l} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: i * 0.07, ease }} className="rounded-[var(--radius-lg)] border border-line bg-panel/60 p-5">
            <dd className="display text-[clamp(36px,4.5vw,56px)] text-ice"><CountUp to={t.n} suffix={t.s} /></dd>
            <dt className="mt-2 text-sm text-mist">{t.l}</dt>
          </motion.div>
        ))}
      </dl>

      <Panel id="a1" title="Views and downloads, last 12 months">
        <p className="mt-1 text-[13px] text-mist">Dec 2025 to Nov 2026, split from each resource&apos;s running totals.</p>
        <div className="mt-4 h-[300px]" role="img" aria-label="Area chart of monthly views and downloads, December 2025 to November 2026">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthly} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                {[["v", C.glacier], ["d", C.aurora]].map(([id, col]) => (
                  <linearGradient key={id} id={`g-${id}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={col} stopOpacity={0.35} />
                    <stop offset="100%" stopColor={col} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid stroke="rgba(196,228,240,0.08)" vertical={false} />
              <XAxis dataKey="month" tick={tick} tickLine={false} axisLine={{ stroke: "rgba(196,228,240,0.16)" }} interval="preserveStartEnd" minTickGap={16} />
              <YAxis tick={tick} tickLine={false} axisLine={false} width={44} />
              <Tooltip content={<Tip />} cursor={{ stroke: "rgba(196,228,240,0.3)" }} />
              <Area type="monotone" dataKey="Views" stroke={C.glacier} strokeWidth={2} fill="url(#g-v)" isAnimationActive={!reduce} animationDuration={1400} animationEasing="ease-out" activeDot={{ r: 5, stroke: "#050d16", strokeWidth: 2 }} />
              <Area type="monotone" dataKey="Downloads" stroke={C.aurora} strokeWidth={2} fill="url(#g-d)" isAnimationActive={!reduce} animationDuration={1600} animationEasing="ease-out" activeDot={{ r: 5, stroke: "#050d16", strokeWidth: 2 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <Legend items={[{ label: "Views", color: C.glacier }, { label: "Downloads", color: C.aurora }]} />
        <SrTable caption="Monthly views and downloads" head={["Month", "Views", "Downloads"]} rows={monthly.map((m) => [m.month, m.Views, m.Downloads])} />
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel id="a2" title="Downloads by type">
          <div className="mt-4 h-[260px]" role="img" aria-label="Bar chart of downloads by resource type">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byType} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="32%">
                <CartesianGrid stroke="rgba(196,228,240,0.08)" vertical={false} />
                <XAxis dataKey="name" tick={tick} tickLine={false} axisLine={{ stroke: "rgba(196,228,240,0.16)" }} />
                <YAxis tick={tick} tickLine={false} axisLine={false} width={44} />
                <Tooltip content={<Tip />} cursor={{ fill: "rgba(196,228,240,0.05)" }} />
                <Bar dataKey="Downloads" radius={[4, 4, 0, 0]} isAnimationActive={!reduce} animationDuration={1000} animationEasing="ease-out">
                  {byType.map((b) => <Cell key={b.key} fill={typeColor[b.key as ResourceType]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <SrTable caption="Downloads by type" head={["Type", "Downloads"]} rows={byType.map((b) => [b.name, b.Downloads])} />
        </Panel>

        <Panel id="a3" title="Resources by region">
          <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row">
            <div className="relative h-[220px] w-[220px] shrink-0" role="img" aria-label="Donut chart of published resources by region">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip content={<Tip />} />
                  <Pie data={regions} dataKey="value" nameKey="name" innerRadius={68} outerRadius={100} paddingAngle={2} stroke="none" isAnimationActive={!reduce} animationDuration={1100} animationEasing="ease-out" startAngle={90} endAngle={-270}>
                    {regions.map((r) => <Cell key={r.key} fill={regionColor[r.key]} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="display text-4xl text-ice">{pub.length}</span>
                <span className="mono text-[10px] uppercase tracking-[0.1em] text-mist">published</span>
              </div>
            </div>
            <Legend items={regions.map((r) => ({ label: r.name, color: regionColor[r.key], value: String(r.value) }))} />
          </div>
          <SrTable caption="Resources by region" head={["Region", "Resources"]} rows={regions.map((r) => [r.name, r.value])} />
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel id="a4" title="Most viewed">
          <ol className="mt-4 divide-y divide-line">
            {top.map((r, i) => (
              <li key={r.id}>
                <Link href={`/archive/item/?id=${r.id}`} className="group grid min-h-14 grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-3">
                  <span className="mono text-[12px] text-mist">{i + 1}</span>
                  <span className="truncate text-[14px] text-ice transition-colors group-hover:text-glacier">{r.title}</span>
                  <span className="mono text-[12px] text-frost">{nf(r.views)}</span>
                  <span />
                  <span className="h-1 overflow-hidden rounded-full bg-white/5">
                    <motion.span
                      className="block h-full origin-left rounded-full"
                      style={{ width: `${(r.views / maxV) * 100}%`, background: typeColor[r.type] }}
                      initial={reduce ? false : { scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.9, delay: 0.2 + i * 0.05, ease }}
                    />
                  </span>
                  <span className="mono text-[10px] uppercase tracking-[0.08em] text-mist">{r.type}</span>
                </Link>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel id="a5" title="Outreach">
          {posts.length === 0 ? (
            <p className="mt-4 text-[14px] leading-relaxed text-frost">
              No posts yet. <Link href="/studio/" className="text-glacier underline underline-offset-4">Draft one in the outreach studio</Link>.
            </p>
          ) : (
            <>
              <ul className="mt-4 grid grid-cols-2 gap-3">
                {statuses.map((s) => (
                  <li key={s} className="rounded-[var(--radius)] border border-line bg-deep/60 p-3">
                    <span className="display text-3xl text-ice">{posts.filter((p) => p.status === s).length}</span>
                    <span className="mono mt-1 flex items-center gap-1.5 text-[11px] uppercase tracking-[0.08em] text-mist"><span className="h-2 w-2 rounded-full" style={{ background: statusColor[s] }} aria-hidden />{s}</span>
                  </li>
                ))}
              </ul>
              <ul className="mt-5 space-y-3">
                {chanCounts.map(({ c, n }, i) => {
                  const Icon = channelIcon[c];
                  return (
                    <li key={c} className="flex items-center gap-3 text-[13px] text-frost">
                      <Icon size={15} className="shrink-0 text-glacier" aria-hidden />
                      <span className="w-20 shrink-0">{c === "youtube" ? "YouTube" : channelMeta[c].label}</span>
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/5">
                        <motion.span className="block h-full origin-left rounded-full bg-glacier" style={{ width: `${(n / maxC) * 100}%` }} initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.8, delay: 0.2 + i * 0.05, ease }} />
                      </span>
                      <span className="mono w-5 text-right text-mist">{n}</span>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </Panel>
      </div>
    </div>
  );
}
