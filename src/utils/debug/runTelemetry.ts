/**
 * A log of how a run went, sampled every few seconds, for tuning the pace of
 * the game from a real play session. Development builds only: read it in the
 * browser console as `window.__runLog`.
 */
export interface RunSample {
  /** Seconds into the run. */
  t: number;
  level: number;
  kills: number;
  /** Health as a share of the maximum, 0..1. */
  health: number;
  /** Enemies alive, and how many of them are within the screen. */
  enemies: number;
  onScreen: number;
  /** World units walked since the previous sample. */
  walked: number;
  weapons: number;
}

export const SAMPLE_SECONDS = 5;

declare global {
  interface Window {
    __runLog?: RunSample[];
  }
}

let lastSampleAt = -Infinity;
let lastPosition = { x: 0, y: 0 };
let walked = 0;

export const resetRunTelemetry = (): void => {
  lastSampleAt = -Infinity;
  lastPosition = { x: 0, y: 0 };
  walked = 0;
  if (typeof window !== "undefined") window.__runLog = [];
};

/** Called every frame; stores a sample once every `SAMPLE_SECONDS`. */
export const trackRunFrame = (
  runTimer: number,
  position: { x: number; y: number },
  read: () => Omit<RunSample, "t" | "walked">,
): void => {
  if (typeof window === "undefined") return;
  walked += Math.hypot(position.x - lastPosition.x, position.y - lastPosition.y);
  lastPosition = { x: position.x, y: position.y };
  if (runTimer < lastSampleAt) resetRunTelemetry();
  if (runTimer - lastSampleAt < SAMPLE_SECONDS) return;
  lastSampleAt = runTimer;
  (window.__runLog ??= []).push({
    t: Math.round(runTimer),
    walked: Math.round(walked),
    ...read(),
  });
  walked = 0;
};
