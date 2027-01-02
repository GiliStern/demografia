import type { PlayerStats, WeaponStats } from "@/types";

export interface WeaponRuntime {
  damage: number;
  speed: number;
  duration: number;
  amount: number;
  cooldown: number;
  pierce: number;
  knockback: number;
  /** Size multiplier: weapon area x player area. */
  area: number;
}

export const buildWeaponRuntime = (
  stats: WeaponStats,
  playerStats: PlayerStats,
  /** Damage multiplier of the stage being played. */
  stageDamage = 1,
): WeaponRuntime => ({
  damage: stats.damage * (playerStats.might || 1) * stageDamage,
  speed: stats.speed,
  duration: stats.duration * playerStats.duration,
  amount: stats.amount,
  cooldown: (stats.cooldown ?? Number.POSITIVE_INFINITY) * playerStats.cooldown,
  pierce: stats.pierce ?? 0,
  knockback: stats.knockback ?? 1,
  area: (stats.area || 1) * (playerStats.area || 1),
});

export const shouldFire = (
  time: number,
  lastFireTime: number,
  cooldown: number,
): boolean => time - lastFireTime > cooldown;
