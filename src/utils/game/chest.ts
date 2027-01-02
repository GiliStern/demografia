import { ItemKind, type UpgradeOption } from "@/types";
import { CHEST_TIER_CHANCE, type ChestTier } from "@/data/config/chests";

/**
 * What a chest offers out of a set of upgrade choices: when a weapon can
 * evolve, only the evolutions; otherwise the choices as they are.
 */
export const pickChestChoices = (choices: UpgradeOption[]): UpgradeOption[] => {
  const evolutions = choices.filter(
    (choice) => choice.kind === ItemKind.Weapon && Boolean(choice.evolvesFrom),
  );
  return evolutions.length > 0 ? evolutions : choices;
};

const TIER_ORDER: ChestTier[] = ["wood", "silver", "gold"];

/** Rolls a chest's tier. Luck raises the chance of silver and gold. */
export const rollChestTier = (
  luck: number,
  minimum: ChestTier = "wood",
  random: () => number = Math.random,
): ChestTier => {
  const scale = Math.max(0, luck);
  const gold = Math.min(CHEST_TIER_CHANCE.gold * scale, CHEST_TIER_CHANCE.max);
  const silver = Math.min(
    CHEST_TIER_CHANCE.silver * scale,
    CHEST_TIER_CHANCE.max,
  );
  const roll = random();
  const rolled: ChestTier =
    roll < gold ? "gold" : roll < gold + silver ? "silver" : "wood";
  return TIER_ORDER.indexOf(rolled) >= TIER_ORDER.indexOf(minimum)
    ? rolled
    : minimum;
};
