"use client";

import { useState } from "react";
import { BASE } from "@/lib/base";
import { MoveLink, useGo } from "../transition";
import { glideTo } from "../smooth-scroll";

const tries = ["aurora", "firn core", "sea ice", "penguins"];

export function Hero() {
  const go = useGo();
  const [q, setQ] = useState("");
  return (
    <section data-paint="sky" className="on-dark relative flex min-h-[100svh] flex-col justify-end pb-[9svh] pt-28 lg:justify-center lg:pb-0">
      <div className="wrap">
        <h1 className="display max-w-[74%] text-[clamp(50px,8.300vw,142px)] lg:max-w-[60%]">
          {["From the", "aurora to the", "sea floor"].map((l, i) => (
            <span key={l} className="block overflow-hidden pb-[0.1em] -mb-[0.1em]">
              <span className="block" style={{ animation: `line-up 1.1s var(--ease-out) ${0.15 + i * 0.11}s both` }}>{l}</span>
            </span>
          ))}
        </h1>
        <p className="rise mt-7 max-w-[72%] text-[clamp(17px,1.35vw,21px)] leading-[1.45] text-ink-2 sm:max-w-[46ch]" style={{ animationDelay: "0.65s" }}>
          India&apos;s polar scientists have measured the Antarctic, the Arctic and the Himalaya at every height. Polaris keeps what they found in one open archive.
        </p>
        <form
          role="search"
          action={`${BASE}/archive/`}
          className="rise mt-9 flex max-w-[74%] gap-2 sm:max-w-[520px]"
          style={{ animationDelay: "0.8s" }}
          onSubmit={(e) => {
            e.preventDefault();
            go(q.trim() ? `/archive/?q=${encodeURIComponent(q.trim())}` : "/archive/");
          }}
        >
          <label htmlFor="hero-q" className="sr-only">Search the archive</label>
          <input
            id="hero-q"
            name="q"
            type="search"
            value={q}
            maxLength={120}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search the archive"
            className="h-[54px] min-w-0 flex-1 rounded-[var(--radius)] bg-white px-4 text-[17px] font-medium text-[#0a1c3f] placeholder:text-[#546a86]"
          />
          <button className="btn btn-primary min-h-[54px] max-sm:px-4">Search</button>
        </form>
        <p className="rise mt-4 flex max-w-[74%] flex-wrap items-center gap-x-4 text-ink-2" style={{ animationDelay: "0.9s" }}>
          <span>Try</span>
          {tries.map((t) => (
            <MoveLink key={t} href={`/archive/?q=${encodeURIComponent(t)}`} className="inline-flex min-h-10 items-center underline decoration-line-strong hover:decoration-orange">
              {t}
            </MoveLink>
          ))}
        </p>
      </div>
      <button
        type="button"
        onClick={() => glideTo("#air", 1.8)}
        className="rise absolute bottom-7 hidden min-h-11 items-center gap-3 lg:flex"
        style={{ left: "calc(var(--line-x) + 26px)", animationDelay: "1.3s" }}
      >
        Follow the line down
      </button>
    </section>
  );
}
