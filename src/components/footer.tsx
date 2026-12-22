"use client";

import { usePathname } from "next/navigation";
import { glideTo } from "./smooth-scroll";
import { MoveLink } from "./transition";

const columns = [
  { title: "Archive", links: [["/archive/", "All records"], ["/expeditions/", "Expeditions"], ["/gallery/", "Gallery"], ["/activities/", "Activities"]] },
  { title: "Workspace", links: [["/upload/", "Add a record"], ["/admin/", "Review"], ["/studio/", "Outreach"], ["/analytics/", "Numbers"]] },
] as const;

/** Every page ends in the sediment. */
export function Footer() {
  const home = usePathname() === "/";
  return (
    <footer data-edge={home ? undefined : "bed"} data-paint={home ? undefined : "bed"} className={home ? "on-bed" : "on-bed mt-28"}>
      <div className={home ? "wrap pb-10 pt-16" : "wrap pb-10 pt-28"}>
        <div className="grid gap-12 md:grid-cols-[1.5fr_1fr_1fr] lg:grid-cols-[2.2fr_1fr_1fr]">
          <div>
            <p className="display text-[clamp(40px,5vw,72px)]">
              Polaris <span lang="hi" className="deva font-medium text-ink-3">ध्रुव</span>
            </p>
            <p className="mt-4 max-w-[46ch] text-ink-2">
              Built for Smart India Hackathon problem SIH26063, for the National Centre for Polar and Ocean Research. The records here are samples, written to show how the archive works.
            </p>
            <button type="button" onClick={() => glideTo(0, 3.2)} className="btn btn-ghost mt-8">
              Haul the line back up
            </button>
          </div>
          {columns.map((c) => (
            <nav key={c.title} aria-label={`${c.title}, at the foot of the page`}>
              <p className="label text-ink-3">{c.title}</p>
              <ul className="mt-2">
                {c.links.map(([href, label]) => (
                  <li key={href}>
                    <MoveLink href={href} className="inline-flex min-h-10 items-center hover:underline">{label}</MoveLink>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-16 flex flex-col gap-x-8 gap-y-2 border-t border-line pt-6 text-[15px] text-ink-3 md:flex-row md:justify-between">
          <p>Made by <a className="underline" href="https://github.com/priyanshusharan-cmd">Priyanshu Sharan</a></p>
          <p>
            Photographs from <a className="underline" href="https://commons.wikimedia.org">Wikimedia Commons</a> and NASA.{" "}
            <a className="underline" href="https://github.com/priyanshusharan-cmd/polaris">Source on GitHub</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
