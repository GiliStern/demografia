import { beforeEach, describe, expect, it, vi } from "vitest";
import { useGameStore } from "./gameStore";
import { usePlayerStore } from "./playerStore";
import { useSessionStore } from "./sessionStore";
import { useWeaponsStore } from "./weaponsStore";
import { getEnemyManager, resetEnemyManager } from "@/simulation/enemyManager";
import { getEnemy } from "@/data/config/enemiesNormalized";
import { shouldSpawnEnemy } from "@/utils/game/wavePlanning";
import { buildWeaponRuntime } from "@/utils/weapons/weaponLifecycle";
import {
  CharacterId,
  EnemyId,
  FloorPickupId,
  PassiveId,
  PauseReason,
} from "@/types";

const resetStores = () => {
  resetEnemyManager();
  useGameStore.setState(useGameStore.getInitialState(), true);
  usePlayerStore.setState(usePlayerStore.getInitialState(), true);
  useSessionStore.setState(useSessionStore.getInitialState(), true);
  useWeaponsStore.setState(useWeaponsStore.getInitialState(), true);
};

const start = () => useSessionStore.getState().startGame(CharacterId.Srulik);

/** Every level the build holds, weapons and passives together. */
const ownedLevels = () => {
  const { activeWeapons, weaponLevels, activeItems, passiveLevels } =
    useWeaponsStore.getState();
  return (
    activeWeapons.reduce((sum, id) => sum + (weaponLevels[id] ?? 1), 0) +
    activeItems.reduce((sum, id) => sum + (passiveLevels[id] ?? 1), 0)
  );
};

describe("player stats reach gameplay", () => {
  beforeEach(resetStores);

  it("grants the character's own passive at the start of a run", () => {
    start();

    expect(useWeaponsStore.getState().activeItems).toEqual([
      PassiveId.Privilege,
    ]);
    const player = usePlayerStore.getState();
    expect(player.getEffectivePlayerStats().maxHealth).toBe(120);
    expect(player.currentHealth).toBe(120);
  });

  it("Growth multiplies collected XP", () => {
    start();
    useWeaponsStore.getState().addPassive(PassiveId.Crown);

    useSessionStore.getState().addXp(3);

    expect(useSessionStore.getState().xp).toBeCloseTo(3.24);
  });

  it("Greed multiplies collected gold and carries the fraction over", () => {
    start();
    useWeaponsStore.getState().addPassive(PassiveId.Greed);
    const collect = () =>
      useSessionStore.getState().collectPickup(FloorPickupId.Coins);

    for (let i = 0; i < 9; i++) collect();
    expect(useSessionStore.getState().gold).toBe(9);

    collect();
    expect(useSessionStore.getState().gold).toBe(11);
  });

  it("a chest gives gold and a free upgrade without a level-up", () => {
    start();
    vi.spyOn(Math, "random").mockReturnValue(0.99); // a wood chest
    const before = useSessionStore.getState();
    const ownedBefore = ownedLevels();
    before.collectPickup(FloorPickupId.Chest);
    vi.restoreAllMocks();

    const after = useSessionStore.getState();
    expect(after.gold).toBe(25);
    expect(after.level).toBe(before.level);
    expect(after.isPaused).toBe(true);
    expect(after.pauseReason).toBe(PauseReason.Chest);
    expect(after.chestReward).toMatchObject({
      tier: "wood",
      gold: 25,
      picksLeft: 1,
    });
    expect(after.chestReward?.choices.length).toBeGreaterThan(0);
    expect(ownedLevels()).toBe(ownedBefore);

    after.pickChestGift(after.chestReward!.choices[0]!);
    expect(ownedLevels()).toBe(ownedBefore + 1);
    const resumed = useSessionStore.getState();
    expect(resumed.isPaused).toBe(false);
    expect(resumed.chestReward).toBeNull();
  });

  it("a better chest gives more picks and more gold", () => {
    start();
    const ownedBefore = ownedLevels();
    useSessionStore
      .getState()
      .collectPickup(FloorPickupId.Chest, { minChestTier: "gold" });

    const after = useSessionStore.getState();
    expect(after.gold).toBe(200);
    expect(after.chestReward?.tier).toBe("gold");
    expect(after.chestReward?.picksLeft).toBe(5);

    for (let pick = 1; pick <= 5; pick++) {
      const reward = useSessionStore.getState().chestReward;
      expect(reward?.picksLeft).toBe(6 - pick);
      useSessionStore.getState().pickChestGift(reward!.choices[0]!);
      expect(ownedLevels()).toBe(ownedBefore + pick);
    }
    expect(useSessionStore.getState().chestReward).toBeNull();
    expect(useSessionStore.getState().isPaused).toBe(false);
  });

  it("Magnet passive raises the magnet stat that pickup range scales with", () => {
    start();
    useWeaponsStore.getState().addPassive(PassiveId.Magnet);

    expect(usePlayerStore.getState().getEffectivePlayerStats().magnet).toBe(
      1.5,
    );
  });

  it("Area scales the weapon runtime", () => {
    start();
    useWeaponsStore.getState().addPassive(PassiveId.ShabbatCandles);
    const playerStats = usePlayerStore.getState().getEffectivePlayerStats();
    const weaponStats = useWeaponsStore
      .getState()
      .getWeaponStats(useWeaponsStore.getState().activeWeapons[0]!);

    expect(buildWeaponRuntime(weaponStats, playerStats).area).toBeCloseTo(1.1);
  });

  it("Curse shortens the wait between spawns", () => {
    const config = { id: EnemyId.StreetCats, spawnInterval: 1, maxActive: 10 };

    expect(shouldSpawnEnemy(config, 0, 0, 0.8)).toBe(false);
    expect(shouldSpawnEnemy(config, 0, 0, 0.8, 1.5)).toBe(true);
  });
});

describe("dying enemies", () => {
  beforeEach(resetStores);

  it("leave the target map as soon as their HP hits zero", () => {
    const manager = getEnemyManager();
    const enemyData = getEnemy(EnemyId.StreetCats);
    if (!enemyData) throw new Error("Enemy data not found");
    manager.spawnEnemy("e1", EnemyId.StreetCats, { x: 0, y: 0 }, enemyData);

    manager.applyHit("e1", 999, 0, { x: 1, y: 0 });

    expect(manager.getEnemyPositions().has("e1")).toBe(false);
    expect(manager.hasEnemy("e1")).toBe(true);
  });
});
