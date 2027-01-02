/**
 * Screen shake as "trauma": hits add to it, it drains on its own, and the
 * camera offset grows with its square, so small hits barely register and big
 * ones kick.
 */
export const SHAKE = {
  /** Camera offset at full trauma, in world units. */
  maxOffset: 0.45,
  /** Trauma lost per second. */
  decay: 2.4,
  /** How much each event adds (trauma is capped at 1). */
  playerHit: 0.3,
  bossArrives: 0.9,
  bigDeath: 0.7,
  blast: 0.5,
  shofar: 0.8,
} as const;

let trauma = 0;
// No shake for players who asked their system for less motion.
let enabled = !(
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches
);

export function setShakeEnabled(value: boolean): void {
  enabled = value;
  if (!value) trauma = 0;
}

export function addShake(amount: number): void {
  if (!enabled) return;
  trauma = Math.min(1, trauma + amount);
}

export function resetShake(): void {
  trauma = 0;
}

export function getTrauma(): number {
  return trauma;
}

/** Advances the shake and returns this frame's camera offset. */
export function tickShake(
  delta: number,
  random: () => number = Math.random,
): { x: number; y: number } {
  if (trauma <= 0) return { x: 0, y: 0 };
  const strength = SHAKE.maxOffset * trauma * trauma;
  const offset = {
    x: (random() * 2 - 1) * strength,
    y: (random() * 2 - 1) * strength,
  };
  trauma = Math.max(0, trauma - SHAKE.decay * delta);
  return offset;
}
