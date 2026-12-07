import { GraduationCap, FlaskConical, Megaphone } from "lucide-react";
import { DrawUnderline, Sweep } from "./fx";
import { Arrow, Card } from "@/components/ui";

const audiences = [
  {
    icon: GraduationCap,
    title: "Students and teachers",
    text: "Plain-language reports, photographs and datasets sorted by expedition, ready for a classroom or a project.",
    href: "/archive/",
    cta: "Browse the archive",
  },
  {
    icon: FlaskConical,
    title: "Researchers",
    text: "Deposit results once, track review status, and manage access to datasets that need approval before release.",
    href: "/upload/",
    cta: "Upload a resource",
  },
  {
    icon: Megaphone,
    title: "Media and outreach",
    text: "Turn a published item into drafted posts for each channel and schedule them from one calendar.",
    href: "/studio/",
    cta: "Open the outreach studio",
  },
];

export function Audiences() {
  return (
    <section aria-labelledby="home-audiences" className="bg-night py-24 md:py-28">
      <div className="wrap">
        <h2 id="home-audiences" className="display text-[clamp(40px,5.5vw,76px)]">
          Built for three audiences
        </h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {audiences.map(({ icon: Icon, title, text, href, cta }) => (
            <Card key={title} href={href} className="bg-panel">
              <div className="flex h-full min-h-[300px] flex-col p-7">
                <span className="grid h-12 w-12 place-items-center rounded-full border border-line-strong text-glacier transition-colors duration-300 group-hover:border-glacier/60 group-hover:bg-glacier/10">
                  <Icon size={22} aria-hidden />
                </span>
                <h3 className="display mt-8 text-3xl">{title}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-frost">{text}</p>
                <span className="mt-auto flex min-h-11 items-center pt-6 text-[15px] font-medium text-ice">
                  <span className="relative">{cta}<DrawUnderline /></span>&nbsp;<Arrow />
                </span>
              </div>
              <Sweep />
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
