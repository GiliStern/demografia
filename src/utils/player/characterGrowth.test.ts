import { describe, expect, it } from "vitest";
import { CHARACTERS, INITIAL_PLAYER_STATS } from "@/data/config/characters";
import { CharacterId, type CharacterGrowth } from "@/types";
import { applyCharacterGrowth, getGrowthSteps } from "./characterGrowth";

const might: CharacterGrowth = {
  stat: "might",
  mode: "percent",
  perStep: 0.1,
  everyLevels: 10,
  maxSteps: 5,
};

describe("character growth", () => {
  it("gives a step every few levels up to the cap", () => {
    expect(getGrowthSteps(might, 1)).toBe(0);
    expect(getGrowthSteps(might, 9)).toBe(0);
    expect(getGrowthSteps(might, 10)).toBe(1);
    expect(getGrowthSteps(might, 35)).toBe(3);
    expect(getGrowthSteps(might, 200)).toBe(5);
  });

  it("grows a percent stat from its base value", () => {
    const stats = applyCharacterGrowth(INITIAL_PLAYER_STATS, might, 20);
    expect(stats.might).toBeCloseTo(1.2);
    expect(stats.maxHealth).toBe(INITIAL_PLAYER_STATS.maxHealth);
  });

  it("adds a flat stat and shortens a cooldown", () => {
    const armor = CHARACTERS[CharacterId.KingOfPitas].growth;
    const cooldown = CHARACTERS[CharacterId.Mendel].growth;
    expect(applyCharacterGrowth(INITIAL_PLAYER_STATS, armor, 20).armor).toBe(2);
    expect(
      applyCharacterGrowth(INITIAL_PLAYER_STATS, cooldown, 10).cooldown,
    ).toBeCloseTo(0.94);
  });

  it("leaves the stats alone before the first step", () => {
    expect(applyCharacterGrowth(INITIAL_PLAYER_STATS, might, 3)).toBe(
      INITIAL_PLAYER_STATS,
    );
  });

  it("describes every character's bonus", () => {
    for (const character of Object.values(CHARACTERS)) {
      expect(character.bonus_he.length, character.id).toBeGreaterThan(0);
      expect(character.growth, character.id).toBeDefined();
    }
  });
});
