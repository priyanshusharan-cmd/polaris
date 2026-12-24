import { photo, ratioOf, sizesFor, srcSet } from "@/data/photos";
import { formatHeight } from "@/lib/strata";
import type { Resource } from "@/lib/types";
import { MoveLink } from "../transition";

const kind = { report: "Report", dataset: "Dataset", publication: "Paper", media: "Photograph", activity: "Activity" } as const;

/**
 * A record tied to the line at the height it was collected. It opens as the instrument
 * comes down to it: the tie is drawn from the line, then the picture, then the words.
 */
export function Hang({
  r,
  side,
  x,
  w,
  ratio = "4 / 3",
  size = "md",
  className = "",
  ink,
}: {
  r: Resource;
  side: "left" | "right";
  /** left edge and width, in % of the page, on wide screens */
  x: number;
  w: number;
  ratio?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
  ink?: boolean;
}) {
  const type = r.type === "media" && r.kind === "video" ? "Film" : kind[r.type];
  const big = { sm: "text-[clamp(20px,1.55vw,25px)]", md: "text-[clamp(23px,2vw,32px)]", lg: "text-[clamp(27px,3vw,48px)]" }[size];
  return (
    <div className={`hang ${className}`} data-side={side} data-follow="0.46" data-height={r.heightM} style={{ "--wx": `${x}%`, "--ww": `${w}%` } as React.CSSProperties}>
      <span className="hang-line" aria-hidden />
      <article className="hang-body" data-ice-ink={ink ? "" : undefined}>
        {r.cover && (
          <div className="hang-photo" style={{ aspectRatio: ratio }} data-shared>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo(r.cover, 960)} srcSet={srcSet(r.cover)} sizes={sizesFor(r.cover, `(max-width: 1023px) 67vw, ${w}vw`, ratioOf(ratio))} alt="" loading="lazy" decoding="async" />
          </div>
        )}
        <div className="hang-text pt-4">
          <h3 className={`label leading-[1.12] ${big}`}>
            <MoveLink href={`/archive/item/?id=${r.id}`} shared=".hang-body" className="cover">
              <span className="hang-title">{r.title}</span>
            </MoveLink>
          </h3>
          <p className="mt-2 text-ink-2">
            {type}, <span className="tabular">{formatHeight(r.heightM)}</span>
            {r.access === "restricted" && ". Access on request"}
          </p>
        </div>
      </article>
    </div>
  );
}
