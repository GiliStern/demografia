import {
  PERMANENT_UPGRADE_LIST,
  type LevelUpActionId,
  type PermanentUpgrade,
  type PermanentUpgradeRanks,
} from "../../data/config/permanentUpgrades";
import { LEVEL_UP_ACTIONS } from "../../data/config/levelUpActions";
import type { PassiveStatDelta, PlayerStats } from "../../types";

/** Owned rank of an upgrade, kept inside 0..maxRank whatever was persisted. */
export const getUpgradeRank = (
  upgrade: PermanentUpgrade,
  ranks: PermanentUpgradeRanks,
): number => {
  const rank = Math.floor(ranks[upgrade.id] ?? 0);
  if (!Number.isFinite(rank)) return 0;
  return Math.max(0, Math.min(rank, upgrade.maxRank));
};

/** Price of the next rank when `ownedRank` ranks are already bought; null when maxed. */
export const getUpgradePrice = (
  upgrade: PermanentUpgrade,
  ownedRank: number,
): number | null => {
  if (ownedRank >= upgrade.maxRank) return null;
  return Math.round(
    upgrade.basePrice * (1 + upgrade.priceGrowth * Math.max(0, ownedRank)),
  );
};

/**
 * Adds the bought permanent upgrades to a character's base stats.
 * The result is the run's base, so in-run passives stack on top of it.
 */
export const applyPermanentUpgrades = (
  baseStats: PlayerStats,
  ranks: PermanentUpgradeRanks,
): PlayerStats => {
  const result = { ...baseStats };

  for (const upgrade of PERMANENT_UPGRADE_LIST) {
    if (upgrade.target !== "player") continue;
    const rank = getUpgradeRank(upgrade, ranks);
    if (rank === 0) continue;

    const bonus = upgrade.bonusPerRank * rank;
    const base = baseStats[upgrade.stat];
    result[upgrade.stat] =
      upgrade.mode === "percent" ? base * (1 + bonus) : base + bonus;
  }

  return result;
};

/**
 * The bought weapon upgrades, in the shape of a passive item's effect, so
 * they stack with the passives picked during the run.
 */
export const getPermanentWeaponDelta = (
  ranks: PermanentUpgradeRanks,
): PassiveStatDelta => {
  const delta: Required<Pick<PassiveStatDelta, "weaponAdd" | "weaponMult">> = {
    weaponAdd: {},
    weaponMult: {},
  };

  for (const upgrade of PERMANENT_UPGRADE_LIST) {
    if (upgrade.target !== "weapon") continue;
    const rank = getUpgradeRank(upgrade, ranks);
    if (rank === 0) continue;

    const bonus = upgrade.bonusPerRank * rank;
    if (upgrade.mode === "percent") delta.weaponMult[upgrade.stat] = 1 + bonus;
    else delta.weaponAdd[upgrade.stat] = bonus;
  }

  return delta;
};

/** How many rerolls, skips and banishes a run starts with. */
export const getLevelUpActions = (
  ranks: PermanentUpgradeRanks,
): Record<LevelUpActionId, number> => {
  const actions: Record<LevelUpActionId, number> = { ...LEVEL_UP_ACTIONS };

  for (const upgrade of PERMANENT_UPGRADE_LIST) {
    if (upgrade.target !== "action") continue;
    actions[upgrade.stat] +=
      upgrade.bonusPerRank * getUpgradeRank(upgrade, ranks);
  }

  return actions;
};
