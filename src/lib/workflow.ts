import type { ResourceStatus } from "./types";

/**
 * Resource lifecycle — the same machine drawn in the UML state diagram.
 *   draft → submitted → under_review → approved → published → archived
 *                              ↘ revision ↗ (back to submitted)
 */
export const transitions: Record<ResourceStatus, { to: ResourceStatus; action: string }[]> = {
  draft: [{ to: "submitted", action: "Submit for review" }],
  submitted: [{ to: "under_review", action: "Start review" }],
  under_review: [
    { to: "approved", action: "Approve" },
    { to: "revision", action: "Request changes" },
  ],
  revision: [{ to: "submitted", action: "Resubmit" }],
  approved: [{ to: "published", action: "Publish" }],
  published: [{ to: "archived", action: "Archive" }],
  archived: [],
};

export const statusLabel: Record<ResourceStatus, string> = {
  draft: "Draft",
  submitted: "Submitted",
  under_review: "Under review",
  revision: "Changes requested",
  approved: "Approved",
  published: "Published",
  archived: "Archived",
};

/** Tailwind classes for the status chip */
export const statusTone: Record<ResourceStatus, string> = {
  draft: "text-mist border-line-strong",
  submitted: "text-sun border-sun/40",
  under_review: "text-glacier border-glacier/40",
  revision: "text-ember border-ember/40",
  approved: "text-aurora border-aurora/40",
  published: "text-ice border-ice/40",
  archived: "text-mist border-line",
};

export const pipeline: ResourceStatus[] = [
  "draft",
  "submitted",
  "under_review",
  "approved",
  "published",
  "archived",
];

export function canTransition(from: ResourceStatus, to: ResourceStatus) {
  return transitions[from].some((t) => t.to === to);
}
