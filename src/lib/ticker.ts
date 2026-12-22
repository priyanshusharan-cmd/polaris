/**
 * One animation loop for the whole site. Scrolling runs first, then the world, then anything
 * that follows it, so the page and the scene behind it never disagree by a frame.
 */
type Fn = (time: number, delta: number) => void;

const queues: Set<Fn>[] = [new Set(), new Set(), new Set()];
let frame = 0;
let last = 0;

function run(time: number) {
  const delta = Math.min(0.05, last ? (time - last) / 1000 : 0.016);
  last = time;
  for (const q of queues) for (const fn of q) fn(time, delta);
  frame = requestAnimationFrame(run);
}

/** order: 0 scroll, 1 world, 2 followers */
export function onTick(order: 0 | 1 | 2, fn: Fn) {
  queues[order].add(fn);
  if (!frame) frame = requestAnimationFrame(run);
  return () => {
    queues[order].delete(fn);
    if (queues.every((q) => q.size === 0)) {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    }
  };
}
