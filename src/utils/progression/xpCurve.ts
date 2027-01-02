import { XP_CURVE } from "@/data/config/progression";

interface XpCurve {
  firstLevelXp: number;
  steps: readonly { fromLevel: number; increase: number }[];
}

const increaseAt = (level: number, curve: XpCurve): number => {
  let increase = 0;
  for (const step of curve.steps) {
    if (level >= step.fromLevel) increase = step.increase;
  }
  return increase;
};

/**
 * XP needed to leave `reachedLevel`, given what the level before it cost.
 */
export function getNextLevelXp(
  previousLevelXp: number,
  reachedLevel: number,
  curve: XpCurve = XP_CURVE,
): number {
  return previousLevelXp + increaseAt(reachedLevel - 1, curve);
}

/** XP needed to go from `level` to the next one, counted from level 1. */
export function getLevelXp(level: number, curve: XpCurve = XP_CURVE): number {
  let cost = curve.firstLevelXp;
  for (let reached = 2; reached <= level; reached += 1) {
    cost = getNextLevelXp(cost, reached, curve);
  }
  return cost;
}
