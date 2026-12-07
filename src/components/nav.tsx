"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import clsx from "clsx";
import { Menu, X } from "lucide-react";
import { usePolaris } from "@/lib/store";
import type { Role } from "@/lib/types";

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden fill="none">
      <circle cx="16" cy="16" r="14.5" stroke="currentColor" strokeOpacity="0.35" />
      <circle cx="16" cy="16" r="9" stroke="currentColor" strokeOpacity="0.6" />
      <path d="M16 3.5 18 14 28.5 16 18 18 16 28.5 14 18 3.5 16 14 14Z" fill="currentColor" />
    </svg>
  );
}

const links = [
  { href: "/expeditions/", label: "Expeditions" },
  { href: "/archive/", label: "Archive" },
  { href: "/gallery/", label: "Gallery" },
  { href: "/studio/", label: "Outreach studio" },
  { href: "/analytics/", label: "Analytics" },
];

const roleLinks: Record<Role, { href: string; label: string } | null> = {
  visitor: null,
  researcher: { href: "/upload/", label: "Upload" },
  admin: { href: "/admin/", label: "Review queue" },
};

const roles: { id: Role; label: string }[] = [
  { id: "visitor", label: "Visitor" },
  { id: "researcher", label: "Researcher" },
  { id: "admin", label: "Admin" },
];

export function RoleSwitch({ className }: { className?: string }) {
  const { role, setRole } = usePolaris();
  return (
    <div
      role="radiogroup"
      aria-label="View the portal as"
      className={clsx("relative flex rounded-full border border-line bg-night/60 p-1", className)}
    >
      {roles.map((r) => (
        <button
          key={r.id}
          role="radio"
          aria-checked={role === r.id}
          onClick={() => setRole(r.id)}
          className={clsx(
            "relative z-10 min-h-9 rounded-full px-3 text-[13px] transition-colors duration-200",
            role === r.id ? "text-night" : "text-frost hover:text-ice",
          )}
        >
          {role === r.id && (
            <motion.span
              layoutId="role-pill"
              className="absolute inset-0 -z-10 rounded-full bg-ice"
              transition={{ type: "spring", stiffness: 500, damping: 38 }}
            />
          )}
          {r.label}
        </button>
      ))}
    </div>
  );
}

export function Nav() {
  const pathname = usePathname();
  const { role } = usePolaris();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  const extra = roleLinks[role];
  const all = extra ? [...links, extra] : links;

  return (
    <>
      <header
        className={clsx(
          "fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-300",
          scrolled || open ? "border-b border-line bg-night/70 backdrop-blur-xl" : "border-b border-transparent",
        )}
      >
        <nav className="wrap flex h-[68px] items-center justify-between gap-6" aria-label="Main">
          <Link href="/" className="group flex min-h-11 items-center gap-2.5 text-ice" aria-label="Polaris home">
            <Logo className="h-7 w-7 transition-transform duration-500 ease-[var(--ease-out)] group-hover:rotate-45" />
            <span className="text-[17px] font-semibold tracking-[-0.02em]">Polaris</span>
          </Link>

          <ul className="hidden items-center gap-1 lg:flex">
            {all.map((l) => {
              const active = pathname?.startsWith(l.href);
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className={clsx(
                      "relative inline-flex min-h-11 items-center px-3 text-[14px] transition-colors duration-200",
                      active ? "text-ice" : "text-frost hover:text-ice",
                    )}
                  >
                    {l.label}
                    <span
                      className={clsx(
                        "absolute inset-x-3 bottom-2 h-px origin-left bg-glacier transition-transform duration-300 ease-[var(--ease-out)]",
                        active ? "scale-x-100" : "scale-x-0",
                      )}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="hidden lg:block">
            <RoleSwitch />
          </div>

          <button
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line text-ice lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </nav>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-40 bg-night/95 pt-[88px] backdrop-blur-xl lg:hidden"
          >
            <div className="wrap flex h-full flex-col pb-10">
              <ul className="flex flex-col">
                {all.map((l, i) => (
                  <motion.li
                    key={l.href}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.04 * i, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <Link href={l.href} className="display flex min-h-14 items-center border-b border-line text-[34px]">
                      {l.label}
                    </Link>
                  </motion.li>
                ))}
              </ul>
              <div className="mt-auto">
                <p className="eyebrow mb-3">View as</p>
                <RoleSwitch className="w-fit" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
