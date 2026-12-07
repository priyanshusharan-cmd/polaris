"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, X } from "lucide-react";
import { useDialog } from "./use-dialog";
import { ease } from "./shared";

interface Values {
  name: string;
  institution: string;
  email: string;
  purpose: string;
}
type Errors = Partial<Record<keyof Values, string>>;

function validate(v: Values): Errors {
  const e: Errors = {};
  if (!v.name.trim()) e.name = "Enter your full name.";
  if (!v.institution.trim()) e.institution = "Enter your institution or organisation.";
  if (!v.email.trim()) e.email = "Enter your email address.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = "Enter an email like name@institute.in.";
  if (v.purpose.trim().length < 20) e.purpose = "Describe the intended use in at least 20 characters.";
  return e;
}

const fieldCls =
  "w-full rounded-[var(--radius)] border bg-deep px-4 text-[15px] text-ice placeholder:text-mist transition-colors duration-200 focus:border-glacier";

export function RequestDialog({ title, onClose }: { title: string; onClose: () => void }) {
  const ref = useDialog<HTMLDivElement>(true, onClose);
  const reduce = useReducedMotion();
  const [values, setValues] = useState<Values>({ name: "", institution: "", email: "", purpose: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [done, setDone] = useState(false);

  const set = (k: keyof Values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setValues((s) => ({ ...s, [k]: e.target.value }));
    if (errors[k]) setErrors((s) => ({ ...s, [k]: undefined }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate(values);
    setErrors(errs);
    const firstKey = (Object.keys(errs) as (keyof Values)[])[0];
    if (firstKey) {
      document.getElementById(`req-${firstKey}`)?.focus();
      return;
    }
    setDone(true);
  };

  const field = ({ k, label, type = "text", autoComplete }: { k: Exclude<keyof Values, "purpose">; label: string; type?: string; autoComplete?: string }) => (
    <div>
      <label htmlFor={`req-${k}`} className="mb-2 block text-sm text-frost">
        {label}
      </label>
      <input
        id={`req-${k}`}
        type={type}
        value={values[k]}
        onChange={set(k)}
        autoComplete={autoComplete}
        aria-invalid={!!errors[k]}
        aria-describedby={errors[k] ? `req-${k}-err` : undefined}
        className={`${fieldCls} h-12 ${errors[k] ? "border-ember" : "border-line"}`}
      />
      {errors[k] && (
        <p id={`req-${k}-err`} className="mt-1.5 text-[13px] text-ember">
          {errors[k]}
        </p>
      )}
    </div>
  );

  return (
    <motion.div
      className="fixed inset-0 z-[90] grid place-items-center overflow-y-auto bg-night/80 p-4 backdrop-blur-md"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      data-lenis-prevent
    >
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="req-title"
        tabIndex={-1}
        initial={{ opacity: 0, y: reduce ? 0 : 16, scale: reduce ? 1 : 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: reduce ? 0 : 8, scale: reduce ? 1 : 0.98, transition: { duration: 0.15 } }}
        transition={{ duration: 0.3, ease }}
        className="relative w-full max-w-lg rounded-[var(--radius-lg)] border border-line-strong bg-panel p-6 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)] outline-none sm:p-8"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full text-frost transition-[color,transform] hover:text-ice active:scale-[0.94]"
        >
          <X size={18} aria-hidden />
        </button>
        <AnimatePresence mode="wait" initial={false}>
          {done ? (
            <motion.div
              key="done"
              initial={{ opacity: 0, y: reduce ? 0 : 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease }}
              className="py-6 text-center"
            >
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-aurora/15 text-aurora">
                <Check size={26} aria-hidden />
              </span>
              <h2 id="req-title" className="display mt-6 text-4xl">
                Request recorded
              </h2>
              <p className="mx-auto mt-4 max-w-[40ch] text-frost">
                Thanks, {values.name.split(" ")[0]}. In the live portal the data custodian would reply to {values.email} within five working days. In this prototype nothing is sent.
              </p>
              <button
                type="button"
                onClick={onClose}
                data-autofocus
                className="mt-8 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-ice px-6 text-[15px] font-medium text-night transition-[transform,background-color] hover:bg-white active:scale-[0.97] sm:w-auto"
              >
                Close the dialog
              </button>
            </motion.div>
          ) : (
            <motion.form key="form" onSubmit={submit} noValidate exit={{ opacity: 0, transition: { duration: 0.12 } }}>
              <h2 id="req-title" className="display pr-10 text-4xl">
                Request access
              </h2>
              <p className="mt-3 text-[15px] text-frost">
                <span className="text-ice">{title}</span> is restricted. Tell the data custodian who you are and how you will use it.
              </p>
              <div className="mt-6 grid gap-4">
                {field({ k: "name", label: "Full name", autoComplete: "name" })}
                {field({ k: "institution", label: "Institution", autoComplete: "organization" })}
                {field({ k: "email", label: "Email address", type: "email", autoComplete: "email" })}
                <div>
                  <label htmlFor="req-purpose" className="mb-2 block text-sm text-frost">
                    Intended use
                  </label>
                  <textarea
                    id="req-purpose"
                    rows={4}
                    value={values.purpose}
                    onChange={set("purpose")}
                    aria-invalid={!!errors.purpose}
                    aria-describedby={errors.purpose ? "req-purpose-err" : undefined}
                    className={`${fieldCls} resize-none py-3 ${errors.purpose ? "border-ember" : "border-line"}`}
                  />
                  {errors.purpose && (
                    <p id="req-purpose-err" className="mt-1.5 text-[13px] text-ember">
                      {errors.purpose}
                    </p>
                  )}
                </div>
              </div>
              <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-11 items-center justify-center rounded-full border border-line-strong px-5 text-[15px] text-ice transition-[transform,background-color] hover:bg-white/[0.04] active:scale-[0.97]"
                >
                  Cancel the request
                </button>
                <button
                  type="submit"
                  className="inline-flex min-h-11 items-center justify-center rounded-full bg-ice px-6 text-[15px] font-medium text-night transition-[transform,background-color] hover:bg-white active:scale-[0.97]"
                >
                  Send the request
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
