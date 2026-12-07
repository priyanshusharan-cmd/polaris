import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { Button, PageHeader } from "@/components/ui";
import { Reveal, SplitReveal } from "@/components/fx";
import credits from "../../../public/img/credits.json";

export const metadata: Metadata = { title: "About" };

const team = ["Pratyush Ojha", "Preet S Malpani", "Prerit Jain", "Priyanshu Sharan"];

const uml: [string, string][] = [
  ["Use case: Browse / Search archive", "/archive, /archive/item"],
  ["Use case: Request dataset access («extend»)", "Restricted item → request form"],
  ["Use case: Upload resource («include» login/role)", "/upload (Researcher)"],
  ["Use case: Review / approve", "/admin (Admin)"],
  ["Use case: Generate & schedule outreach post", "/studio"],
  ["Use case: View analytics", "/analytics"],
  ["Class diagram", "src/lib/types.ts"],
  ["State diagram (Resource lifecycle)", "src/lib/workflow.ts, status chips, admin board"],
  ["Sequence: upload → review → publish → post", "The demo flow across /upload → /admin → /studio"],
];

export default function AboutPage() {
  return (
    <>
      <PageHeader
        title="A shared shelf for polar science"
        lede="Polaris is a prototype outreach portal and knowledge repository for India's polar research, built to the Smart India Hackathon SIH26063 problem statement for NCPOR, Ministry of Earth Sciences."
      />

      <section aria-labelledby="about-project" className="pb-20 md:pb-24">
        <div className="wrap grid gap-10 md:grid-cols-2 md:gap-16">
          <div>
            <h2 id="about-project" className="display text-[clamp(34px,4.6vw,68px)]">
              <SplitReveal inView segments="The project" />
            </h2>
            <Reveal as="p" delay={0.1} className="mt-5 max-w-[56ch] leading-relaxed text-frost">
              Decades of Antarctic, Arctic and Himalayan data sit in scattered reports and drives. SIH26063 asks for one
              place where scientists deposit results, an administrator reviews them, and outreach staff turn them into
              public stories.
            </Reveal>
            <Reveal as="p" delay={0.2} className="mt-4 max-w-[56ch] leading-relaxed text-frost">
              This frontend is the mini project for Object Oriented Modelling at BMS College of Engineering, Computer
              Science and Engineering. It runs on mock data only, with no backend, and mirrors the UML diagrams from the
              report.
            </Reveal>
            <Reveal delay={0.3} className="mt-8">
              <Button href="/archive/" className="max-md:w-full">
                Explore the archive
              </Button>
            </Reveal>
          </div>
          <div>
            <h2 className="display text-[clamp(34px,4.6vw,68px)]">
              <SplitReveal inView segments="The team" />
            </h2>
            <ul className="mt-5 border-t border-line">
              {team.map((n, i) => (
                <Reveal as="li" key={n} delay={i * 0.1} y={16} className="border-b border-line"><div
                  className="group flex min-h-14 items-center justify-between px-1 text-lg transition-[padding,color] duration-300 ease-[var(--ease-out)] hover:pl-3"
                >
                  <span>{n}</span>
                  <span className="tabular text-xs text-mist transition-colors group-hover:text-glacier">0{i + 1}</span>
                </div></Reveal>
              ))}
            </ul>
            <p className="mt-4 text-sm text-mist">BMSCE, Computer Science and Engineering</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="about-uml" className="bg-deep py-20 md:py-24">
        <div className="wrap">
          <h2 id="about-uml" className="display text-[clamp(34px,4.6vw,68px)]">
            <SplitReveal inView segments="Where the diagrams show up" />
          </h2>
          <p className="mt-4 max-w-[56ch] text-frost">Where each diagram in the report shows up in the running prototype.</p>
          <Reveal className="mt-8 overflow-hidden rounded-[var(--radius-lg)] border border-line" y={40}>
            <table className="w-full border-collapse text-left text-sm md:text-[15px]">
              <thead className="bg-panel text-mist">
                <tr>
                  <th scope="col" className="px-4 py-3 text-sm font-normal md:px-6">Diagram</th>
                  <th scope="col" className="px-4 py-3 text-sm font-normal md:px-6">Where it shows</th>
                </tr>
              </thead>
              <tbody>
                {uml.map(([a, b]) => (
                  <tr key={a} className="border-t border-line transition-colors duration-200 hover:bg-white/[0.03]">
                    <th scope="row" className="px-4 py-4 align-top font-normal text-ice md:px-6">{a}</th>
                    <td className="px-4 py-4 align-top text-frost md:px-6">{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Reveal>
        </div>
      </section>

      <section id="credits" aria-labelledby="about-credits" className="scroll-mt-24 py-20 md:py-24">
        <div className="wrap">
          <h2 id="about-credits" className="display text-[clamp(34px,4.6vw,68px)]">
            <SplitReveal inView segments="Photo credits" />
          </h2>
          <p className="mt-4 max-w-[56ch] text-frost">
            Stand-in photographs from Wikimedia Commons, used under the licences listed here.
          </p>
          <ul className="mt-8 grid gap-x-10 md:grid-cols-2">
            {credits.photos.map((c, i) => (
              <Reveal as="li" key={c.id} delay={(i % 2) * 0.1} y={16} className="border-t border-line"><div className="flex flex-col gap-1 py-4">
                <span className="text-ice">{c.alt}</span>
                <span className="text-sm text-frost">{c.by}</span>
                <span className="mt-1 flex flex-wrap items-center gap-x-4 text-sm">
                  <a href={c.licenceUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-xs text-mist transition-colors hover:text-ice">
                    {c.licence}
                  </a>
                  <a href={c.page} target="_blank" rel="noreferrer" className="group inline-flex min-h-11 items-center gap-1.5 text-glacier">
                    <span className="underline-offset-4 group-hover:underline">View on {c.source}</span>
                    <ExternalLink size={14} aria-hidden className="transition-transform duration-200 group-hover:-translate-y-px group-hover:translate-x-px" />
                  </a>
                </span>
              </div></Reveal>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
