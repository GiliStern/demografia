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
    /** Earlier runs of this page, oldest first. */
    __runHistory?: RunSample[][];
  }
}

let lastSampleAt = -Infinity;
let lastPosition = { x: 0, y: 0 };
let walked = 0;

const STORAGE_KEY = "demografia-dev-runlog";

const readStoredRuns = (): RunSample[][] => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as RunSample[][];
  } catch {
    return [];
  }
};

/** Survives a reload, so a finished session can still be read afterwards. */
const storeRuns = (): void => {
  try {
    // Runs of earlier page loads are read once; re-reading them here would
    // pick up this run's own earlier snapshots as if they were other runs.
    window.__runHistory ??= readStoredRuns();
    const runs = [...window.__runHistory, window.__runLog ?? []];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(runs.slice(-10)));
  } catch {
    // Storage full or blocked: the log in memory is still there.
  }
};

export const resetRunTelemetry = (): void => {
  lastSampleAt = -Infinity;
  lastPosition = { x: 0, y: 0 };
  walked = 0;
  if (typeof window === "undefined") return;
  if (window.__runLog?.length) {
    (window.__runHistory ??= []).push(window.__runLog);
  }
  window.__runLog = [];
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
  storeRuns();
  walked = 0;
};
