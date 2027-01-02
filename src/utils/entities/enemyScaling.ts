import { ELITE_TUNING } from "@/data/config/enemyScaling";
import type { EnemyDataRuntime } from "@/data/normalizeConfig";

/** Chance that a regular spawn at this point of the run is an elite. */
export const getEliteChance = (
  runTimer: number,
  tuning: typeof ELITE_TUNING = ELITE_TUNING,
): number => {
  if (runTimer < tuning.startTime) return 0;
  return Math.min(
    tuning.maxChance,
    tuning.chance +
      ((runTimer - tuning.startTime) / 60) * tuning.chancePerMinute,
  );
};

/** The stats and size of an enemy when it spawns as an elite. */
export const buildEliteData = (
  enemy: EnemyDataRuntime,
  tuning: typeof ELITE_TUNING = ELITE_TUNING,
): EnemyDataRuntime => ({
  ...enemy,
  stats: {
    ...enemy.stats,
    hp: Math.round(enemy.stats.hp * tuning.hpMultiplier),
    damage: enemy.stats.damage * tuning.damageMultiplier,
    xpDrop: enemy.stats.xpDrop * tuning.xpMultiplier,
    knockbackResistance: Math.min(
      1,
      (enemy.stats.knockbackResistance ?? 0) + tuning.knockbackResistanceBonus,
    ),
  },
  spriteConfig: {
    ...enemy.spriteConfig,
    scale: enemy.spriteConfig.scale * tuning.scaleMultiplier,
  },
});
