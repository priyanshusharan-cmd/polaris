"use client";

import Link from "next/link";
import { motion, type HTMLMotionProps } from "motion/react";
import clsx from "clsx";
import { Database, FileText, BookOpen, Image as ImageIcon, Lock } from "lucide-react";
import type { ResourceStatus, ResourceType } from "@/lib/types";
import { statusLabel, statusTone } from "@/lib/workflow";
import { photo, srcSet } from "@/data/photos";
import { Magnetic, SplitReveal } from "./fx";

/* ───────────────────────── Button ───────────────────────── */

type ButtonVariant = "primary" | "ghost" | "quiet";

const btnBase =
  "group relative inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-medium tracking-[-0.01em] transition-[transform,background-color,border-color,color,box-shadow] duration-200 ease-[var(--ease-out)] hover:-translate-y-px active:translate-y-0 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40";

const btnVariant: Record<ButtonVariant, string> = {
  primary:
    "bg-ice text-night hover:bg-white hover:shadow-[0_8px_30px_-8px_rgba(127,216,234,0.55)]",
  ghost: "border border-line-strong text-ice hover:border-ice/60 hover:bg-white/[0.04]",
  quiet: "text-frost hover:text-ice px-3",
};

export function Button({
  href,
  variant = "primary",
  className,
  children,
  ...rest
}: {
  href?: string;
  variant?: ButtonVariant;
  className?: string;
  children: React.ReactNode;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const cls = clsx(btnBase, btnVariant[variant], className);
  const el = href ? (
    <Link href={href} className={cls}>
      {children}
      {variant === "primary" && <Sheen />}
    </Link>
  ) : (
    <button className={cls} {...rest}>
      {children}
      {variant === "primary" && <Sheen />}
    </button>
  );
  return variant === "quiet" || className?.includes("w-full") ? el : <Magnetic>{el}</Magnetic>;
}

/** Light sweep across primary buttons on hover */
function Sheen() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
      <span className="absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/70 to-transparent opacity-0 transition-[transform,opacity] duration-700 ease-[var(--ease-out)] group-hover:translate-x-[300%] group-hover:opacity-100" />
    </span>
  );
}

/** Arrow that nudges right on parent hover */
export function Arrow() {
  return (
    <span aria-hidden className="inline-block transition-transform duration-200 ease-[var(--ease-out)] group-hover:translate-x-0.5">
      →
    </span>
  );
}

/* ───────────────────────── Card ───────────────────────── */

export function Card({
  href,
  className,
  children,
}: {
  href?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const cls = clsx(
    "group relative block overflow-hidden rounded-[var(--radius-lg)] border border-line bg-panel/70 backdrop-blur-sm transition-[transform,border-color,background-color] duration-300 ease-[var(--ease-out)]",
    href && "hover:-translate-y-0.5 hover:border-line-strong hover:bg-panel",
    className,
  );
  return href ? (
    <Link href={href} className={cls}>
      {children}
    </Link>
  ) : (
    <div className={cls}>{children}</div>
  );
}

/* ───────────────────────── Photo ───────────────────────── */

/** Photograph that zooms 1.03 inside its frame when its parent `.group` is hovered */
export function Photo({
  base,
  alt,
  className,
  sizes = "(max-width: 768px) 100vw, 50vw",
  eager,
}: {
  base: string;
  alt: string;
  className?: string;
  sizes?: string;
  eager?: boolean;
}) {
  return (
    <div className={clsx("relative overflow-hidden bg-deep", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photo(base, 960)}
        srcSet={srcSet(base)}
        sizes={sizes}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        className="h-full w-full object-cover transition-transform duration-700 ease-[var(--ease-out)] group-hover:scale-[1.03]"
      />
    </div>
  );
}

/* ───────────────────────── Chips ───────────────────────── */

export function Chip({
  active,
  className,
  children,
  ...rest
}: { active?: boolean; className?: string; children: React.ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      aria-pressed={active}
      className={clsx(
        "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] transition-[background-color,border-color,color,transform] duration-200 active:scale-[0.96]",
        active
          ? "border-glacier/60 bg-glacier/15 text-ice"
          : "border-line text-frost hover:border-line-strong hover:text-ice",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function StatusChip({ status }: { status: ResourceStatus }) {
  return (
    <span
      className={clsx(
        "mono inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] uppercase tracking-[0.08em]",
        statusTone[status],
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {statusLabel[status]}
    </span>
  );
}

const typeIcon: Record<ResourceType, typeof FileText> = {
  report: FileText,
  dataset: Database,
  publication: BookOpen,
  media: ImageIcon,
};

const typeTint: Record<ResourceType, string> = {
  report: "text-glacier",
  dataset: "text-aurora",
  publication: "text-sun",
  media: "text-ember",
};

export function TypeBadge({ type, restricted }: { type: ResourceType; restricted?: boolean }) {
  const Icon = typeIcon[type];
  const label = { report: "Report", dataset: "Dataset", publication: "Publication", media: "Media" }[type];
  return (
    <span className="mono inline-flex items-center gap-1.5 rounded-full bg-night/70 px-2.5 py-1 text-[11px] uppercase tracking-[0.08em] text-ice backdrop-blur">
      <Icon size={13} className={typeTint[type]} aria-hidden />
      {label}
      {restricted && <Lock size={11} className="text-sun" aria-label="Restricted access" />}
    </span>
  );
}

/* ───────────────────────── Page header ───────────────────────── */

export function PageHeader({
  eyebrow,
  title,
  lede,
  children,
}: {
  eyebrow: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="relative pt-36 pb-12 md:pt-44 md:pb-16">
      <div aria-hidden className="grid-ground pointer-events-none absolute inset-0 -z-10" />
      <div className="wrap">
        <Enter>
          <p className="eyebrow">{eyebrow}</p>
        </Enter>
        <Enter delay={0.06} y={0}>
          <h1 className="display mt-5 max-w-[16ch] text-[clamp(44px,7vw,96px)]">
            {typeof title === "string" ? <SplitReveal segments={title} delay={0.1} /> : title}
          </h1>
        </Enter>
        {lede && (
          <Enter delay={0.12}>
            <p className="mt-6 max-w-[58ch] text-[17px] leading-relaxed text-frost md:text-lg">{lede}</p>
          </Enter>
        )}
        {children && (
          <Enter delay={0.18}>
            <div className="mt-8">{children}</div>
          </Enter>
        )}
      </div>
    </header>
  );
}

/* ───────────────────────── Motion presets ───────────────────────── */

/** Enters once on mount (never on scroll) */
export function Enter({
  delay = 0,
  y = 18,
  className,
  children,
  ...rest
}: { delay?: number; y?: number; className?: string; children: React.ReactNode } & HTMLMotionProps<"div">) {
  return (
    <motion.div
      initial={{ opacity: 0, y, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/** Stat block: big number + label */
export function Stat({ value, label, className }: { value: React.ReactNode; label: string; className?: string }) {
  return (
    <div className={clsx("border-t border-line pt-4", className)}>
      <div className="display text-[clamp(36px,4.5vw,60px)] text-ice">{value}</div>
      <div className="mt-2 text-sm text-mist">{label}</div>
    </div>
  );
}

export { formatDate, formatNumber } from "@/lib/format";
