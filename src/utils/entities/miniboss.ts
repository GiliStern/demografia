import {
  MINIBOSS_TUNING,
  type MinibossSpawn,
} from "@/data/config/minibosses";
import type { EnemyDataRuntime } from "@/data/normalizeConfig";

/** The stats and size of an enemy when it walks in as a miniboss. */
export const buildMinibossData = (
  enemy: EnemyDataRuntime,
  runTimer: number,
  tuning: typeof MINIBOSS_TUNING = MINIBOSS_TUNING,
): EnemyDataRuntime => {
  const hpMultiplier =
    tuning.hpMultiplier + tuning.hpMultiplierPerMinute * (runTimer / 60);
  return {
    ...enemy,
    stats: {
      ...enemy.stats,
      hp: Math.round(enemy.stats.hp * hpMultiplier),
      damage: enemy.stats.damage * tuning.damageMultiplier,
      speed: Math.min(
        enemy.stats.speed * tuning.speedMultiplier,
        tuning.maxSpeed,
      ),
      xpDrop: enemy.stats.xpDrop * tuning.xpMultiplier,
      knockbackResistance:
        (enemy.stats.knockbackResistance ?? 0) +
        tuning.knockbackResistanceBonus,
    },
    spriteConfig: {
      ...enemy.spriteConfig,
      scale: enemy.spriteConfig.scale * tuning.scaleMultiplier,
    },
  };
};

/** The minibosses whose time came in the window (previousTime, now]. */
export const getDueMinibosses = (
  schedule: readonly MinibossSpawn[],
  previousTime: number,
  now: number,
): MinibossSpawn[] =>
  schedule.filter((spawn) => spawn.time > previousTime && spawn.time <= now);
