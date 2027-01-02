import { describe, expect, it } from "vitest";
import { ItemKind, PassiveId, WeaponId, type UpgradeOption } from "@/types";
import { pickChestChoices, rollChestTier } from "./chest";

const levelUp: UpgradeOption = {
  kind: ItemKind.Weapon,
  weaponId: WeaponId.Pitas,
  isNew: false,
} as UpgradeOption;
const passive: UpgradeOption = {
  kind: ItemKind.Passive,
  passiveId: PassiveId.Gat,
  isNew: true,
} as UpgradeOption;
const evolution: UpgradeOption = {
  kind: ItemKind.Weapon,
  weaponId: WeaponId.HolyCactus,
  isNew: true,
  evolvesFrom: WeaponId.Sabra,
} as UpgradeOption;

describe("pickChestChoices", () => {
  it("offers only the evolution when one is available", () => {
    expect(pickChestChoices([levelUp, evolution, passive])).toEqual([
      evolution,
    ]);
  });

  it("offers the regular choices otherwise", () => {
    expect(pickChestChoices([levelUp, passive])).toEqual([levelUp, passive]);
  });

  it("offers nothing when there is nothing to upgrade", () => {
    expect(pickChestChoices([])).toEqual([]);
  });
});

describe("rollChestTier", () => {
  it("is mostly wood, sometimes silver and rarely gold at Luck 1", () => {
    expect(rollChestTier(1, "wood", () => 0.01)).toBe("gold");
    expect(rollChestTier(1, "wood", () => 0.1)).toBe("silver");
    expect(rollChestTier(1, "wood", () => 0.5)).toBe("wood");
  });

  it("Luck widens the better tiers", () => {
    expect(rollChestTier(2, "wood", () => 0.09)).toBe("gold");
    expect(rollChestTier(2, "wood", () => 0.45)).toBe("silver");
  });

  it("never rolls under the minimum", () => {
    expect(rollChestTier(1, "silver", () => 0.99)).toBe("silver");
    expect(rollChestTier(1, "silver", () => 0.01)).toBe("gold");
  });
});
