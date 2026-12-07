"use client";

import { Bookmark, Heart, MessageCircle, Repeat2, Send, Share2, ThumbsDown, ThumbsUp } from "lucide-react";
import { Logo } from "@/components/nav";
import { photo } from "@/data/photos";
import type { Channel, Resource } from "@/lib/types";
import { fakeEngagement } from "./generate";

function Avatar({ size = 40 }: { size?: number }) {
  return (
    <span style={{ width: size, height: size }} className="inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-panel-2 to-night text-glacier ring-1 ring-line-strong" aria-hidden>
      <Logo className="h-1/2 w-1/2" />
    </span>
  );
}

function Rich({ text }: { text: string }) {
  const parts = text.split(/(#\w+|polaris\.ncpor\.in\S*)/g);
  return (
    <>
      {parts.map((p, i) =>
        /^(#|polaris\.)/.test(p) ? (
          <span key={i} className="text-glacier">
            {p}
          </span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

function Img({ r, className }: { r: Resource; className: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return r.cover ? <img src={photo(r.cover, 960)} alt="" className={`object-cover ${className}`} /> : <div className={`bg-panel-2 ${className}`} />;
}

const Name = () => <span className="text-[14px] font-semibold text-ice">NCPOR · Polar Outreach</span>;

export function PostPreview({ channel, text, r }: { channel: Channel; text: string; r: Resource }) {
  const e = fakeEngagement(r, channel);
  const body = <Rich text={text || " "} />;
  const row = "mono flex items-center gap-5 text-[12px] text-mist";
  if (channel === "instagram")
    return (
      <article className="overflow-hidden rounded-[var(--radius-lg)] border border-line bg-night">
        <header className="flex items-center gap-3 p-3">
          <Avatar size={34} />
          <div className="min-w-0 leading-tight">
            <Name />
            <p className="text-[12px] text-mist">Antarctica</p>
          </div>
        </header>
        <Img r={r} className="aspect-square w-full" />
        <div className="space-y-2 p-3">
          <div className="flex items-center gap-4 text-ice">
            <Heart size={20} aria-hidden /><MessageCircle size={20} aria-hidden /><Send size={20} aria-hidden />
            <Bookmark size={20} className="ml-auto" aria-hidden />
          </div>
          <p className="text-[13px] font-semibold text-ice">{e.a * 3} likes</p>
          <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed text-frost">{body}</p>
        </div>
      </article>
    );
  if (channel === "x")
    return (
      <article className="flex gap-3 rounded-[var(--radius-lg)] border border-line bg-night p-4">
        <Avatar />
        <div className="min-w-0 flex-1">
          <p className="truncate">
            <Name /> <span className="text-[13px] text-mist">@NCPOR_Outreach · now</span>
          </p>
          <p className="mt-1 whitespace-pre-wrap break-words text-[14px] leading-relaxed text-frost">{body}</p>
          <Img r={r} className="mt-3 aspect-[16/9] w-full rounded-[var(--radius)] border border-line" />
          <div className={`${row} mt-3 justify-between`}>
            <span className="inline-flex items-center gap-1.5"><MessageCircle size={15} aria-hidden />{e.c}</span>
            <span className="inline-flex items-center gap-1.5"><Repeat2 size={15} aria-hidden />{e.b}</span>
            <span className="inline-flex items-center gap-1.5"><Heart size={15} aria-hidden />{e.a}</span>
            <Share2 size={15} aria-hidden />
          </div>
        </div>
      </article>
    );
  if (channel === "linkedin")
    return (
      <article className="overflow-hidden rounded-[var(--radius-lg)] border border-line bg-night">
        <header className="flex items-center gap-3 p-4">
          <Avatar size={48} />
          <div className="leading-tight">
            <Name />
            <p className="text-[12px] text-mist">12,480 followers · Just now</p>
          </div>
        </header>
        <p className="whitespace-pre-wrap break-words px-4 pb-3 text-[14px] leading-relaxed text-frost">{body}</p>
        <Img r={r} className="aspect-[16/9] w-full" />
        <div className={`${row} justify-between border-t border-line p-3`}>
          <span className="inline-flex items-center gap-1.5"><ThumbsUp size={15} aria-hidden />{e.a}</span>
          <span>{e.c} comments · {e.b} reposts</span>
        </div>
      </article>
    );
  if (channel === "youtube")
    return (
      <article className="rounded-[var(--radius-lg)] border border-line bg-night p-4">
        <header className="flex items-center gap-3">
          <Avatar size={36} />
          <div className="leading-tight">
            <Name />
            <p className="text-[12px] text-mist">1 minute ago</p>
          </div>
        </header>
        <p className="mt-3 whitespace-pre-wrap break-words text-[14px] leading-relaxed text-frost">{body}</p>
        <Img r={r} className="mt-3 aspect-[16/9] w-full rounded-[var(--radius)]" />
        <div className={`${row} mt-3`}>
          <span className="inline-flex items-center gap-1.5"><ThumbsUp size={15} aria-hidden />{e.a}</span>
          <ThumbsDown size={15} aria-hidden />
          <span className="inline-flex items-center gap-1.5"><MessageCircle size={15} aria-hidden />{e.c}</span>
        </div>
      </article>
    );
  const [headline, ...rest] = (text || " ").split("\n\n");
  return (
    <article className="overflow-hidden rounded-[var(--radius-lg)] border border-line bg-night">
      <Img r={r} className="aspect-[16/9] w-full" />
      <div className="p-5">
        <p className="eyebrow">News · NCPOR Polaris</p>
        <h3 className="display mt-3 text-3xl leading-tight text-ice">{headline}</h3>
        <p className="mt-3 whitespace-pre-wrap break-words text-[14px] leading-relaxed text-frost">{rest.join("\n\n")}</p>
      </div>
    </article>
  );
}
