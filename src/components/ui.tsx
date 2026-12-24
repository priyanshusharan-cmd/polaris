"use client";

import clsx from "clsx";
import { Lock } from "lucide-react";
import { photo, sizesFor, srcSet } from "@/data/photos";
import type { Resource, ResourceStatus } from "@/lib/types";
import { statusLabel, statusTone } from "@/lib/workflow";
import { StatusMark } from "./status-mark";
import { MoveLink } from "./transition";

type Variant = "primary" | "ghost" | "quiet";

export function Button({
  href,
  variant = "primary",
  className,
  children,
  ...rest
}: { href?: string; variant?: Variant; className?: string; children: React.ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const cls = clsx("btn", `btn-${variant}`, className);
  return href ? (
    <MoveLink href={href} className={cls}>{children}</MoveLink>
  ) : (
    <button type="button" className={cls} {...rest}>{children}</button>
  );
}

export function Photo({
  base,
  alt = "",
  className,
  sizes = "(max-width: 768px) 100vw, 50vw",
  ratio = 4 / 3,
  eager,
  shared,
}: {
  base: string;
  alt?: string;
  className?: string;
  /** How wide the box is, as in the `sizes` attribute */
  sizes?: string;
  /** The box's width over its height. The picture is cropped to it, so this decides how large a copy is needed */
  ratio?: number;
  eager?: boolean;
  /** Carries over to the next page when it shows the same picture */
  shared?: boolean;
}) {
  return (
    <div className={clsx("overflow-hidden rounded-[var(--radius-sm)] bg-ground-2", className)} style={{ aspectRatio: ratio }} data-shared={shared ? "" : undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo(base, 960)} srcSet={srcSet(base)} sizes={sizesFor(base, sizes, ratio)} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" className="h-full w-full object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.035]" />
    </div>
  );
}

export function StatusChip({ status }: { status: ResourceStatus }) {
  return (
    <span className={clsx("inline-flex items-center gap-2 whitespace-nowrap font-medium", statusTone[status])}>
      <StatusMark status={status} />
      {statusLabel[status]}
    </span>
  );
}

const kinds = { report: "Report", dataset: "Dataset", publication: "Paper", media: "Photograph", activity: "Activity" } as const;
export const kindOf = (r: Resource) => (r.type === "media" && r.kind === "video" ? "Film" : kinds[r.type]);

/** "Dataset, NetCDF", with a lock when the file is on request */
export function Kind({ r, className }: { r: Resource; className?: string }) {
  return (
    <span className={clsx("inline-flex items-center gap-1.5", className)}>
      {kindOf(r)}
      {r.access === "restricted" && <Lock size={14} strokeWidth={2.2} aria-label="On request" />}
    </span>
  );
}

/** One choice out of a few. */
export function Choices<T extends string>({ label, value, options, onChange, className }: { label: string; value: T; options: { id: T; label: string; count?: number }[]; onChange: (v: T) => void; className?: string }) {
  return (
    <div role="group" aria-label={label} className={clsx("flex flex-wrap gap-1.5", className)}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className="choice"
        >
          {o.label}
          {o.count !== undefined && <span className="tabular opacity-80">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

/**
 * Every inner page opens on the horizon: its title is written on the sky, and the page itself is
 * printed on the snow below. The scene reads `data-scene` and `data-edge` to know where that is.
 */
export function PageHeader({ title, lede, scene = "dawn", compact, children }: { title: React.ReactNode; lede?: React.ReactNode; scene?: "dawn" | "night"; compact?: boolean; children?: React.ReactNode }) {
  return (
    <>
      <header data-scene={scene} data-paint={scene} className={scene === "night" ? "on-dark" : "on-light"}>
        <div className={clsx("wrap flex flex-col justify-end pt-[118px]", compact ? "min-h-[clamp(300px,42svh,400px)] pb-[clamp(60px,10svh,96px)]" : "min-h-[clamp(430px,68svh,660px)] pb-[clamp(84px,15svh,150px)]")}>
          <h1 className={clsx("display max-w-[76%] lg:max-w-[70%]", compact ? "text-[clamp(38px,4.6vw,72px)]" : "text-[clamp(46px,7.2vw,124px)]")}>
            <span className="block overflow-hidden pb-[0.1em] -mb-[0.1em]"><span className="block" style={{ animation: "line-up 0.95s var(--ease-out) 0.05s both" }}>{title}</span></span>
          </h1>
          {lede && <p className="rise mt-5 max-w-[74%] text-[clamp(17px,1.3vw,20px)] leading-[1.42] text-ink-2 sm:max-w-[54ch]" style={{ animationDelay: "0.22s" }}>{lede}</p>}
          {children && <div className="rise mt-7 max-w-[78%] lg:max-w-[66%]" style={{ animationDelay: "0.32s" }}>{children}</div>}
        </div>
      </header>
      <div data-edge="surface" />
    </>
  );
}

export function Loading({ className = "h-96" }: { className?: string }) {
  return (
    <div className="wrap py-20" role="status" aria-label="Loading">
      <div className={clsx("loading", className)} />
    </div>
  );
}

export { formatDate, formatNumber } from "@/lib/format";
