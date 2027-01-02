import { describe, expect, it } from "vitest";
import { ItemKind, PassiveId, WeaponId, type UpgradeOption } from "@/types";
import { pickChestChoices } from "./chest";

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
