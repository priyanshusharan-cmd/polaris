import type { ResourceStatus } from "@/lib/types";

/**
 * A record's state, drawn as a length of line: the pattern carries the meaning, so it
 * reads without colour. Dashed is a draft, a gap is a break to mend, a solid end is published.
 */
const art: Record<ResourceStatus, React.ReactNode> = {
  draft: <path d="M1 6h30" strokeDasharray="3 4" />,
  submitted: <><path d="M1 6h30" /><path d="M16 1.500v9" /></>,
  under_review: <path d="M1 3.700h30M1 8.300h30" />,
  revision: <><path d="M1 6h10M21 6h10" /><path d="M11 2.500v7M21 2.500v7" /></>,
  approved: <><path d="M1 6h22" /><circle cx="27" cy="6" r="3.700" /></>,
  published: <><path d="M1 6h22" /><circle cx="27" cy="6" r="4" fill="currentColor" /></>,
  archived: <><path d="M1 6h30" opacity=".4" /><path d="M31 1.500v9" /></>,
};

export function StatusMark({ status, className = "h-3 w-8" }: { status: ResourceStatus; className?: string }) {
  return (
    <svg viewBox="0 0 32 12" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      {art[status]}
    </svg>
  );
}
