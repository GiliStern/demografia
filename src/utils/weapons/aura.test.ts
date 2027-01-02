import { describe, expect, it } from "vitest";
import {
  AURA_BASE_RADIUS,
  canAuraHit,
  getAuraPulse,
  getAuraPushDirection,
  getAuraRadius,
  isInAura,
  pruneAuraHits,
} from "./aura";
import { WEAPONS } from "@/data/config/weaponsConfig";
import { CHARACTERS } from "@/data/config/characters";
import { resolveWeaponStats } from "./weaponUtils";
import { WeaponId } from "@/types";

describe("aura geometry", () => {
  it("scales the radius with area", () => {
    expect(getAuraRadius(1)).toBe(AURA_BASE_RADIUS);
    expect(getAuraRadius(2)).toBe(AURA_BASE_RADIUS * 2);
  });

  it("contains targets up to the radius, plus the target's own size", () => {
    const center = { x: 10, y: -4 };
    expect(isInAura(center, 2, { x: 10, y: -4 })).toBe(true);
    expect(isInAura(center, 2, { x: 12, y: -4 })).toBe(true);
    expect(isInAura(center, 2, { x: 12.1, y: -4 })).toBe(false);
    expect(isInAura(center, 2, { x: 12.4, y: -4 }, 0.5)).toBe(true);
    expect(isInAura(center, 2, { x: 10, y: -6.6 }, 0.5)).toBe(false);
    // Diagonal: inside the bounding square but outside the circle.
    expect(isInAura(center, 2, { x: 11.9, y: -2.1 })).toBe(false);
  });

  it("pushes targets straight away from the centre", () => {
    const dir = getAuraPushDirection({ x: 1, y: 1 }, { x: 4, y: 5 });
    expect(dir.x).toBeCloseTo(0.6);
    expect(dir.y).toBeCloseTo(0.8);
    expect(getAuraPushDirection({ x: 0, y: 0 }, { x: -3, y: 0 })).toEqual({
      x: -1,
      y: 0,
    });
    expect(getAuraPushDirection({ x: 2, y: 2 }, { x: 2, y: 2 })).toEqual({
      x: 1,
      y: 0,
    });
  });
});

describe("aura hit timing", () => {
  it("hits a new target at once, then once per interval", () => {
    expect(canAuraHit(undefined, 5, 1.3)).toBe(true);
    expect(canAuraHit(5, 5.5, 1.3)).toBe(false);
    expect(canAuraHit(5, 6.29, 1.3)).toBe(false);
    expect(canAuraHit(5, 6.5, 1.3)).toBe(true);
  });

  it("forgets only targets whose timer has run out", () => {
    const hits = new Map([
      ["old", 1],
      ["recent", 4.5],
    ]);
    pruneAuraHits(hits, 5, 1.3);
    expect([...hits.keys()]).toEqual(["recent"]);
  });

  it("pulses gently and never disappears", () => {
    for (let t = 0; t < 5; t += 0.1) {
      const { opacity } = getAuraPulse(t);
      expect(opacity).toBeGreaterThanOrEqual(0.75);
      expect(opacity).toBeLessThanOrEqual(1);
    }
    expect(getAuraPulse(0).opacity).not.toBe(getAuraPulse(0.4).opacity);
  });
});

describe("Amba config", () => {
  const amba = WEAPONS[WeaponId.Amba];

  it("is an aura weapon with an icon and is nobody's starting weapon", () => {
    expect(amba.type).toBe("aura");
    expect(amba.name_he).toBe("עמבה");
    expect(amba.sprite_config.iconUrl).toBeTruthy();
    for (const character of Object.values(CHARACTERS)) {
      expect(character.starting_weapon_id).not.toBe(WeaponId.Amba);
    }
  });

  it("describes every level up to max", () => {
    expect(amba.maxLevel).toBe(8);
    expect(amba.levels?.map((l) => l.level)).toEqual([2, 3, 4, 5, 6, 7, 8]);
  });

  it("grows damage and area and shortens the hit interval with level", () => {
    const lvl1 = resolveWeaponStats(amba, 1);
    const lvl8 = resolveWeaponStats(amba, 8);
    expect(lvl1).toMatchObject({ damage: 5, area: 1, cooldown: 1.3 });
    expect(lvl1.knockback).toBeGreaterThan(0);
    expect(lvl8.damage).toBe(14);
    expect(lvl8.area).toBeCloseTo(2);
    expect(lvl8.cooldown).toBeCloseTo(1);

    let previous = lvl1;
    for (let level = 2; level <= 8; level++) {
      const stats = resolveWeaponStats(amba, level);
      expect(stats.damage).toBeGreaterThan(previous.damage);
      expect(stats.area).toBeGreaterThanOrEqual(previous.area);
      expect(stats.cooldown).toBeLessThanOrEqual(previous.cooldown);
      previous = stats;
    }
  });
});
