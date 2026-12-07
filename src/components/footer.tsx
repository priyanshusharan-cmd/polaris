import Link from "next/link";
import { Logo } from "./nav";

const links = [
  { href: "/expeditions/", label: "Expeditions" },
  { href: "/archive/", label: "Archive" },
  { href: "/gallery/", label: "Gallery" },
  { href: "/about/", label: "About" },
  { href: "/studio/", label: "Workspace" },
];

export function Footer() {
  return (
    <footer className="relative border-t border-line bg-deep">
      <div className="wrap flex flex-col gap-10 py-14 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex items-center gap-2.5 text-ice">
            <Logo className="h-7 w-7" />
            <span className="text-[17px] font-semibold tracking-[-0.02em]">Polaris</span>
          </div>
          <p className="mt-4 max-w-[38ch] text-sm leading-relaxed text-mist">
            Outreach portal and knowledge repository for India&apos;s polar science. A prototype for Smart India
            Hackathon problem SIH26063.
          </p>
        </div>
        <ul className="flex flex-wrap gap-x-6 gap-y-1">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="inline-flex min-h-10 items-center text-sm text-frost transition-colors hover:text-ice">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="wrap flex flex-col gap-2 border-t border-line py-6 text-xs text-mist md:flex-row md:justify-between">
        <p>OOM mini project, B.M.S. College of Engineering, Dept. of CSE, 2026</p>
        <p>
          Photographs: Wikimedia Commons contributors and NASA, under CC0, CC BY, CC BY-SA and public domain.{" "}
          <Link href="/about/#credits" className="underline decoration-line-strong underline-offset-4 hover:text-ice">
            Full credits
          </Link>
        </p>
      </div>
    </footer>
  );
}
