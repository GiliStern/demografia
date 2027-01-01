/**
 * Aura (Garlic-style) geometry and per-enemy hit timing.
 * Pure math: no React, no stores, so it can be unit tested in node.
 */
import type { Vec2 } from "./weaponMath";

/** Aura radius in world units at area 1 (measured from the player's centre). */
export const AURA_BASE_RADIUS = 1.8;
/** Seconds for one full pulse of the aura visual. */
export const AURA_PULSE_PERIOD = 1.6;

/** Radius used both for hitting and for drawing, so the two always match. */
export const getAuraRadius = (area: number): number => AURA_BASE_RADIUS * area;

/** True when a circle (target centre + radius) overlaps the aura. */
export const isInAura = (
  center: Vec2,
  radius: number,
  target: Vec2,
  targetRadius = 0,
): boolean => {
  const dx = target.x - center.x;
  const dy = target.y - center.y;
  const reach = radius + targetRadius;
  return dx * dx + dy * dy <= reach * reach;
};

/**
 * Each target is hit on its own timer: it can be hit the moment it enters the
 * aura, and again only after `interval` seconds.
 */
export const canAuraHit = (
  lastHitTime: number | undefined,
  time: number,
  interval: number,
): boolean => lastHitTime === undefined || time - lastHitTime >= interval;

/** Unit vector pushing the target away from the aura centre. */
export const getAuraPushDirection = (center: Vec2, target: Vec2): Vec2 => {
  const dx = target.x - center.x;
  const dy = target.y - center.y;
  const len = Math.sqrt(dx * dx + dy * dy);
  // Standing exactly on the player: any direction will do.
  return len > 0 ? { x: dx / len, y: dy / len } : { x: 1, y: 0 };
};

/** Forgets targets whose timer has run out (dead, culled or long gone). */
export const pruneAuraHits = (
  lastHits: Map<string, number>,
  time: number,
  interval: number,
): void => {
  for (const [id, hitTime] of lastHits) {
    if (time - hitTime >= interval) lastHits.delete(id);
  }
};

/** Gentle breathing of the aura visual; the outer edge itself never moves. */
export const getAuraPulse = (time: number): { opacity: number } => {
  const wave = 0.5 + 0.5 * Math.sin((time / AURA_PULSE_PERIOD) * Math.PI * 2);
  return { opacity: 0.75 + 0.25 * wave };
};
