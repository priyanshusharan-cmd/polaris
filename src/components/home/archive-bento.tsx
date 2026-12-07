import { Count, Sweep } from "./fx";
import { Arrow, Button, Card, Photo, TypeBadge } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { publishedResources } from "@/data/resources";
import type { Resource } from "@/lib/types";

const preferred = ["r-isea45-voyage", "d-larsemann-ctd", "m-aurora-maitri", "p-firn-dml", "d-kongsfjorden-mooring"];

function pick(): Resource[] {
  const withCover = publishedResources.filter((r) => r.cover);
  const first = preferred.flatMap((id) => withCover.find((r) => r.id === id) ?? []);
  const rest = withCover.filter((r) => !first.includes(r));
  return [...first, ...rest].slice(0, 5);
}

export function ArchiveBento() {
  const [lead, ...small] = pick();
  return (
    <section aria-labelledby="home-archive" className="bg-night py-24 md:py-28">
      <div className="wrap">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 id="home-archive" className="display text-[clamp(40px,5.5vw,76px)]">
              From the archive
            </h2>
            <p className="mt-4 max-w-[52ch] text-frost">
              <Count to={publishedResources.length} className="mono text-ice" /> published items from four decades of Indian expeditions, open to read and search.
            </p>
          </div>
          <Button href="/archive/" className="max-md:w-full">
            Search the archive <Arrow />
          </Button>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-4 md:grid-rows-2">
          {lead && (
            <Card href={`/archive/item/?id=${lead.id}`} className="min-h-[360px] md:col-span-2 md:row-span-2">
              <Photo
                base={lead.cover!}
                alt={`Cover image for ${lead.title}`}
                className="absolute inset-0"
                sizes="(max-width: 768px) 100vw, 50vw"
              />
              <div
                aria-hidden
                className="absolute inset-0 bg-[linear-gradient(0deg,rgba(5,13,22,0.94)_0%,rgba(5,13,22,0.35)_55%,transparent_100%)]"
              />
              <div className="absolute left-5 top-5">
                <TypeBadge type={lead.type} restricted={lead.access === "restricted"} />
              </div>
              <div className="absolute inset-x-0 bottom-0 p-6 md:p-8">
                <h3 className="display text-[clamp(28px,3.2vw,44px)] leading-[1.02]">{lead.title}</h3>
                <p className="mt-3 text-sm text-frost">
                  {lead.authors.join(", ")} <span className="text-mist">·</span>{" "}
                  <span className="mono text-xs text-mist">{formatDate(lead.date)}</span>
                </p>
              </div>
              <Sweep />
            </Card>
          )}
          {small.map((r) => (
            <Card key={r.id} href={`/archive/item/?id=${r.id}`}>
              <div className="flex h-full flex-col">
                <div className="relative">
                  <Photo base={r.cover!} alt={`Cover image for ${r.title}`} className="h-36" sizes="(max-width: 768px) 100vw, 25vw" />
                  <div className="absolute left-3 top-3">
                    <TypeBadge type={r.type} restricted={r.access === "restricted"} />
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="line-clamp-2 text-[17px] font-medium leading-snug tracking-[-0.01em]">{r.title}</h3>
                  <p className="mt-auto pt-3 text-[13px] text-mist">
                    <span className="line-clamp-1 text-frost">{r.authors.join(", ")}</span>
                    <span className="mono mt-1 block text-xs">{formatDate(r.date)}</span>
                  </p>
                </div>
              </div>
              <Sweep />
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
