"use client";

import { useEffect, useRef } from "react";
import clsx from "clsx";
import { X } from "lucide-react";

/** The browser's own modal: it traps focus, closes on Escape and returns focus by itself. */
export function Dialog({ label, onClose, children, className, side }: { label: string; onClose: () => void; children: React.ReactNode; className?: string; side?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    const root = document.documentElement;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = "";
      d.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      data-lenis-prevent
      className={clsx("dialog", side && "dialog-side", className)}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="dialog-body">
        <button type="button" onClick={onClose} aria-label="Close" className="dialog-close"><X size={20} aria-hidden /></button>
        {children}
      </div>
    </dialog>
  );
}
