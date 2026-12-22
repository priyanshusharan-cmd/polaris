import clsx from "clsx";
import { StatusMark } from "@/components/status-mark";
import type { ResourceStatus } from "@/lib/types";
import { pipeline, statusLabel } from "@/lib/workflow";

/** Where a record is on its way to the archive. "Changes requested" sits where review does. */
export function Lifecycle({ current }: { current: ResourceStatus }) {
  const steps = pipeline.map((s) => (s === "under_review" && current === "revision" ? "revision" : s));
  const at = steps.indexOf(current);
  return (
    <ol className="lifecycle" aria-label="Progress">
      {steps.map((s, i) => (
        <li key={s} aria-current={i === at ? "step" : undefined} className={clsx(i > at && "is-ahead")}>
          <StatusMark status={s} className="h-3.5 w-9" />
          <span>{statusLabel[s]}</span>
        </li>
      ))}
    </ol>
  );
}
