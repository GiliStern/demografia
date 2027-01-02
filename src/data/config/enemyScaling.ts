import { EnemyId } from "@/types";

/** How the regular enemies toughen up as a run goes on. */
export const ENEMY_SCALING = {
  /** The first stretch of a run is played at the base stats. */
  graceSeconds: 45,
  /** Extra HP for every minute after that, as a share of the base HP. */
  hpPerMinute: 0.3,
  /** Extra contact damage for every minute after that, the same way. */
  damagePerMinute: 0.12,
} as const;

/**
 * An elite is a regular enemy that turned up stronger: bigger, much tougher,
 * drawn with a red outline, and worth several kills' XP.
 */
export const ELITE_TUNING = {
  /** No elites before this time. */
  startTime: 120,
  /** Chance that a regular spawn is an elite, at `startTime`… */
  chance: 0.015,
  /** …growing by this much per minute after it… */
  chancePerMinute: 0.005,
  /** …up to this. */
  maxChance: 0.05,
  hpMultiplier: 5,
  damageMultiplier: 1.5,
  scaleMultiplier: 1.3,
  xpMultiplier: 4,
  /** Added to the enemy's own resistance; 1 means it cannot be pushed. */
  knockbackResistanceBonus: 0.4,
} as const;

export interface RangedAttack {
  /** The enemy stops and shoots once the player is this close. */
  range: number;
  /** Seconds between shots. */
  cooldown: number;
  shotSpeed: number;
  shotDamage: number;
  shotRadius: number;
  /** Seconds a shot flies before it fades. */
  shotLifetime: number;
}

/** Enemies that keep their distance and shoot instead of walking in. */
export const RANGED_ENEMIES: Partial<Record<EnemyId, RangedAttack>> = {
  // The TikTok star stands back and throws likes.
  [EnemyId.TiktokStar]: {
    range: 6,
    cooldown: 2.6,
    shotSpeed: 5,
    shotDamage: 10,
    shotRadius: 0.3,
    shotLifetime: 3.5,
  },
};
