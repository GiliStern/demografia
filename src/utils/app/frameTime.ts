/**
 * The longest frame the game will simulate, in seconds. A tab that comes back
 * from the background reports one frame as long as the whole time away; left
 * alone, the clock would jump and every enemy in contact would deal minutes
 * of damage at once.
 */
export const MAX_FRAME_SECONDS = 0.1;

export const capFrameDelta = (delta: number, max = MAX_FRAME_SECONDS): number =>
  delta > max ? max : delta < 0 ? 0 : delta;

interface FrameClock {
  getDelta: () => number;
}

/** Makes a three.js clock hand out capped frame times from now on. */
export const capClockDelta = (clock: FrameClock, max = MAX_FRAME_SECONDS) => {
  const getDelta = clock.getDelta.bind(clock);
  clock.getDelta = () => capFrameDelta(getDelta(), max);
};

/**
 * Pauses the run when the page is hidden (app switch, screen lock), so the
 * player comes back to a paused game instead of a lost one.
 */
export const pauseWhenHidden = (pause: () => void) => {
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
};
