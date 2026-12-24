/**
 * Decides how much of the backdrop's resolution this device can afford, 0 being all of it.
 *
 * It steps down when frames keep arriving late, checks that doing so helped, and climbs back once
 * there is room. When stepping down changes nothing, the browser is pacing the frames itself, as it
 * does to save battery, so a softer picture would buy nothing and the full one is put back.
 */
export function governor(steps: number, start = 0) {
  const WINDOW = 60;
  const LATE = 0.0225; // under about 45 frames a second
  const EASY = 0.0185;
  let step = start;
  let times: number[] = [];
  let trial = 0; // the pace before the last step down, while its effect is being checked
  let climbing = false;
  let calm = 0;
  let falls = 0;
  let settled = false;

  const restart = () => {
    times = [];
    trial = calm = falls = 0;
    climbing = settled = false;
  };
  const to = (n: number) => {
    step = n;
    times = [];
    calm = 0;
    return true;
  };

  return {
    get step() {
      return step;
    },
    restart,
    /** Call once a frame with its length in seconds. True when the step has changed. */
    frame(dt: number) {
      if (settled) return false;
      times.push(dt);
      if (times.length < WINDOW) return false;
      const pace = times.sort((a, b) => a - b)[WINDOW / 2];
      times = [];

      if (trial) {
        const helped = pace < trial * 0.88;
        trial = 0;
        if (!helped && pace > LATE) {
          settled = true;
          return to(step - 1);
        }
      }
      if (pace > LATE) {
        if (climbing) falls++;
        climbing = false;
        calm = 0;
        if (step === steps - 1) return false;
        trial = pace;
        return to(step + 1);
      }
      climbing = false;
      // two failed climbs are enough to know where this device belongs
      if (step > 0 && falls < 2 && pace < EASY && ++calm >= 4) {
        climbing = true;
        return to(step - 1);
      }
      return false;
    },
  };
}
