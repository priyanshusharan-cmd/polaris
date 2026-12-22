import clsx from "clsx";

/** The pole star, the arcs other stars draw around it, and the line that hangs from it. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 48" className={clsx("logo", className)} aria-hidden fill="none">
      <g stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" className="logo-trails">
        <path d="M20 3.500a14.500 14.500 0 0 1 12.600 7.300" />
        <path d="M5.700 20.500A14.500 14.500 0 0 1 9 8.500" />
        <path d="M13.200 25.300A10 10 0 0 1 10.200 16" opacity=".7" />
        <path d="M29.900 19.500a10 10 0 0 1-2.800 5.600" opacity=".7" />
      </g>
      <path d="M20 20v26" stroke="var(--orange)" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M20 9l2.300 6.700L29 18l-6.700 2.300L20 27l-2.300-6.700L11 18l6.700-2.300z" fill="currentColor" />
    </svg>
  );
}
