"use client";

import clsx from "clsx";
import { Lock, Unlock } from "lucide-react";
import { Card, Photo, StatusChip, TypeBadge, formatDate } from "@/components/ui";
import type { Resource } from "@/lib/types";

export function CoverFallback({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={clsx("bg-[radial-gradient(ellipse_at_30%_20%,rgba(127,216,234,0.25),transparent_60%),linear-gradient(160deg,var(--panel-2),var(--deep))]", className)}
    />
  );
}

/** Archive-style card used for the upload review step and submissions */
export function ResourcePreviewCard({ resource, className }: { resource: Resource; className?: string }) {
  return (
    <Card className={className}>
      <div className="relative">
        {resource.cover ? (
          <Photo base={resource.cover} alt="" className="aspect-[16/10]" sizes="(max-width: 768px) 100vw, 480px" />
        ) : (
          <CoverFallback className="aspect-[16/10]" />
        )}
        <div className="absolute left-3 top-3">
          <TypeBadge type={resource.type} restricted={resource.access === "restricted"} />
        </div>
        <div className="absolute right-3 top-3">
          <StatusChip status={resource.status} />
        </div>
      </div>
      <div className="p-5">
        <h3 className="text-lg font-medium leading-snug tracking-[-0.01em] text-ice">{resource.title || "Untitled resource"}</h3>
        <p className="mt-2 line-clamp-3 text-[14px] leading-relaxed text-frost">{resource.summary}</p>
        <div className="mono mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] uppercase tracking-[0.08em] text-mist">
          <span>{resource.authors.join(", ") || "No authors"}</span>
          <span aria-hidden>·</span>
          <span>{formatDate(resource.date)}</span>
          <span aria-hidden>·</span>
          <span className="inline-flex items-center gap-1">
            {resource.access === "open" ? <Unlock size={11} aria-hidden /> : <Lock size={11} aria-hidden />}
            {resource.access === "open" ? "Open" : "Restricted"}
          </span>
        </div>
        {resource.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {resource.tags.map((t) => (
              <span key={t} className="rounded-full border border-line px-2.5 py-0.5 text-[12px] text-frost">
                {t}
              </span>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
