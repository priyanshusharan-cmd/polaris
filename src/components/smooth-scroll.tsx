"use client";

import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { onTick } from "@/lib/ticker";

let lenis: Lenis | null = null;

/** Scroll to a page position on the site's own easing, or at once when motion is reduced. */
export function glideTo(target: number | string, seconds = 1.6) {
  if (lenis) return lenis.scrollTo(target, { duration: seconds, easing: (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2), force: true });
  const y = typeof target === "number" ? target : (document.querySelector(target)?.getBoundingClientRect().top ?? 0) + scrollY;
  scrollTo({ top: y });
}

export function SmoothScroll() {
  const pathname = usePathname();
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const l = new Lenis({ lerp: 0.105, wheelMultiplier: 1, anchors: true });
    lenis = l;
    const off = onTick(0, (t) => l.raf(t));
    return () => {
      off();
      l.destroy();
      lenis = null;
    };
  }, []);
  useEffect(() => {
    if (!location.hash) lenis?.scrollTo(0, { immediate: true, force: true });
  }, [pathname]);
  return null;
}
