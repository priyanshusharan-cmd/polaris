"use client";

import { usePathname } from "next/navigation";
import { LIVE } from "@/lib/api";
import { usePolaris } from "@/lib/store";
import type { Role } from "@/lib/types";
import { workspaceLinks } from "./nav";
import { MoveLink } from "./transition";

const roles: { id: Role; label: string }[] = [
  { id: "visitor", label: "Visitor" },
  { id: "researcher", label: "Researcher" },
  { id: "admin", label: "Admin" },
];

/** Sits on the snow under every workspace header, then rides along beneath the navigation. */
export function WorkspaceBar() {
  const pathname = usePathname() ?? "";
  const { role, setRole, user, signOut } = usePolaris();
  return (
    <div className="workbar">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-2">
        <nav aria-label="Workspace" className="-mx-3 flex max-w-full overflow-x-auto [scrollbar-width:none]">
          {workspaceLinks.map((l) => (
            <MoveLink key={l.href} href={l.href} aria-current={pathname.startsWith(l.href) ? "page" : undefined} className="work-link">{l.label}</MoveLink>
          ))}
        </nav>
        {LIVE ? (
          user ? (
            <p className="flex items-center gap-3 text-ink-2">
              <span>{user.name}, {user.role}</span>
              <button type="button" className="inline-flex min-h-11 items-center font-medium text-ink underline decoration-line-strong hover:decoration-orange" onClick={() => void signOut()}>Sign out</button>
            </p>
          ) : (
            <MoveLink href="/signin/" className="btn btn-ghost min-h-[42px]">Sign in</MoveLink>
          )
        ) : (
          <div className="flex items-center gap-3" role="group" aria-label="Try the demo as">
            <span className="text-ink-3 max-sm:sr-only">Try it as</span>
            <div className="flex rounded-[var(--radius)] shadow-[inset_0_0_0_1.5px_var(--line)]">
              {roles.map((r) => (
                <button key={r.id} type="button" aria-pressed={role === r.id} onClick={() => setRole(r.id)} className="choice !min-h-[42px] !shadow-none">{r.label}</button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
