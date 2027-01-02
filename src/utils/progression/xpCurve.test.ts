import { describe, expect, it } from "vitest";
import { getLevelXp, getNextLevelXp } from "./xpCurve";

const curve = {
  firstLevelXp: 5,
  steps: [
    { fromLevel: 1, increase: 10 },
    { fromLevel: 20, increase: 13 },
    { fromLevel: 40, increase: 16 },
  ],
};

const totalToReach = (level: number) => {
  let total = 0;
  for (let l = 1; l < level; l += 1) total += getLevelXp(l, curve);
  return total;
};

describe("xp curve", () => {
  it("costs 5 for the first level and 10 more for each level after", () => {
    expect(getLevelXp(1, curve)).toBe(5);
    expect(getLevelXp(2, curve)).toBe(15);
    expect(getLevelXp(3, curve)).toBe(25);
    expect(getNextLevelXp(5, 2, curve)).toBe(15);
  });

  it("matches the Vampire Survivors totals for the first 20 levels", () => {
    expect(totalToReach(2)).toBe(5);
    expect(totalToReach(5)).toBe(80);
    expect(totalToReach(10)).toBe(405);
    expect(totalToReach(20)).toBe(1805);
  });

  it("grows by a bigger step from level 20 and again from level 40", () => {
    expect(getLevelXp(21, curve) - getLevelXp(20, curve)).toBe(13);
    expect(getLevelXp(41, curve) - getLevelXp(40, curve)).toBe(16);
  });
});
