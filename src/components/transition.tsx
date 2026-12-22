"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, startTransition, useCallback, useContext, useEffect, useRef } from "react";

/**
 * Page changes run inside the browser's View Transitions, so a photograph in a list can become the
 * photograph at the top of its page. Browsers without them simply navigate.
 */
type Go = (href: string, from?: HTMLElement | null) => void;
const Ctx = createContext<Go>(() => {});
export const useGo = () => useContext(Ctx);

export function TransitionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const arrived = useRef<(() => void) | null>(null);

  useEffect(() => {
    arrived.current?.();
    arrived.current = null;
  }, [pathname]);

  const go = useCallback<Go>(
    (href, from) => {
      const push = () => startTransition(() => router.push(href));
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!document.startViewTransition || calm || document.hidden) return push();
      document.querySelectorAll<HTMLElement>("[data-shared]").forEach((e) => (e.style.viewTransitionName = ""));
      const shared = from?.querySelector<HTMLElement>("[data-shared]");
      if (shared) shared.style.viewTransitionName = "record";
      const t = document.startViewTransition(
        () =>
          new Promise<void>((ok) => {
            arrived.current = () => {
              if (shared) shared.style.viewTransitionName = "";
              ok();
            };
            setTimeout(ok, 1500);
            push();
          }),
      );
      t.ready.catch(() => {});
      t.finished.catch(() => {});
    },
    [router],
  );
  return <Ctx.Provider value={go}>{children}</Ctx.Provider>;
}

/** Link that carries its picture (the element marked `data-shared`) to the next page. */
export function MoveLink({ href, onClick, shared, ...rest }: React.ComponentProps<typeof Link> & { shared?: string }) {
  const go = useGo();
  return (
    <Link
      href={href}
      {...rest}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        go(String(href), shared ? e.currentTarget.closest<HTMLElement>(shared) : e.currentTarget);
      }}
    />
  );
}
