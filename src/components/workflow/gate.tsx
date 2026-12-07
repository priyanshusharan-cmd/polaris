"use client";

import { Lock } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui";
import { usePolaris } from "@/lib/store";
import type { Role } from "@/lib/types";

const copy: Record<Exclude<Role, "visitor">, { name: string; who: string; what: string }> = {
  researcher: {
    name: "Researcher",
    who: "Scientists and field-team members who contribute to the repository.",
    what: "Uploading reports, datasets, publications and media for review.",
  },
  admin: {
    name: "Admin",
    who: "The outreach and data-governance cell at NCPOR.",
    what: "Reviewing submissions, publishing approved work and scheduling outreach.",
  },
};

export function GatePanel({ need, compact }: { need: "researcher" | "admin"; compact?: boolean }) {
  const { setRole, role } = usePolaris();
  const reduce = useReducedMotion();
  const c = copy[need];
  return (
    <motion.div
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={
        compact
          ? "rounded-[var(--radius-lg)] border border-line bg-panel/70 p-5"
          : "mx-auto max-w-xl rounded-[var(--radius-lg)] border border-line bg-panel/70 p-8 text-center md:p-12"
      }
    >
      <div className={compact ? "flex items-start gap-4" : ""}>
        <span
          className={
            "inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line-strong bg-deep text-glacier" +
            (compact ? "" : " mx-auto")
          }
        >
          <Lock size={20} aria-hidden />
        </span>
        <div>
          <h2 className={compact ? "text-lg text-ice" : "display mt-6 text-3xl text-ice"}>
            This screen is for the {c.name} role
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-frost">
            {c.who} {c.what} You are viewing the portal as{" "}
            <span className="text-ice">{role === "visitor" ? "a Visitor" : role === "admin" ? "an Admin" : "a Researcher"}</span>.
          </p>
          <div className={compact ? "mt-4" : "mt-8 flex justify-center"}>
            <Button onClick={() => setRole(need)} className="w-full sm:w-auto">
              Switch to {c.name}
            </Button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function RoleGate({ need, children }: { need: "researcher" | "admin"; children: React.ReactNode }) {
  const { role, ready } = usePolaris();
  if (!ready) return <div className="wrap"><div className="h-64 animate-pulse rounded-[var(--radius-lg)] bg-panel/40" /></div>;
  if (role !== need)
    return (
      <div className="wrap pb-24">
        <GatePanel need={need} />
      </div>
    );
  return <>{children}</>;
}
