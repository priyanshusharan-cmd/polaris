"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { usePolaris } from "@/lib/store";
import type { Role } from "@/lib/types";
import { Logo } from "./logo";
import { MoveLink } from "./transition";

/* Public site: four places to go. Everything that changes data lives in the workspace. */
const links = [
  { href: "/expeditions/", label: "Expeditions" },
  { href: "/archive/", label: "Archive" },
  { href: "/gallery/", label: "Gallery" },
  { href: "/activities/", label: "Activities" },
];

export const workspaceLinks: { href: string; label: string; roles?: Role[] }[] = [
  { href: "/upload/", label: "Add a record" },
  { href: "/admin/", label: "Review" },
  { href: "/studio/", label: "Outreach" },
  { href: "/analytics/", label: "Numbers" },
];

const workspaceHome: Record<Role, string> = { visitor: "/upload/", researcher: "/upload/", admin: "/admin/" };

export function Nav() {
  const pathname = usePathname() ?? "/";
  const { role } = usePolaris();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.documentElement.style.overflow = "hidden";
    addEventListener("keydown", key);
    return () => {
      document.documentElement.style.overflow = "";
      removeEventListener("keydown", key);
    };
  }, [open]);

  const inWorkspace = workspaceLinks.some((l) => pathname.startsWith(l.href));

  return (
    <header className={clsx("site-nav fixed inset-x-0 top-0 z-50", open && "on-dark")}>
      <div className="nav-veil" aria-hidden />
      <nav className="wrap relative z-10 flex h-[72px] items-center gap-8" aria-label="Main">
        <MoveLink href="/" className="flex min-h-11 items-center gap-2.5" aria-label="Polaris, home">
          <Logo className="h-9 w-[30px]" />
          <span className="label pt-0.5 text-[21px]">Polaris</span>
        </MoveLink>
        <ul className="ml-4 hidden items-center lg:flex">
          {links.map((l) => (
            <li key={l.href}>
              <MoveLink href={l.href} aria-current={pathname.startsWith(l.href) ? "page" : undefined} className="nav-link inline-flex h-[72px] items-center px-3.5 pt-0.5 text-[16px] font-medium">
                {l.label}
              </MoveLink>
            </li>
          ))}
        </ul>
        <MoveLink href={workspaceHome[role]} aria-current={inWorkspace ? "page" : undefined} className="btn btn-ghost ml-auto !hidden min-h-[42px] lg:!inline-flex">
          Workspace
        </MoveLink>
        <button
          ref={button}
          type="button"
          className="relative ml-auto inline-flex h-11 w-11 items-center justify-center lg:hidden"
          aria-expanded={open}
          aria-controls="menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((o) => !o)}
        >
          {[0, 1].map((i) => (
            <span
              key={i}
              aria-hidden
              className="absolute h-0.5 w-6 bg-current transition-transform duration-300 ease-[var(--ease-out)]"
              style={{ transform: open ? `rotate(${i ? -45 : 45}deg)` : `translateY(${i ? 4.5 : -4.5}px)` }}
            />
          ))}
        </button>
      </nav>

      <div
        ref={panel}
        id="menu"
        inert={!open}
        className="on-dark fixed inset-0 overflow-y-auto bg-[#0d2f85] pt-[88px] transition-[clip-path] duration-500 ease-[var(--ease-out)] lg:hidden"
        style={{ clipPath: open ? "inset(0)" : "inset(0 0 100% 0)" }}
      >
        <span aria-hidden className="absolute bottom-0 top-0 w-0.5 bg-orange" style={{ left: "var(--line-x)" }} />
        <div className="wrap flex min-h-full flex-col pb-10">
          <ul>
            {links.map((l) => (
              <li key={l.href}>
                <MoveLink href={l.href} className="display flex min-h-[74px] items-center text-[46px]">{l.label}</MoveLink>
              </li>
            ))}
          </ul>
          <p className="mt-10 text-ink-3">Workspace</p>
          <ul className="mt-1">
            {workspaceLinks.map((l) => (
              <li key={l.href}>
                <MoveLink href={l.href} className="flex min-h-12 items-center text-[21px] text-ink-2">{l.label}</MoveLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </header>
  );
}
