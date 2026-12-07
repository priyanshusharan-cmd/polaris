"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import clsx from "clsx";
import { RoleSwitch, workspaceLinks } from "./nav";

export function WorkspaceBar() {
  const pathname = usePathname();
  return (
    <div className="fixed inset-x-0 top-[68px] z-40 border-b border-line bg-night/80 backdrop-blur-xl">
      <div className="wrap flex h-14 items-center justify-between gap-4">
        <nav aria-label="Workspace" className="-mx-3 flex min-w-0 items-center overflow-x-auto [scrollbar-width:none]">
          {workspaceLinks.map((l) => {
            const active = pathname?.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={clsx(
                  "relative inline-flex h-14 shrink-0 items-center gap-2 px-3 text-[14px] transition-colors duration-200",
                  active ? "text-ice" : "text-frost hover:text-ice",
                )}
              >
                {l.label}
                {l.role && <span className="hidden text-[12px] text-mist xl:inline">{l.role}</span>}
                {active && (
                  <motion.span
                    layoutId="workspace-tab"
                    className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-glacier"
                    transition={{ type: "spring", stiffness: 500, damping: 40 }}
                  />
                )}
              </Link>
            );
          })}
        </nav>
        <div className="flex shrink-0 items-center gap-3">
          <span className="hidden text-[13px] text-mist md:inline">Viewing as</span>
          <RoleSwitch />
        </div>
      </div>
    </div>
  );
}
