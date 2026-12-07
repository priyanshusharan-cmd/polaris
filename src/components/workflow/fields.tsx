"use client";

import { useId } from "react";
import clsx from "clsx";
import { AlertCircle } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export const inputCls =
  "min-h-11 w-full rounded-[var(--radius)] border border-line bg-deep px-4 text-[15px] text-ice placeholder:text-mist transition-[border-color,background-color,box-shadow] duration-200 ease-[var(--ease-out)] hover:border-line-strong focus:border-glacier/70 focus:bg-panel focus:outline-none focus:shadow-[0_0_0_3px_rgba(127,216,234,0.15)]";

export function Field({
  label,
  error,
  hint,
  aside,
  className,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  aside?: React.ReactNode;
  className?: string;
  children: (p: { id: string; "aria-invalid": boolean; "aria-describedby": string | undefined }) => React.ReactNode;
}) {
  const id = useId();
  const reduce = useReducedMotion();
  const msgId = `${id}-msg`;
  return (
    <div className={className}>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-ice">
          {label}
        </label>
        {aside && <span className="mono text-[11px] text-mist">{aside}</span>}
      </div>
      {children({ id, "aria-invalid": !!error, "aria-describedby": error || hint ? msgId : undefined })}
      <div id={msgId} className="min-h-0">
        <AnimatePresence initial={false} mode="wait">
          {error ? (
            <motion.p
              key="e"
              role="alert"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="mt-2 flex items-center gap-1.5 text-[13px] text-ember"
            >
              <AlertCircle size={14} aria-hidden /> {error}
            </motion.p>
          ) : hint ? (
            <motion.p key="h" className="mt-2 text-[13px] text-mist">
              {hint}
            </motion.p>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}

export function cx(...a: Parameters<typeof clsx>) {
  return clsx(...a);
}
