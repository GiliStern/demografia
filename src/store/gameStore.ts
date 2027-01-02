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
): UpgradeOption[] => {
  const available = collectUpgradeChoices(state, unlocked).filter(
    (choice) => !canBanish(choice) || !banished.includes(getBanishKey(choice)),
  );
  // Shuffle and return 3 choices (or fewer if not enough available).
  // An available evolution is always among them.
  return pickUpgradeChoices(shuffleArray(available), 3);
};

/** Fisher-Yates shuffle */
const shuffleArray = <T>(array: T[]): T[] => {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = result[i];
    result[i] = result[j] as T;
    result[j] = temp as T;
  }
  return result;
};
