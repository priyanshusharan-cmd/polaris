import { GraduationCap, FlaskConical, Megaphone } from "lucide-react";
import { Card } from "@/components/ui";
import { Reveal, SplitReveal } from "@/components/fx";

const audiences = [
  {
    icon: GraduationCap,
    title: "Students and teachers",
    text: "Plain-language reports, photographs and datasets sorted by expedition, ready for a classroom or a project.",
  },
  {
    icon: FlaskConical,
    title: "Researchers",
    text: "Deposit results once, track review status, and manage access to datasets that need approval before release.",
  },
  {
    icon: Megaphone,
    title: "Media and outreach",
    text: "Turn a published item into drafted posts for each channel and schedule them from one calendar.",
  },
];

export function Audiences() {
  return (
    <section aria-labelledby="home-audiences" className="bg-night py-24 md:py-28">
      <div className="wrap">
        <h2 id="home-audiences" className="display text-[clamp(34px,4.6vw,68px)]">
          <SplitReveal inView segments="Built for three audiences" />
        </h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {audiences.map(({ icon: Icon, title, text }, i) => (
            <Reveal key={title} delay={i * 0.14} y={56} className="h-full">
              <Card className="h-full bg-panel">
                <div className="flex h-full min-h-[280px] flex-col p-7">
                  <span className="grid h-12 w-12 place-items-center rounded-full border border-line-strong text-glacier">
                    <Icon size={22} aria-hidden />
                  </span>
                  <h3 className="display mt-8 text-[clamp(24px,2.4vw,32px)]">{title}</h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-frost">{text}</p>
                </div>
              </Card>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
