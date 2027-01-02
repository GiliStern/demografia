import type { CharacterGrowth, PlayerStats } from "@/types";

/** How many growth steps a character has earned at this level. */
export const getGrowthSteps = (growth: CharacterGrowth, level: number): number =>
  Math.max(
    0,
    Math.min(growth.maxSteps, Math.floor(level / growth.everyLevels)),
  );

/**
 * A character's stats at a level: the base stats plus the bonus the character
 * grows into during a run (Antonio's Might in Vampire Survivors).
 */
export const applyCharacterGrowth = (
  baseStats: PlayerStats,
  growth: CharacterGrowth | undefined,
  level: number,
): PlayerStats => {
  if (!growth) return baseStats;
  const steps = getGrowthSteps(growth, level);
  if (steps === 0) return baseStats;

  const bonus = growth.perStep * steps;
  const base = baseStats[growth.stat];
  return {
    ...baseStats,
    [growth.stat]: growth.mode === "percent" ? base * (1 + bonus) : base + bonus,
  };
};
