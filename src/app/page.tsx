import { expeditions } from "@/data/expeditions";
import { publishedResources, resourceById } from "@/data/resources";
import { layerOf } from "@/lib/strata";
import type { ResourceStatus, Stratum } from "@/lib/types";
import { Hang } from "@/components/home/hang";
import { Hero } from "@/components/home/hero";
import { Stations } from "@/components/home/stations";
import { Tag } from "@/components/home/tag";
import { Trace } from "@/components/home/trace";
import { StatusMark } from "@/components/status-mark";
import { MoveLink } from "@/components/transition";

const rec = (id: string) => resourceById(id)!;
const seasons = [...expeditions].sort((a, b) => b.startDate.localeCompare(a.startDate));

function LayerTitle({ id, children }: { id: Stratum; children: React.ReactNode }) {
  const l = layerOf(id);
  const n = publishedResources.filter((r) => r.stratum === id).length;
  return (
    <div className="layer-title" data-follow="0.5" id={id}>
      <h2 className="display">
        {l.name} <span lang="hi" className="deva">{l.hindi}</span>
      </h2>
      <p>{children}</p>
      <MoveLink href={`/archive/?layer=${id}`} className="btn btn-ghost">
        {n === 1 ? "See the 1 record" : `See all ${n} records`}
      </MoveLink>
    </div>
  );
}

const steps: { status: ResourceStatus; title: string; text: string }[] = [
  { status: "submitted", title: "Send it", text: "A researcher adds the file, the authors and the height it came from." },
  { status: "under_review", title: "Check it", text: "A second person reads it, then approves it or says what to change." },
  { status: "published", title: "Publish it", text: "It takes its place on the line, open to read or open on request." },
];

export default function Home() {
  return (
    <div data-scene="section" className="overflow-x-clip">
      <Tag />
      <Hero />

      <section data-paint="sky" className="on-dark relative pb-[24svh]">
        <div className="wrap pt-[16svh]">
          <LayerTitle id="air">Satellites, aurora cameras and drones look down and look up. This is what they brought back from above the ground.</LayerTitle>
        </div>
        <div className="relative mt-[14svh] grid gap-y-[15svh] lg:gap-y-[9svh]">
          <Hang r={rec("d-sea-ice-extent")} side="left" x={5} w={38} ratio="16 / 10" size="lg" />
          <Hang r={rec("m-orbit-aurora")} side="right" x={76} w={19} ratio="4 / 5" size="sm" className="lg:-mt-[24svh]" />
          <Hang r={rec("m-aurora-maitri")} side="left" x={16} w={40} ratio="16 / 10" size="lg" />
          <Hang r={rec("m-glacier-front")} side="right" x={76} w={19} ratio="1 / 1" size="sm" className="lg:-mt-[10svh]" />
        </div>
      </section>

      <Stations />

      <section aria-label="Ice" data-paint="ice" className="on-light relative pb-[26svh]">
        <div className="wrap pt-[12svh]">
          <LayerTitle id="ice">Snow falls, packs down and stays. At thirty centimetres a year, India&apos;s first expedition in 1981 now lies about fourteen metres under this one.</LayerTitle>
        </div>
        <ol className="relative mt-[12svh]">
          {seasons.map((e) => {
            const years = 2026 - Number(e.startDate.slice(0, 4));
            return (
              <li key={e.id} className="hang season" data-side="left" data-follow="0.46" data-height={-(years * 0.3 + 0.2).toFixed(1)} style={{ "--wx": "5%", "--ww": "52%", "--tie": "clamp(26px, 3vw, 46px)" } as React.CSSProperties}>
                <span className="hang-line" aria-hidden />
                <MoveLink href={`/expeditions/#${e.id}`} className="hang-body season-row" data-ice-ink="">
                  <span className="season-year display tabular">{e.season.replace("Summer ", "")}</span>
                  <span className="hang-text">
                    <span className="label block text-[clamp(19px,1.700vw,27px)] leading-[1.150]"><span className="hang-title">{e.name}</span></span>
                    <span className="mt-1.5 block text-ink-2">{e.highlights.join(", ")}</span>
                  </span>
                </MoveLink>
              </li>
            );
          })}
        </ol>
        <div className="relative mt-[16svh]">
          <Hang r={rec("p-firn-dml")} side="left" x={14} w={42} ratio="16 / 9" size="lg" ink />
        </div>
      </section>

      <section aria-label="Sea" data-edge="sea" data-paint="sea" className="on-dark relative">
        <div className="wrap pt-[26svh]">
          <LayerTitle id="sea">Under the ice shelf the instrument reads the water as it falls: how warm, how salt. On the way back up, its bottles bring some home.</LayerTitle>
        </div>
        <div className="relative mt-[14svh] pb-[30svh]">
          <Trace />
          <div className="relative grid gap-y-[52svh] pt-[6svh]">
            <Hang r={rec("p-southern-ocean-carbon")} side="right" x={76} w={19} ratio="4 / 5" size="sm" />
            <Hang r={rec("d-kongsfjorden-mooring")} side="right" x={76} w={19} ratio="1 / 1" size="sm" />
            <Hang r={rec("d-larsemann-ctd")} side="right" x={76} w={19} ratio="4 / 5" size="sm" />
          </div>
        </div>
      </section>

      <section aria-label="Bed" data-edge="bed" data-paint="bed" className="on-bed relative">
        <div className="wrap pt-[20svh]">
          <LayerTitle id="bed">Mud settles a few millimetres in a century, and keeps everything that fell with it. The oldest records are down here.</LayerTitle>
        </div>
        <div className="relative mt-[12svh] grid gap-y-[12svh]">
          <Hang r={rec("d-schirmacher-cores")} side="right" x={76} w={19} ratio="4 / 5" size="sm" className="lg:-mt-[34svh]" />
          <Hang r={rec("p-enderby-core")} side="left" x={5} w={46} ratio="16 / 9" size="lg" />
        </div>
        <div className="wrap pb-[8svh] pt-[20svh]">
          <h2 className="display max-w-[76%] text-[clamp(40px,5.600vw,92px)] lg:max-w-[58%]">Add what you found</h2>
          <ol className="mt-12 grid max-w-[76%] gap-x-10 gap-y-9 lg:max-w-[58%] lg:grid-cols-3">
            {steps.map((s) => (
              <li key={s.title}>
                <StatusMark status={s.status} className="h-[22px] w-[60px] text-orange" />
                <h3 className="label mt-4 text-[23px]">{s.title}</h3>
                <p className="mt-1.5 text-ink-2">{s.text}</p>
              </li>
            ))}
          </ol>
          <MoveLink href="/upload/" className="btn btn-primary mt-11">Add a record</MoveLink>
        </div>
      </section>
    </div>
  );
}
