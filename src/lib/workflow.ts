import type { ResourceStatus } from "./types.ts";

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

/** The pattern in StatusMark carries the state; the ink only supports it. */
export const statusTone: Record<ResourceStatus, string> = {
  draft: "text-ink-3",
  submitted: "text-amber",
  under_review: "text-blue",
  revision: "text-red",
  approved: "text-green",
  published: "text-ink",
  archived: "text-ink-3",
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
