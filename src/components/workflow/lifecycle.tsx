"use client";

import clsx from "clsx";
import { Check } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { ResourceStatus } from "@/lib/types";
import { statusLabel, transitions } from "@/lib/workflow";

const steps: ResourceStatus[] = ["draft", "submitted", "under_review", "approved", "published"];

/** Draft → Submitted → Under review → Approved → Published, with a spring-filled progress line */
export function LifecycleStepper({ current }: { current: ResourceStatus }) {
  const reduce = useReducedMotion();
  const idx = current === "revision" ? 2 : current === "archived" ? 4 : steps.indexOf(current);
  const frac = idx / (steps.length - 1);
  return (
    <ol className="relative grid grid-cols-5" aria-label="Resource lifecycle">
      <div aria-hidden className="absolute left-[10%] right-[10%] top-[15px] h-px bg-line-strong" />
      <motion.div
        aria-hidden
        className="absolute left-[10%] right-[10%] top-[14px] h-[3px] origin-left rounded-full bg-gradient-to-r from-glacier to-aurora"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: frac }}
        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 120, damping: 20, delay: 0.2 }}
      />
      {steps.map((s, i) => {
        const done = i < idx || (i === idx && current === "published");
        const now = i === idx && !done;
        const label = current === "revision" && s === "under_review" ? "Changes requested" : statusLabel[s];
        return (
          <li key={s} className="relative flex flex-col items-center text-center" aria-current={now ? "step" : undefined}>
            <motion.span
              initial={reduce ? false : { scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.08 * i, type: "spring", stiffness: 380, damping: 26 }}
              className={clsx(
                "relative z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border text-xs transition-colors duration-300",
                done && "border-aurora bg-aurora text-night",
                now && (current === "revision" ? "border-ember bg-night text-ember" : "border-glacier bg-night text-glacier"),
                !done && !now && "border-line-strong bg-night text-mist",
              )}
            >
              {now && !reduce && (
                <motion.span
                  aria-hidden
                  className={clsx("absolute inset-0 rounded-full border", current === "revision" ? "border-ember" : "border-glacier")}
                  animate={{ scale: [1, 1.7], opacity: [0.7, 0] }}
                  transition={{ duration: 1.8, repeat: 2, ease: "easeOut" }}
                />
              )}
              {done ? <Check size={15} aria-hidden /> : <span className="mono">{i + 1}</span>}
            </motion.span>
            <span className={clsx("mt-2.5 px-1 text-[12px] leading-tight", now ? "text-ice" : done ? "text-frost" : "text-mist")}>
              {label}
            </span>
            {now && <span className="sr-only"> (current)</span>}
          </li>
        );
      })}
    </ol>
  );
}

/* ───────── State diagram (UML state machine as SVG) ───────── */

const W = 100;
const H = 36;
const nodes: Record<ResourceStatus, { x: number; y: number }> = {
  revision: { x: 130, y: 6 },
  draft: { x: 0, y: 76 },
  submitted: { x: 130, y: 76 },
  under_review: { x: 260, y: 76 },
  approved: { x: 260, y: 146 },
  published: { x: 130, y: 146 },
  archived: { x: 0, y: 146 },
};

const edges: { from: ResourceStatus; to: ResourceStatus; d: string }[] = [
  { from: "draft", to: "submitted", d: "M100 94 H128" },
  { from: "submitted", to: "under_review", d: "M230 94 H258" },
  { from: "under_review", to: "approved", d: "M310 112 V144" },
  { from: "approved", to: "published", d: "M260 164 H232" },
  { from: "published", to: "archived", d: "M130 164 H102" },
  { from: "under_review", to: "revision", d: "M310 76 C310 24 280 24 232 24" },
  { from: "revision", to: "submitted", d: "M180 42 V74" },
];

const hue: Record<ResourceStatus, string> = {
  draft: "var(--mist)",
  submitted: "var(--sun)",
  under_review: "var(--glacier)",
  revision: "var(--ember)",
  approved: "var(--aurora)",
  published: "var(--ice)",
  archived: "var(--mist)",
};

export function StateDiagram({ current }: { current: ResourceStatus }) {
  const reduce = useReducedMotion();
  const next = transitions[current].map((t) => t.to);
  return (
    <svg
      viewBox="-2 0 366 192"
      role="img"
      aria-label={`Lifecycle state diagram. Current state: ${statusLabel[current]}. Next: ${
        next.length ? next.map((n) => statusLabel[n]).join(" or ") : "none"
      }.`}
      className="w-full"
    >
      <defs>
        {(["on", "off"] as const).map((k) => (
          <marker key={k} id={`arr-${k}`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0 8 4 0 8z" fill={k === "on" ? "var(--glacier)" : "var(--mist)"} />
          </marker>
        ))}
      </defs>
      {edges.map((e) => {
        const active = e.from === current && next.includes(e.to);
        return (
          <motion.path
            key={`${e.from}-${e.to}-${active}`}
            d={e.d}
            fill="none"
            strokeWidth={active ? 2 : 1.25}
            strokeDasharray={active ? undefined : "3 3"}
            style={{ stroke: active ? "var(--glacier)" : "var(--mist)", opacity: active ? 1 : 0.45 }}
            markerEnd={`url(#arr-${active ? "on" : "off"})`}
            initial={reduce || !active ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          />
        );
      })}
      {(Object.keys(nodes) as ResourceStatus[]).map((s) => {
        const { x, y } = nodes[s];
        const isCur = s === current;
        const isNext = next.includes(s);
        return (
          <g key={s}>
            {isCur && !reduce && (
              <motion.rect
                x={x}
                y={y}
                width={W}
                height={H}
                rx={18}
                fill="none"
                style={{ stroke: hue[s], transformOrigin: `${x + W / 2}px ${y + H / 2}px` }}
                initial={{ opacity: 0.8, scale: 1 }}
                animate={{ opacity: [0.8, 0], scale: [1, 1.18] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
              />
            )}
            <motion.rect
              x={x}
              y={y}
              width={W}
              height={H}
              rx={18}
              strokeWidth={isCur ? 2 : 1.25}
              strokeDasharray={isNext ? "4 3" : undefined}
              initial={false}
              animate={{
                fill: isCur ? hue[s] : "rgba(8,22,36,1)",
                stroke: isCur || isNext ? hue[s] : "rgba(196,228,240,0.24)",
              }}
              transition={{ duration: 0.4 }}
            />
            <text
              x={x + W / 2}
              y={y + H / 2 + 4}
              textAnchor="middle"
              fontSize="11.5"
              style={{ fill: isCur ? "var(--night)" : isNext ? "var(--ice)" : "var(--mist)", fontWeight: isCur ? 600 : 400 }}
            >
              {statusLabel[s]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
