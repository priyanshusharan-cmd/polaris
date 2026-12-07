"use client";

import { useCallback, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import { ease } from "./shared";

interface ToastItem {
  id: number;
  text: string;
}

/** Tiny toast: `const { push, region } = useToast()`; render `region` once. */
export function useToast() {
  const [items, setItems] = useState<ToastItem[]>([]);
  const n = useRef(0);
  const reduce = useReducedMotion();

  const push = useCallback((text: string) => {
    const id = ++n.current;
    setItems((s) => [...s.slice(-2), { id, text }]);
    window.setTimeout(() => setItems((s) => s.filter((t) => t.id !== id)), 3600);
  }, []);

  const region = (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-5 z-[95] flex flex-col items-center gap-2 px-4"
    >
      <AnimatePresence initial={false}>
        {items.map((t) => (
          <motion.div
            key={t.id}
            layout={!reduce}
            initial={{ opacity: 0, y: reduce ? 0 : 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reduce ? 0 : 8, transition: { duration: 0.15 } }}
            transition={{ duration: 0.28, ease }}
            className="pointer-events-auto flex max-w-[min(92vw,440px)] items-center gap-3 rounded-full border border-line-strong bg-panel-2/95 py-2.5 pl-3 pr-5 text-sm text-ice shadow-[0_20px_60px_-20px_rgba(0,0,0,0.8)] backdrop-blur"
          >
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-aurora/15 text-aurora">
              <Check size={14} aria-hidden />
            </span>
            {t.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );

  return { push, region };
}
