/**
 * XP Orb Simulation Manager
 *
 * Owns every XP orb as plain data: attraction toward the player, idle bobbing
 * and collection are pure math, with no physics bodies and no store writes per
 * orb. XpOrbsManager ticks it once per frame and draws all orbs in one
 * instanced mesh.
 */

import type { XpOrbData } from "@/types";

/** Base distance at which an orb starts moving toward the player (times the magnet stat). */
export const XP_ORB_PICKUP_RANGE = 2.5;
/** Attraction range while the Magnet floor pickup is active. */
export const XP_ORB_MAGNET_PULSE_RANGE = 9999;
/** Speed at which an attracted orb moves toward the player. */
export const XP_ORB_ATTRACTION_SPEED = 10;
/**
 * An orb is collected once it overlaps the player on both axes: the player's
 * 0.3 half-extent plus the orb's 0.25 half-extent.
 */
export const XP_ORB_COLLECT_HALF_EXTENT = 0.55;
/** Height of the idle bobbing animation. */
export const XP_ORB_FLOAT_AMPLITUDE = 0.08;
/** Speed of the idle bobbing animation. */
export const XP_ORB_FLOAT_FREQUENCY = 2.5;

export interface XpOrbRuntimeState {
  id: string;
  /** Current position, including attraction movement and bobbing. */
  position: { x: number; y: number };
  /** Where the orb was dropped; it rests here whenever it is not attracted. */
  basePosition: { x: number; y: number };
  xpValue: number;
  /** Seconds simulated since the orb spawned; drives the bobbing. */
  age: number;
  isAttracted: boolean;
}

export interface XpOrbTickContext {
  getPlayerPosition: () => { x: number; y: number };
  /** Distance within which orbs move toward the player this frame. */
  getAttractionRange: () => number;
  /** Awards the XP of a collected orb. */
  collectXp: (xpValue: number) => void;
}

export interface XpOrbManager {
  addOrb(orb: XpOrbData): void;
  getOrb(id: string): XpOrbRuntimeState | undefined;
  forEachOrb(callback: (orb: XpOrbRuntimeState) => void): void;
  getCount(): number;
  clearOrbs(): void;
  tick(delta: number, ctx: XpOrbTickContext): void;
}

interface AttractionRangeInput {
  runTimer: number;
  magnetPulseEndTime: number;
  magnet: number;
}

/** Attraction range for this frame: the whole map during a magnet pulse, otherwise scaled by the magnet stat. */
export function resolveXpOrbAttractionRange({
  runTimer,
  magnetPulseEndTime,
  magnet,
}: AttractionRangeInput): number {
  return runTimer < magnetPulseEndTime
    ? XP_ORB_MAGNET_PULSE_RANGE
    : XP_ORB_PICKUP_RANGE * magnet;
}

export function createXpOrbManager(): XpOrbManager {
  const orbs = new Map<string, XpOrbRuntimeState>();

  return {
    addOrb(orb) {
      if (orbs.has(orb.id) && process.env.NODE_ENV === "development") {
        console.warn(`[XpOrb] Duplicate orb ID overwritten: ${orb.id}`);
      }
      orbs.set(orb.id, {
        id: orb.id,
        position: { x: orb.position.x, y: orb.position.y },
        basePosition: { x: orb.position.x, y: orb.position.y },
        xpValue: orb.xpValue,
        age: 0,
        isAttracted: false,
      });
    },

    getOrb(id) {
      return orbs.get(id);
    },

    forEachOrb(callback) {
      for (const orb of orbs.values()) {
        callback(orb);
      }
    },

    getCount() {
      return orbs.size;
    },

    clearOrbs() {
      orbs.clear();
    },

    tick(delta, ctx) {
      const playerPosition = ctx.getPlayerPosition();
      const attractionRange = ctx.getAttractionRange();

      for (const orb of orbs.values()) {
        orb.age += delta;

        const dx = playerPosition.x - orb.position.x;
        const dy = playerPosition.y - orb.position.y;

        if (
          Math.abs(dx) < XP_ORB_COLLECT_HALF_EXTENT &&
          Math.abs(dy) < XP_ORB_COLLECT_HALF_EXTENT
        ) {
          orbs.delete(orb.id);
          ctx.collectXp(orb.xpValue);
          continue;
        }

        const distanceToPlayer = Math.sqrt(dx * dx + dy * dy);
        orb.isAttracted = distanceToPlayer < attractionRange;

        if (orb.isAttracted) {
          const moveSpeed = XP_ORB_ATTRACTION_SPEED * delta;
          orb.position.x += (dx / distanceToPlayer) * moveSpeed;
          orb.position.y += (dy / distanceToPlayer) * moveSpeed;
        } else {
          // Out of range: rest (and bob) at the drop position.
          orb.position.x = orb.basePosition.x;
          orb.position.y =
            orb.basePosition.y +
            Math.sin(orb.age * XP_ORB_FLOAT_FREQUENCY) * XP_ORB_FLOAT_AMPLITUDE;
        }
      }
    },
  };
}

let globalManager: XpOrbManager | null = null;

export function getXpOrbManager(): XpOrbManager {
  return (globalManager ??= createXpOrbManager());
}

export function resetXpOrbManager(): void {
  if (globalManager) {
    globalManager.clearOrbs();
  }
}
