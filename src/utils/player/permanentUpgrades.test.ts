import { describe, expect, it } from "vitest";
import { INITIAL_PLAYER_STATS } from "@/data/config/characters";
import {
  PERMANENT_UPGRADES,
  PERMANENT_UPGRADE_LIST,
  PermanentUpgradeId,
} from "@/data/config/permanentUpgrades";
import { applyPassivesToPlayerStats } from "@/utils/passives/passiveUtils";
import {
  applyPermanentUpgrades,
  getLevelUpActions,
  getPermanentWeaponDelta,
  getUpgradePrice,
  getUpgradeRank,
} from "./permanentUpgrades";

const might = PERMANENT_UPGRADES[PermanentUpgradeId.Might];
const armor = PERMANENT_UPGRADES[PermanentUpgradeId.Armor];

describe("permanent upgrades config", () => {
  it("gives every upgrade its own stat, a positive price and at least one rank", () => {
    const stats = PERMANENT_UPGRADE_LIST.map((upgrade) => upgrade.stat);
    expect(new Set(stats).size).toBe(stats.length);

    for (const upgrade of PERMANENT_UPGRADE_LIST) {
      expect(upgrade.maxRank).toBeGreaterThan(0);
      expect(upgrade.basePrice).toBeGreaterThan(0);
      expect(upgrade.bonusPerRank).not.toBe(0);
    }
  });
});

describe("getUpgradePrice", () => {
  it("starts at the base price and grows with every owned rank", () => {
    expect(getUpgradePrice(might, 0)).toBe(200);
    expect(getUpgradePrice(might, 1)).toBe(400);
    expect(getUpgradePrice(might, 4)).toBe(1000);
  });

  it("follows the upgrade's price growth", () => {
    const gentle = { ...might, priceGrowth: 0.5 };
    expect(getUpgradePrice(gentle, 2)).toBe(400);
  });

  it("has no price at max rank", () => {
    expect(getUpgradePrice(might, might.maxRank)).toBeNull();
    expect(getUpgradePrice(armor, armor.maxRank + 1)).toBeNull();
  });
});

describe("getUpgradeRank", () => {
  it("defaults to 0 and stays inside 0..maxRank", () => {
    expect(getUpgradeRank(might, {})).toBe(0);
    expect(getUpgradeRank(might, { [PermanentUpgradeId.Might]: 99 })).toBe(5);
    expect(getUpgradeRank(might, { [PermanentUpgradeId.Might]: -2 })).toBe(0);
    expect(getUpgradeRank(might, { [PermanentUpgradeId.Might]: NaN })).toBe(0);
  });
});

describe("applyPermanentUpgrades", () => {
  it("returns equal stats when nothing is bought", () => {
    const result = applyPermanentUpgrades(INITIAL_PLAYER_STATS, {});
    expect(result).toEqual(INITIAL_PLAYER_STATS);
    expect(result).not.toBe(INITIAL_PLAYER_STATS);
  });

  it("adds flat bonuses and scales percent bonuses by the base value", () => {
    const result = applyPermanentUpgrades(INITIAL_PLAYER_STATS, {
      [PermanentUpgradeId.Armor]: 2,
      [PermanentUpgradeId.Recovery]: 3,
      [PermanentUpgradeId.MaxHealth]: 3,
      [PermanentUpgradeId.Might]: 5,
      [PermanentUpgradeId.MoveSpeed]: 2,
      [PermanentUpgradeId.Cooldown]: 2,
    });

    expect(result.armor).toBe(2);
    expect(result.recovery).toBeCloseTo(0.3);
    expect(result.maxHealth).toBeCloseTo(130);
    expect(result.might).toBeCloseTo(1.25);
    expect(result.moveSpeed).toBeCloseTo(3.3);
    expect(result.cooldown).toBeCloseTo(0.95);
    // Untouched stats stay as they were.
    expect(result.luck).toBe(INITIAL_PLAYER_STATS.luck);
    expect(result.growth).toBe(INITIAL_PLAYER_STATS.growth);
  });

  it("scales from the character's own base stats", () => {
    const tank = { ...INITIAL_PLAYER_STATS, maxHealth: 150, might: 1.2 };
    const result = applyPermanentUpgrades(tank, {
      [PermanentUpgradeId.MaxHealth]: 1,
      [PermanentUpgradeId.Might]: 2,
    });

    expect(result.maxHealth).toBeCloseTo(165);
    expect(result.might).toBeCloseTo(1.32);
  });

  it("ignores ranks above the maximum", () => {
    const result = applyPermanentUpgrades(INITIAL_PLAYER_STATS, {
      [PermanentUpgradeId.Armor]: 50,
    });
    expect(result.armor).toBe(armor.maxRank);
  });

  it("does not mutate the base stats", () => {
    const base = { ...INITIAL_PLAYER_STATS };
    applyPermanentUpgrades(base, { [PermanentUpgradeId.Might]: 5 });
    expect(base).toEqual(INITIAL_PLAYER_STATS);
  });

  it("is the base that in-run passives stack on", () => {
    const base = applyPermanentUpgrades(INITIAL_PLAYER_STATS, {
      [PermanentUpgradeId.MaxHealth]: 1,
      [PermanentUpgradeId.Might]: 2,
    });
    const effective = applyPassivesToPlayerStats(base, {
      add: { maxHealth: 20 },
      mult: { might: 1.1 },
    });

    expect(effective.maxHealth).toBeCloseTo(130);
    expect(effective.might).toBeCloseTo(1.21);
  });
});

describe("weapon and level-up upgrades", () => {
  it("changes nothing on the weapons until something is bought", () => {
    expect(getPermanentWeaponDelta({})).toEqual({
      weaponAdd: {},
      weaponMult: {},
    });
  });

  it("turns bought ranks into weapon multipliers and additions", () => {
    const delta = getPermanentWeaponDelta({
      [PermanentUpgradeId.Duration]: 2,
      [PermanentUpgradeId.Amount]: 1,
    });
    expect(delta.weaponMult?.duration).toBeCloseTo(1.3);
    expect(delta.weaponAdd?.amount).toBe(1);
    expect(delta.weaponMult?.speed).toBeUndefined();
  });

  it("does not touch the player stats for a weapon upgrade", () => {
    expect(
      applyPermanentUpgrades(INITIAL_PLAYER_STATS, {
        [PermanentUpgradeId.Duration]: 2,
        [PermanentUpgradeId.Reroll]: 3,
      }),
    ).toEqual(INITIAL_PLAYER_STATS);
  });

  it("starts with no rerolls, skips or banishes and adds the bought ones", () => {
    expect(getLevelUpActions({})).toEqual({
      rerolls: 0,
      skips: 0,
      banishes: 0,
    });
    expect(
      getLevelUpActions({
        [PermanentUpgradeId.Reroll]: 3,
        [PermanentUpgradeId.Banish]: 1,
      }),
    ).toEqual({ rerolls: 3, skips: 0, banishes: 1 });
  });

  it("grants a revival as a player stat", () => {
    expect(
      applyPermanentUpgrades(INITIAL_PLAYER_STATS, {
        [PermanentUpgradeId.Revival]: 1,
      }).revivals,
    ).toBe(1);
  });
});
