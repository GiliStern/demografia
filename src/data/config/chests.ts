export type ChestTier = "wood" | "silver" | "gold";

export interface ChestTierData {
  nameHe: string;
  /** How many free upgrades the chest gives. */
  rewards: number;
  gold: number;
}

export const CHEST_TIERS: Record<ChestTier, ChestTierData> = {
  wood: { nameHe: "תיבת עץ", rewards: 1, gold: 25 },
  silver: { nameHe: "תיבת כסף", rewards: 3, gold: 75 },
  gold: { nameHe: "תיבת זהב", rewards: 5, gold: 200 },
};

/** Chance of each better tier at Luck 1; Luck multiplies both. */
export const CHEST_TIER_CHANCE = {
  gold: 0.05,
  silver: 0.2,
  /** Neither chance grows past this, whatever the Luck. */
  max: 0.5,
} as const;

/** A stage boss never drops less than this. */
export const BOSS_CHEST_TIER: ChestTier = "silver";
