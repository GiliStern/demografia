import { getNextLevelXp } from "@/utils/progression/xpCurve";
import { create } from "zustand";
import { MAX_WEAPON_SLOTS, WEAPONS } from "../data/config/weaponsConfig";
import { PASSIVES, MAX_PASSIVE_SLOTS } from "../data/config/passives";
import {
  type GameStore,
  type UpgradeOption,
  type WeaponsStore,
  PassiveId,
  ItemKind,
  WeaponId,
} from "../types";
import { createViewportStore } from "./viewportStore";
import { createProjectilesStore } from "./projectilesStore";
import { createFloorPickupsStore } from "./floorPickupsStore";
import {
  getAvailableEvolution,
  hasEvolvedForm,
  pickUpgradeChoices,
} from "../utils/weapons/weaponEvolution";

const useGameStore = create<GameStore>()((...args) => ({
  ...createViewportStore(...args),
  ...createProjectilesStore(...args),
  ...createFloorPickupsStore(...args),
}));

export { useGameStore };

/** Slice-specific hooks - same store, clearer intent per consumer */
export const useViewportStore = useGameStore;
export const useProjectilesStore = useGameStore;
export const useFloorPickupsStore = useGameStore;

const BASE_WEAPON_POOL: WeaponId[] = [
  WeaponId.Sabra,
  WeaponId.KeterChairs,
  WeaponId.Kaparot,
  WeaponId.Pitas,
  WeaponId.StarOfDavid,
  WeaponId.Crowbar,
  WeaponId.Amba,
  WeaponId.WomensSong,
];

type UpgradeChoiceState = Pick<
  WeaponsStore,
  "activeWeapons" | "weaponLevels" | "activeItems" | "passiveLevels"
>;

interface LevelProgressionInput {
  level: number;
  xp: number;
  nextLevelXp: number;
  gainedXp: number;
}

interface LevelProgressionResult {
  level: number;
  xp: number;
  nextLevelXp: number;
  levelsGained: number;
}

export const resolveLevelProgression = ({
  level,
  xp,
  nextLevelXp,
  gainedXp,
}: LevelProgressionInput): LevelProgressionResult => {
  let nextLevel = level;
  let remainingXp = xp + gainedXp;
  let nextXpThreshold = nextLevelXp;
  let levelsGained = 0;

  while (remainingXp >= nextXpThreshold) {
    remainingXp -= nextXpThreshold;
    nextLevel += 1;
    levelsGained += 1;
    nextXpThreshold = getNextLevelXp(nextXpThreshold, nextLevel);
  }

  return {
    level: nextLevel,
    xp: remainingXp,
    nextLevelXp: nextXpThreshold,
    levelsGained,
  };
};

/** The items the player has opened; locked ones are never offered as new. */
export interface AvailableItems {
  weapons: ReadonlySet<WeaponId>;
  passives: ReadonlySet<PassiveId>;
}

export const collectUpgradeChoices = (
  state: UpgradeChoiceState,
  available?: AvailableItems,
): UpgradeOption[] => {
  const choices: UpgradeOption[] = [];

  // Upgradable existing weapons; a maxed weapon can only evolve
  state.activeWeapons.forEach((weaponId: WeaponId) => {
    const def = WEAPONS[weaponId];
    const level = state.weaponLevels[weaponId] ?? 1;
    const max = def?.maxLevel ?? level;
    const evolution = getAvailableEvolution(weaponId, state);
    if (def && level < max) {
      choices.push({
        kind: ItemKind.Weapon,
        weaponId,
        isNew: false,
        currentLevel: level,
      });
    } else if (evolution) {
      choices.push({
        kind: ItemKind.Weapon,
        weaponId: evolution.evolvesTo,
        isNew: false,
        currentLevel: level,
        evolvesFrom: weaponId,
      });
    }
  });

  // New weapons, while a slot is free (an evolved weapon's base form never
  // comes back)
  const hasWeaponSlots = state.activeWeapons.length < MAX_WEAPON_SLOTS;
  BASE_WEAPON_POOL.filter(
    (id) =>
      hasWeaponSlots &&
      (!available || available.weapons.has(id)) &&
      !state.activeWeapons.includes(id) &&
      !hasEvolvedForm(id, state.activeWeapons),
  ).forEach((weaponId) => {
    choices.push({
      kind: ItemKind.Weapon,
      weaponId,
      isNew: true,
      currentLevel: 0,
    });
  });

  // Upgradable existing passives
  state.activeItems.forEach((passiveId: PassiveId) => {
    const def = PASSIVES[passiveId];
    const level = state.passiveLevels[passiveId] ?? 1;
    const max = def?.maxLevel ?? level;
    if (def && level < max) {
      choices.push({
        kind: ItemKind.Passive,
        passiveId,
        isNew: false,
        currentLevel: level,
      });
    }
  });

  // New passives (only if under the slot limit)
  const hasPassiveSlots = state.activeItems.length < MAX_PASSIVE_SLOTS;
  if (hasPassiveSlots) {
    (Object.keys(PASSIVES) as PassiveId[])
      .filter(
        (id) =>
          !state.activeItems.includes(id) &&
          (!available || available.passives.has(id)),
      )
      .forEach((passiveId) =>
        choices.push({
          kind: ItemKind.Passive,
          passiveId,
          isNew: true,
          currentLevel: 0,
        }),
      );
  }

  return choices;
};

/** Names an item for the banish list, whatever level it is offered at. */
export const getBanishKey = (choice: UpgradeOption): string =>
  choice.kind === ItemKind.Weapon
    ? `weapon:${choice.weaponId}`
    : `passive:${choice.passiveId}`;

/** An evolution is a reward for a finished build, so it cannot be banished. */
export const canBanish = (choice: UpgradeOption): boolean =>
  !(choice.kind === ItemKind.Weapon && choice.evolvesFrom);

export const buildUpgradeChoices = (
  state: UpgradeChoiceState,
  banished: readonly string[] = [],
  unlocked?: AvailableItems,
  /** The level the player has just reached. */
  level = 1,
): UpgradeOption[] => {
  const available = collectUpgradeChoices(state, unlocked).filter(
    (choice) => !canBanish(choice) || !banished.includes(getBanishKey(choice)),
  );
  return pickUpgradeChoices(orderChoices(available, level), CHOICE_COUNT);
};

const CHOICE_COUNT = 3;
/**
 * In Vampire Survivors there are far more weapons than passive items in the
 * draw, so the first level-ups are mostly weapons. We have few weapons, and
 * each of them counts as this many passive items to get the same feeling.
 */
const WEAPON_WEIGHT = 8;
/** Chance of each of the two checks that offer something already owned. */
const OWNED_CHANCE = { oddLevel: 0.3, evenLevel: 0.6 } as const;
const OWNED_CHECKS = 2;

/**
 * The order the choices are offered in, by the rule of Vampire Survivors: two
 * checks may each put in an upgrade to something owned, and whatever is left
 * is a weighted draw from everything.
 */
const orderChoices = (
  available: readonly UpgradeOption[],
  level: number,
): UpgradeOption[] => {
  const rest = [...available];
  const ordered: UpgradeOption[] = [];
  const take = (choice: UpgradeOption | undefined) => {
    if (!choice) return;
    ordered.push(choice);
    rest.splice(rest.indexOf(choice), 1);
  };

  const chance =
    level % 2 === 0 ? OWNED_CHANCE.evenLevel : OWNED_CHANCE.oddLevel;
  for (let check = 0; check < OWNED_CHECKS; check++) {
    if (Math.random() >= chance) continue;
    const owned = rest.filter((choice) => !choice.isNew);
    take(owned[Math.floor(Math.random() * owned.length)]);
  }

  const weigh = (choice: UpgradeOption) =>
    choice.kind === ItemKind.Weapon ? WEAPON_WEIGHT : 1;
  while (rest.length > 0) {
    let roll = Math.random() * rest.reduce((sum, c) => sum + weigh(c), 0);
    take(rest.find((choice) => (roll -= weigh(choice)) < 0) ?? rest[0]);
  }
  return ordered;
};
