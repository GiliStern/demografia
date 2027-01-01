import {
  PERMANENT_UPGRADE_LIST,
  type PermanentUpgrade,
  type PermanentUpgradeRanks,
} from "../../data/config/permanentUpgrades";
import type { PlayerStats } from "../../types";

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
    const rank = getUpgradeRank(upgrade, ranks);
    if (rank === 0) continue;

    const bonus = upgrade.bonusPerRank * rank;
    const base = baseStats[upgrade.stat];
    result[upgrade.stat] =
      upgrade.mode === "percent" ? base * (1 + bonus) : base + bonus;
  }

  return result;
};
