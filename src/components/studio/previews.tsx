"use client";

import { useEffect, useRef } from "react";
import { Logo } from "@/components/logo";
import type { Channel, Resource } from "@/lib/types";
import { cardSize, drawCard } from "./card";

/** The very picture that will be saved */
function Card({ channel, r }: { channel: Channel; r: Resource }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, h] = cardSize[channel];
  useEffect(() => {
    let live = true;
    drawCard(r, channel).then((el) => {
      if (!live) return;
      el.className = "block h-full w-full";
      box.current?.replaceChildren(el);
    }, () => {});
    return () => void (live = false);
  }, [r, channel]);
  return <div ref={box} role="img" aria-label={`Picture for the post: ${r.title}`} className="loading !rounded-none" style={{ aspectRatio: `${w} / ${h}` }} />;
}

/** Roughly how the post will sit in each place: the order of parts and the crop, not a copy of the app. */
export function PostPreview({ channel, text, r }: { channel: Channel; text: string; r: Resource }) {
  const picture = <Card channel={channel} r={r} />;
  const words = text.split(/(#[\p{L}\p{N}_]+|priyanshusharan-cmd\.github\.io\S*)/gu).map((p, i) => (i % 2 ? <span key={i} className="text-blue">{p}</span> : p));
  if (channel === "website") {
    const [head, ...rest] = text.split("\n\n");
    return (
      <article className="sheet overflow-hidden">
        {picture}
        <div className="p-6">
          <h3 className="label text-[26px] leading-[1.1] [overflow-wrap:anywhere]">{head}</h3>
          <p className="mt-3 whitespace-pre-wrap text-ink-2 [overflow-wrap:anywhere]">{rest.join("\n\n")}</p>
        </div>
      </article>
    );
  }
  const copy = <p className="whitespace-pre-wrap p-5 text-[16px] leading-[1.45] [overflow-wrap:anywhere]">{words}</p>;
  return (
    <article className="sheet overflow-hidden">
      <header className="flex items-center gap-3 px-5 py-4">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-[#0d2f85] text-white"><Logo className="h-6 w-5" /></span>
        <span className="label">Polaris</span>
      </header>
      {channel === "instagram" ? <>{picture}{copy}</> : <><div className="-mt-5">{copy}</div>{picture}</>}
    </article>
  );
}
