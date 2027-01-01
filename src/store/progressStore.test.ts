import { beforeEach, describe, expect, it } from "vitest";
import {
  PERMANENT_UPGRADES,
  PermanentUpgradeId,
} from "@/data/config/permanentUpgrades";
import { CharacterId } from "@/types";
import { useGameStore } from "./gameStore";
import { usePlayerStore } from "./playerStore";
import { useProgressStore } from "./progressStore";
import { useSessionStore } from "./sessionStore";
import { useWeaponsStore } from "./weaponsStore";

const resetStores = () => {
  useProgressStore.setState(useProgressStore.getInitialState(), true);
  useGameStore.setState(useGameStore.getInitialState(), true);
  usePlayerStore.setState(usePlayerStore.getInitialState(), true);
  useSessionStore.setState(useSessionStore.getInitialState(), true);
  useWeaponsStore.setState(useWeaponsStore.getInitialState(), true);
};

const progress = () => useProgressStore.getState();

describe("upgrades store", () => {
  beforeEach(resetStores);

  it("buys a rank: deducts the price and raises the rank", () => {
    progress().addCoins(1000);

    expect(progress().buyUpgrade(PermanentUpgradeId.Might)).toBe(true);

    expect(progress().coins).toBe(800);
    expect(progress().upgradeRanks[PermanentUpgradeId.Might]).toBe(1);
    expect(progress().upgradeCoinsSpent).toBe(200);
  });

  it("charges more for each following rank", () => {
    progress().addCoins(1000);

    progress().buyUpgrade(PermanentUpgradeId.Might);
    progress().buyUpgrade(PermanentUpgradeId.Might);

    expect(progress().coins).toBe(400);
    expect(progress().upgradeRanks[PermanentUpgradeId.Might]).toBe(2);
  });

  it("refuses to buy without enough coins", () => {
    progress().addCoins(199);

    expect(progress().buyUpgrade(PermanentUpgradeId.Might)).toBe(false);

    expect(progress().coins).toBe(199);
    expect(progress().upgradeRanks).toEqual({});
    expect(progress().upgradeCoinsSpent).toBe(0);
  });

  it("refuses to buy past the max rank", () => {
    const { maxRank } = PERMANENT_UPGRADES[PermanentUpgradeId.Area];
    progress().addCoins(100000);
    for (let i = 0; i < maxRank; i++) {
      expect(progress().buyUpgrade(PermanentUpgradeId.Area)).toBe(true);
    }
    const coinsAtMax = progress().coins;

    expect(progress().buyUpgrade(PermanentUpgradeId.Area)).toBe(false);

    expect(progress().coins).toBe(coinsAtMax);
    expect(progress().upgradeRanks[PermanentUpgradeId.Area]).toBe(maxRank);
  });

  it("refunds every spent coin and resets all ranks", () => {
    progress().addCoins(5000);
    progress().buyUpgrade(PermanentUpgradeId.Might);
    progress().buyUpgrade(PermanentUpgradeId.Might);
    progress().buyUpgrade(PermanentUpgradeId.Armor);
    expect(progress().coins).toBe(5000 - 200 - 400 - 600);

    progress().refundUpgrades();

    expect(progress().coins).toBe(5000);
    expect(progress().upgradeRanks).toEqual({});
    expect(progress().upgradeCoinsSpent).toBe(0);
  });

  it("keeps high scores when refunding", () => {
    progress().addHighScore({ time: 60, killCount: 5, gold: 3 });
    progress().refundUpgrades();
    expect(progress().highScores).toHaveLength(1);
  });
});

describe("permanent upgrades in a run", () => {
  beforeEach(resetStores);

  const start = () => useSessionStore.getState().startGame(CharacterId.Srulik);

  it("starts a run with the bought bonuses in the base stats", () => {
    progress().addCoins(100000);
    progress().buyUpgrade(PermanentUpgradeId.MaxHealth);
    progress().buyUpgrade(PermanentUpgradeId.Armor);
    progress().buyUpgrade(PermanentUpgradeId.Might);

    start();

    const player = usePlayerStore.getState();
    const stats = player.getEffectivePlayerStats();
    // 100 base +10% from the store, then +20 from Srulik's Privilege passive.
    expect(stats.maxHealth).toBeCloseTo(130);
    expect(player.currentHealth).toBeCloseTo(130);
    expect(stats.armor).toBe(1);
    expect(stats.might).toBeCloseTo(1.05);
  });

  it("drops the bonuses from the next run after a refund", () => {
    progress().addCoins(100000);
    progress().buyUpgrade(PermanentUpgradeId.MaxHealth);
    start();
    progress().refundUpgrades();

    start();

    const stats = usePlayerStore.getState().getEffectivePlayerStats();
    expect(stats.maxHealth).toBe(120);
  });
});
