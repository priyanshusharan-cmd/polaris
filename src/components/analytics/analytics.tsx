"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { kindOf, Loading } from "@/components/ui";
import { MoveLink } from "@/components/transition";
import { formatHeight, layers, toStrip } from "@/lib/strata";
import { usePolaris } from "@/lib/store";
import type { Resource } from "@/lib/types";

const nf = (n: number) => n.toLocaleString("en-IN");
/** Round up to a tidy axis end */
const ceil = (n: number) => {
  const p = Math.pow(10, Math.floor(Math.log10(Math.max(1, n))));
  return [1, 2, 2.5, 5, 10].map((k) => k * p).find((v) => v >= n)!;
};

export function Analytics() {
  const { resources, ready } = usePolaris();
  const pub = useMemo(() => resources.filter((r) => r.status === "published"), [resources]);
  if (!ready) return <Loading />;
  const views = pub.reduce((n, r) => n + r.views, 0);
  const downloads = pub.reduce((n, r) => n + r.downloads, 0);
  const open = pub.filter((r) => r.access === "open").length;
  return (
    <div className="wrap pt-14">
      <p className="max-w-[30ch] text-[clamp(26px,3.3vw,50px)] font-[550] leading-[1.12] tracking-[-0.02em]">
        {nf(pub.length)} records, read {nf(views)} times and downloaded {nf(downloads)} times. {open === pub.length ? "All" : nf(open)} of them are open to everyone.
      </p>
      <Heights pub={pub} />
      <Layers pub={pub} />
    </div>
  );
}

/** Every record at its own height. How far right it sits is how often it was read. */
function Heights({ pub }: { pub: Resource[] }) {
  const reduce = useReducedMotion();
  const [on, setOn] = useState<string | null>(null);
  const max = ceil(Math.max(1, ...pub.map((r) => r.views)));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((k) => k * max);
  const top = [...pub].sort((a, b) => b.views - a.views);
  const r = pub.find((x) => x.id === on) ?? top[0];
  if (!r) return null;
  return (
    <section className="mt-20" aria-labelledby="h-heights">
      <h2 id="h-heights" className="display text-[clamp(32px,3.8vw,58px)]">What gets read, by height</h2>
      <p className="mt-3 max-w-[56ch] text-ink-2">Each dot is a record at the height it was collected. The further right, the more it has been read.</p>
      <div className="mt-8 grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div>
          <div className="heights" onPointerLeave={() => setOn(null)}>
            {layers.map((l) => <span key={l.id} className="heights-layer" data-layer={l.id}>{l.name}</span>)}
            {ticks.slice(1).map((t) => <i key={t} aria-hidden style={{ left: `calc(var(--pad) + (100% - var(--pad) - 24px) * ${t / max})` }} />)}
            {pub.map((x, i) => (
              <motion.button
                key={x.id}
                type="button"
                aria-label={`${x.title}: ${nf(x.views)} reads, ${formatHeight(x.heightM)}`}
                aria-pressed={x.id === r.id}
                onPointerEnter={() => setOn(x.id)}
                onFocus={() => setOn(x.id)}
                onClick={() => setOn(x.id)}
                className="heights-dot"
                style={{ top: `${2.5 + toStrip(x.stratum, x.heightM) * 95}%`, left: `calc(var(--pad) + (100% - var(--pad) - 24px) * ${x.views / max})` }}
                initial={reduce ? false : { opacity: 0, x: -60 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.9, delay: 0.15 + i * 0.03, ease: [0.22, 1, 0.36, 1] }}
              />
            ))}
          </div>
          <div className="heights-axis tabular" aria-hidden>
            {ticks.map((t) => <span key={t} style={{ left: `calc(var(--pad) + (100% - var(--pad) - 24px) * ${t / max})` }}>{nf(t)}</span>)}
          </div>
          <p className="mt-1 text-right text-ink-3">times read</p>
        </div>
        <div className="lg:pt-2" aria-live="polite">
          <p className="display tabular text-[46px]">{nf(r.views)}</p>
          <p className="text-ink-3">reads, {nf(r.downloads)} downloads</p>
          <p className="label mt-4 text-[22px] leading-[1.15] [overflow-wrap:anywhere]"><MoveLink href={`/archive/item/?id=${encodeURIComponent(r.id)}`} className="underline decoration-line-strong hover:decoration-orange">{r.title}</MoveLink></p>
          <p className="mt-2 text-ink-2">{kindOf(r)}, {formatHeight(r.heightM)}</p>
        </div>
      </div>
      <details className="mt-6">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium underline decoration-line-strong hover:decoration-orange">Show as a table</summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[620px] text-left">
            <thead><tr className="border-b-[1.5px] border-line-strong">{["Record", "Height", "Reads", "Downloads"].map((h, i) => <th key={h} scope="col" className={`label py-2 pr-6 ${i > 1 ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
            <tbody>
              {top.map((x) => (
                <tr key={x.id} className="border-b-[1.5px] border-line">
                  <td className="py-2.5 pr-6">{x.title}</td>
                  <td className="tabular whitespace-nowrap py-2.5 pr-6">{formatHeight(x.heightM)}</td>
                  <td className="tabular py-2.5 pr-6 text-right">{nf(x.views)}</td>
                  <td className="tabular py-2.5 pr-6 text-right">{nf(x.downloads)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

function Layers({ pub }: { pub: Resource[] }) {
  const reduce = useReducedMotion();
  const rows = layers.map((l) => {
    const here = pub.filter((r) => r.stratum === l.id);
    return { ...l, n: here.length, downloads: here.reduce((n, r) => n + r.downloads, 0) };
  });
  const max = Math.max(1, ...rows.map((r) => r.downloads));
  return (
    <section className="mt-24" aria-labelledby="h-layers">
      <h2 id="h-layers" className="display text-[clamp(32px,3.8vw,58px)]">Downloads from each layer</h2>
      <ul className="mt-8 grid gap-2.5">
        {rows.map((r, i) => (
          <li key={r.id} className="grid grid-cols-[84px_minmax(0,1fr)] items-center gap-4 sm:grid-cols-[84px_minmax(0,1fr)_110px]">
            <MoveLink href={`/archive/?layer=${r.id}`} className="label inline-flex min-h-11 items-center hover:underline">{r.name}</MoveLink>
            <span className="flex items-center gap-3">
              <motion.span
                aria-hidden
                className="h-7 origin-left rounded-r-[4px] bg-[#1257a6]"
                style={{ width: `calc((100% - 74px) * ${r.downloads / max})` }}
                initial={reduce ? false : { scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.9, delay: i * 0.07, ease: [0.22, 1, 0.36, 1] }}
              />
              <span className="tabular font-semibold">{nf(r.downloads)}</span>
            </span>
            <span className="text-ink-3 max-sm:hidden">{r.n === 1 ? "1 record" : `${r.n} records`}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
