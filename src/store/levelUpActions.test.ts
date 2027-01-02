import { beforeEach, describe, expect, it } from "vitest";
import {
  buildUpgradeChoices,
  getBanishKey,
  useGameStore,
} from "./gameStore";
import { usePlayerStore } from "./playerStore";
import { useSessionStore } from "./sessionStore";
import { useWeaponsStore } from "./weaponsStore";
import { resetEnemyManager } from "@/simulation/enemyManager";
import { resetXpOrbManager } from "@/simulation/xpOrbManager";
import { useProgressStore } from "./progressStore";
import { PermanentUpgradeId } from "@/data/config/permanentUpgrades";
import {
  CharacterId,
  FloorPickupId,
  ItemKind,
  PauseReason,
  WeaponId,
} from "@/types";

/** Nothing is free: the actions are bought in the store, two of each here. */
const LEVEL_UP_ACTIONS = { rerolls: 2, skips: 2, banishes: 2 };

const startAtLevelUp = (xp = 5) => {
  useSessionStore.getState().startGame(CharacterId.Srulik);
  useSessionStore.getState().addXp(xp);
  return useSessionStore.getState();
};

describe("level-up actions", () => {
  beforeEach(() => {
    resetEnemyManager();
    useGameStore.getState().clearProjectiles();
    resetXpOrbManager();
    useGameStore.setState(useGameStore.getInitialState(), true);
    usePlayerStore.setState(usePlayerStore.getInitialState(), true);
    useSessionStore.setState(useSessionStore.getInitialState(), true);
    useWeaponsStore.setState(useWeaponsStore.getInitialState(), true);
    useProgressStore.setState({
      ...useProgressStore.getInitialState(),
      upgradeRanks: {
        [PermanentUpgradeId.Reroll]: LEVEL_UP_ACTIONS.rerolls,
        [PermanentUpgradeId.Skip]: LEVEL_UP_ACTIONS.skips,
        [PermanentUpgradeId.Banish]: LEVEL_UP_ACTIONS.banishes,
      },
    });
  });

  it("gives no actions to a player who bought none", () => {
    useProgressStore.setState({ upgradeRanks: {} });
    const state = startAtLevelUp();
    expect(state.rerollsLeft).toBe(0);
    expect(state.skipsLeft).toBe(0);
    expect(state.banishesLeft).toBe(0);
  });

  it("starts every run with the bought number of each action", () => {
    const state = startAtLevelUp();
    expect(state.rerollsLeft).toBe(LEVEL_UP_ACTIONS.rerolls);
    expect(state.skipsLeft).toBe(LEVEL_UP_ACTIONS.skips);
    expect(state.banishesLeft).toBe(LEVEL_UP_ACTIONS.banishes);
    expect(state.banished).toEqual([]);
  });

  it("reroll draws again, stays on the level-up and runs out", () => {
    startAtLevelUp();
    for (let used = 1; used <= LEVEL_UP_ACTIONS.rerolls; used++) {
      useSessionStore.getState().rerollUpgrades();
      const state = useSessionStore.getState();
      expect(state.rerollsLeft).toBe(LEVEL_UP_ACTIONS.rerolls - used);
      expect(state.pauseReason).toBe(PauseReason.LevelUp);
      expect(state.upgradeChoices.length).toBeGreaterThan(0);
    }
    const before = useSessionStore.getState().upgradeChoices;
    useSessionStore.getState().rerollUpgrades();
    expect(useSessionStore.getState().upgradeChoices).toBe(before);
    expect(useSessionStore.getState().rerollsLeft).toBe(0);
  });

  it("skip returns to the game without giving anything", () => {
    startAtLevelUp();
    const weaponsBefore = useWeaponsStore.getState();
    useSessionStore.getState().skipUpgrade();

    const state = useSessionStore.getState();
    expect(state.isPaused).toBe(false);
    expect(state.pauseReason).toBe(PauseReason.None);
    expect(state.skipsLeft).toBe(LEVEL_UP_ACTIONS.skips - 1);
    const weaponsAfter = useWeaponsStore.getState();
    expect(weaponsAfter.activeWeapons).toEqual(weaponsBefore.activeWeapons);
    expect(weaponsAfter.activeItems).toEqual(weaponsBefore.activeItems);
    expect(weaponsAfter.weaponLevels).toEqual(weaponsBefore.weaponLevels);
  });

  it("skip moves on to the next queued level-up", () => {
    // 100 + 120 XP is two levels at once.
    const state = startAtLevelUp(22);
    expect(state.pendingLevelUps).toBe(1);
    state.skipUpgrade();

    const next = useSessionStore.getState();
    expect(next.pauseReason).toBe(PauseReason.LevelUp);
    expect(next.pendingLevelUps).toBe(0);
    expect(next.upgradeChoices.length).toBeGreaterThan(0);
  });

  it("a banished item is never offered again in the run", () => {
    const state = startAtLevelUp();
    const choice = state.upgradeChoices[0]!;
    const key = getBanishKey(choice);
    state.banishUpgrade(choice);

    const after = useSessionStore.getState();
    expect(after.banished).toEqual([key]);
    expect(after.banishesLeft).toBe(LEVEL_UP_ACTIONS.banishes - 1);
    expect(after.pauseReason).toBe(PauseReason.LevelUp);
    for (let draw = 0; draw < 50; draw++) {
      const keys = buildUpgradeChoices(
        useWeaponsStore.getState(),
        after.banished,
      ).map(getBanishKey);
      expect(keys).not.toContain(key);
    }
    expect(after.upgradeChoices.map(getBanishKey)).not.toContain(key);
  });

  it("does not banish an evolution", () => {
    const state = startAtLevelUp();
    state.banishUpgrade({
      kind: ItemKind.Weapon,
      weaponId: WeaponId.Sabra,
      isNew: false,
      currentLevel: 8,
      evolvesFrom: WeaponId.Sabra,
    });
    const after = useSessionStore.getState();
    expect(after.banished).toEqual([]);
    expect(after.banishesLeft).toBe(LEVEL_UP_ACTIONS.banishes);
  });

  it("a chest never offers a banished item", () => {
    const state = startAtLevelUp();
    const keys = state.upgradeChoices.slice(0, 2).map(getBanishKey);
    state.skipUpgrade();
    useSessionStore.setState({ banished: keys });

    for (let chest = 0; chest < 20; chest++) {
      useSessionStore.getState().collectPickup(FloorPickupId.Chest);
      const items = useSessionStore.getState().chestReward?.choices ?? [];
      for (const item of items) {
        if (item.kind === ItemKind.Weapon && item.evolvesFrom) continue;
        expect(keys).not.toContain(getBanishKey(item));
      }
      useSessionStore.getState().closeChest();
    }
  });
});

describe("what the first level-up offers", () => {
  it("is a new weapon far more often than not", () => {
    useProgressStore.setState(useProgressStore.getInitialState());
    let offers = 0;
    let withNewWeapon = 0;
    for (let run = 0; run < 2000; run++) {
      const { upgradeChoices } = startAtLevelUp();
      expect(upgradeChoices).toHaveLength(3);
      expect(new Set(upgradeChoices.map(getBanishKey)).size).toBe(3);
      offers++;
      if (
        upgradeChoices.some(
          (choice) => choice.kind === ItemKind.Weapon && choice.isNew,
        )
      ) {
        withNewWeapon++;
      }
    }
    expect(withNewWeapon / offers).toBeGreaterThan(0.75);
  });
});
