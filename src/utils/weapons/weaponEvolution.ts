/**
 * Weapon evolution rules.
 * A weapon can evolve when it is at max level and the player owns the passive
 * it requires; the evolution is then offered in the next level-up screen and
 * picking it replaces the base weapon. Pure logic: no React, no stores.
 */
import { WEAPONS } from "@/data/config/weaponsConfig";
import {
  ItemKind,
  type PassiveId,
  type UpgradeOption,
  type WeaponDefinition,
  type WeaponEvolution,
  type WeaponId,
} from "@/types";

type WeaponCatalog = Record<WeaponId, WeaponDefinition>;
type WeaponLevels = Partial<Record<WeaponId, number>>;

export interface EvolutionState {
  activeWeapons: WeaponId[];
  weaponLevels: WeaponLevels;
  activeItems: PassiveId[];
}

/** The evolution this weapon can go through right now, if any. */
export const getAvailableEvolution = (
  weaponId: WeaponId,
  state: EvolutionState,
  catalog: WeaponCatalog = WEAPONS,
): WeaponEvolution | undefined => {
  const def = catalog[weaponId];
  const evolution = def?.evolution;
  if (!evolution || !state.activeWeapons.includes(weaponId)) return undefined;

  const level = state.weaponLevels[weaponId] ?? 1;
  const isMaxLevel = level >= (def.maxLevel ?? level);
  const hasPassive = state.activeItems.includes(evolution.passiveRequired);
  const alreadyEvolved = state.activeWeapons.includes(evolution.evolvesTo);
  return isMaxLevel && hasPassive && !alreadyEvolved ? evolution : undefined;
};

/** True for a base weapon whose evolved form the player already holds. */
export const hasEvolvedForm = (
  weaponId: WeaponId,
  activeWeapons: WeaponId[],
  catalog: WeaponCatalog = WEAPONS,
): boolean => {
  const evolvesTo = catalog[weaponId]?.evolution?.evolvesTo;
  return evolvesTo !== undefined && activeWeapons.includes(evolvesTo);
};

/**
 * Swaps the base weapon for its evolved form in the same slot, so the other
 * weapons keep their place. The evolved weapon starts at level 1.
 */
export const applyEvolution = (
  state: Pick<EvolutionState, "activeWeapons" | "weaponLevels">,
  evolvesFrom: WeaponId,
  evolvesTo: WeaponId,
): Pick<EvolutionState, "activeWeapons" | "weaponLevels"> => {
  if (!state.activeWeapons.includes(evolvesFrom)) return state;

  const weaponLevels: WeaponLevels = { ...state.weaponLevels, [evolvesTo]: 1 };
  delete weaponLevels[evolvesFrom];
  return {
    activeWeapons: state.activeWeapons
      .filter((id) => id === evolvesFrom || id !== evolvesTo)
      .map((id) => (id === evolvesFrom ? evolvesTo : id)),
    weaponLevels,
  };
};

export const isEvolutionChoice = (choice: UpgradeOption): boolean =>
  choice.kind === ItemKind.Weapon && choice.evolvesFrom !== undefined;

/**
 * Picks `count` choices from an already shuffled list. Evolutions always make
 * the cut and are listed first; the rest keep their shuffled order.
 */
export const pickUpgradeChoices = (
  shuffled: UpgradeOption[],
  count: number,
): UpgradeOption[] =>
  [
    ...shuffled.filter(isEvolutionChoice),
    ...shuffled.filter((choice) => !isEvolutionChoice(choice)),
  ].slice(0, count);
