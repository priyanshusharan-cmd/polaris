"use client";

import { useId } from "react";

interface Wired {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby"?: string;
}

/** Label, control, hint and error, wired together for screen readers */
export function Field({ label, error, hint, aside, children }: { label: string; error?: string; hint?: string; aside?: React.ReactNode; children: (p: Wired) => React.ReactNode }) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="label">{label}</label>
        {aside && <span className="tabular text-[15px] text-ink-3">{aside}</span>}
      </div>
      {children({ id, "aria-invalid": !!error, "aria-describedby": note ? `${id}-note` : undefined })}
      {note && <p id={`${id}-note`} className={error ? "mt-2 text-[16px] font-medium text-red" : "mt-2 text-[16px] text-ink-3"}>{note}</p>}
    </div>
  );
}

export const inputCls = "field";
