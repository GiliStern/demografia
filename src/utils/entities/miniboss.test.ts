import { describe, expect, it } from "vitest";
import { EnemyId } from "@/types";
import { getEnemy } from "@/data/config/enemiesNormalized";
import { MINIBOSSES, MINIBOSS_TUNING } from "@/data/config/minibosses";
import { WaveId } from "@/data/config/waves";
import { buildMinibossData, getDueMinibosses } from "./miniboss";

const cat = getEnemy(EnemyId.StreetCats)!;

describe("buildMinibossData", () => {
  it("makes the enemy much tougher, bigger and harder to push", () => {
    const boss = buildMinibossData(cat, 4);
    expect(boss.stats.hp).toBe(MINIBOSS_TUNING.hpPerLevel * 4);
    expect(boss.stats.damage).toBeGreaterThan(cat.stats.damage);
    expect(boss.stats.speed).toBeLessThan(cat.stats.speed);
    expect(boss.stats.xpDrop).toBe(cat.stats.xpDrop * MINIBOSS_TUNING.xpMultiplier);
    expect(boss.stats.knockbackResistance).toBeGreaterThan(
      cat.stats.knockbackResistance ?? 0,
    );
    expect(boss.spriteConfig.scale).toBeGreaterThan(cat.spriteConfig.scale);
    expect(boss.spriteConfig.textureUrl).toBe(cat.spriteConfig.textureUrl);
  });

  it("gets tougher with the level of the player", () => {
    expect(buildMinibossData(cat, 10).stats.hp).toBeGreaterThan(
      buildMinibossData(cat, 5).stats.hp,
    );
  });

  it("leaves the regular enemy untouched", () => {
    const hp = cat.stats.hp;
    buildMinibossData(cat, 5);
    expect(cat.stats.hp).toBe(hp);
  });
});

describe("getDueMinibosses", () => {
  const schedule = [
    { time: 60, enemyId: EnemyId.StreetCats },
    { time: 150, enemyId: EnemyId.Hipster },
  ];

  it("returns a miniboss exactly once, on the frame its time passes", () => {
    expect(getDueMinibosses(schedule, 59.9, 59.95)).toHaveLength(0);
    expect(getDueMinibosses(schedule, 59.95, 60.01)).toEqual([schedule[0]]);
    expect(getDueMinibosses(schedule, 60.01, 60.03)).toHaveLength(0);
  });

  it("returns every miniboss a long frame skipped over", () => {
    expect(getDueMinibosses(schedule, 0, 200)).toHaveLength(2);
  });
});

describe("miniboss schedule", () => {
  it("is in time order and only uses known enemies", () => {
    const schedule = MINIBOSSES[WaveId.TelAviv];
    expect(schedule.length).toBeGreaterThan(0);
    schedule.forEach((spawn, index) => {
      expect(getEnemy(spawn.enemyId), spawn.enemyId).toBeDefined();
      if (index > 0) {
        expect(spawn.time).toBeGreaterThan(schedule[index - 1]!.time);
      }
    });
  });
});
