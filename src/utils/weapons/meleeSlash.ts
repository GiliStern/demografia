/**
 * Melee slash (Whip-style) geometry and swing scheduling.
 * Pure math: no React, no stores, so it can be unit tested in node.
 */
import type { Vec2 } from "./weaponMath";

/** Slash reach in world units at area 1 (measured from the player's centre). */
export const SLASH_BASE_LENGTH = 3.2;
/** Slash thickness in world units at area 1. */
export const SLASH_BASE_HEIGHT = 1.1;
/** How long a slash stays on screen (seconds). Damage is dealt once, when it starts. */
export const SLASH_VISUAL_DURATION = 0.2;
/** Delay between consecutive slashes of the same swing (seconds). */
export const SLASH_STAGGER = 0.1;
/** Vertical step for each extra pair of slashes, in slash heights. */
export const SLASH_ROW_STEP = 0.6;

export type SlashSide = 1 | -1;

export interface ScheduledSlash {
  /** Time at which the slash lands. */
  startTime: number;
  /** World side of the player the slash covers: 1 = right, -1 = left. */
  side: SlashSide;
  /** 0 for the first front/back pair, 1 for the next pair (drawn higher), ... */
  row: number;
}

export interface SlashRect {
  centerX: number;
  centerY: number;
  halfWidth: number;
  halfHeight: number;
}

/**
 * One swing = `amount` slashes. The first lands in front of the player, the
 * second behind, and so on, each a bit later; every extra pair sits one row higher.
 */
export const buildSlashSchedule = (
  amount: number,
  fireTime: number,
  facing: SlashSide,
): ScheduledSlash[] => {
  const count = Math.max(1, Math.floor(amount));
  const slashes: ScheduledSlash[] = [];
  for (let i = 0; i < count; i++) {
    slashes.push({
      startTime: fireTime + i * SLASH_STAGGER,
      side: (i % 2 === 0 ? facing : -facing) as SlashSide,
      row: Math.floor(i / 2),
    });
  }
  return slashes;
};

/** Splits pending slashes into the ones that land now and the ones still waiting. */
export const takeDueSlashes = (
  pending: ScheduledSlash[],
  time: number,
): { due: ScheduledSlash[]; remaining: ScheduledSlash[] } => {
  const due: ScheduledSlash[] = [];
  const remaining: ScheduledSlash[] = [];
  for (const slash of pending) {
    (slash.startTime <= time ? due : remaining).push(slash);
  }
  return { due, remaining };
};

/** The slash area: a rectangle that starts at the player and extends to one side. */
export const getSlashRect = (
  playerPos: Vec2,
  side: SlashSide,
  row: number,
  area: number,
): SlashRect => {
  const length = SLASH_BASE_LENGTH * area;
  const height = SLASH_BASE_HEIGHT * area;
  return {
    centerX: playerPos.x + (side * length) / 2,
    centerY: playerPos.y + row * height * SLASH_ROW_STEP,
    halfWidth: length / 2,
    halfHeight: height / 2,
  };
};

/** True when a circle (target centre + radius) overlaps the slash rectangle. */
export const isInSlash = (
  rect: SlashRect,
  target: Vec2,
  targetRadius = 0,
): boolean => {
  const dx = Math.max(0, Math.abs(target.x - rect.centerX) - rect.halfWidth);
  const dy = Math.max(0, Math.abs(target.y - rect.centerY) - rect.halfHeight);
  return dx * dx + dy * dy <= targetRadius * targetRadius;
};

/** Swing animation for a slash at progress 0..1 (rotation in radians, before mirroring). */
export const getSlashPose = (
  progress: number,
): { rotation: number; scale: number; opacity: number } => {
  const t = Math.min(1, Math.max(0, progress));
  const eased = 1 - (1 - t) * (1 - t);
  return {
    rotation: 0.9 - 1.1 * eased,
    scale: 0.6 + 0.4 * eased,
    opacity: t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4,
  };
};
