import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildEliteData,
  getEliteChance,
  getTimeHpMultiplier,
  scaleEnemyForTime,
} from "./enemyScaling";
import {
  ELITE_TUNING,
  ENEMY_SCALING,
  RANGED_ENEMIES,
} from "@/data/config/enemyScaling";
import { getEnemy } from "@/data/config/enemiesNormalized";
import { getEnemyManager, resetEnemyManager } from "@/simulation/enemyManager";
import { createEnemyShotManager } from "@/simulation/enemyShotManager";
import { EnemyId } from "@/types";

const cat = getEnemy(EnemyId.StreetCats)!;

describe("time scaling", () => {
  it("leaves the opening of a run at the base stats", () => {
    expect(getTimeHpMultiplier(0)).toBe(1);
    expect(getTimeHpMultiplier(ENEMY_SCALING.graceSeconds)).toBe(1);
    expect(scaleEnemyForTime(cat, 30)).toBe(cat);
  });

  it("adds HP and damage for every minute after that, and nothing else", () => {
    const late = scaleEnemyForTime(cat, ENEMY_SCALING.graceSeconds + 600);
    expect(late.stats.hp).toBe(
      Math.round(cat.stats.hp * (1 + 10 * ENEMY_SCALING.hpPerMinute)),
    );
    expect(late.stats.speed).toBe(cat.stats.speed);
    expect(late.stats.damage).toBeCloseTo(
      cat.stats.damage * (1 + 10 * ENEMY_SCALING.damagePerMinute),
    );
  });
});

describe("elites", () => {
  it("do not appear early, then grow more common up to a cap", () => {
    expect(getEliteChance(ELITE_TUNING.startTime - 1)).toBe(0);
    expect(getEliteChance(ELITE_TUNING.startTime)).toBe(ELITE_TUNING.chance);
    expect(getEliteChance(ELITE_TUNING.startTime + 120)).toBeCloseTo(
      ELITE_TUNING.chance + 2 * ELITE_TUNING.chancePerMinute,
    );
    expect(getEliteChance(99999)).toBe(ELITE_TUNING.maxChance);
  });

  it("are tougher, bigger and worth more, at the same speed", () => {
    const elite = buildEliteData(cat);
    expect(elite.stats.hp).toBe(cat.stats.hp * ELITE_TUNING.hpMultiplier);
    expect(elite.stats.xpDrop).toBe(
      cat.stats.xpDrop * ELITE_TUNING.xpMultiplier,
    );
    expect(elite.spriteConfig.scale).toBeGreaterThan(cat.spriteConfig.scale);
    expect(elite.stats.speed).toBe(cat.stats.speed);
  });
});

describe("ranged enemies", () => {
  const attack = RANGED_ENEMIES[EnemyId.TiktokStar]!;
  const star = getEnemy(EnemyId.TiktokStar)!;
  const context = (fireShot = vi.fn()) => ({
    getPlayerPosition: () => ({ x: 0, y: 0 }),
    getViewportBounds: () => null,
    getCullDistance: () => 9999,
    reportContactDamage: vi.fn(),
    fireShot,
  });

  beforeEach(() => resetEnemyManager());

  it("walk in until the player is in range, then stand and shoot", () => {
    const manager = getEnemyManager();
    manager.spawnEnemy("far", EnemyId.TiktokStar, { x: attack.range + 4, y: 0 }, star);
    manager.spawnEnemy("near", EnemyId.TiktokStar, { x: attack.range - 1, y: 0 }, star);
    const fireShot = vi.fn();

    manager.tick(0.5, 0, context(fireShot));
    expect(manager.getEnemy("far")!.position.x).toBeLessThan(attack.range + 4);
    expect(manager.getEnemy("near")!.position.x).toBe(attack.range - 1);
    expect(fireShot).not.toHaveBeenCalled();

    manager.tick(0.6, 0.5, context(fireShot));
    expect(fireShot).toHaveBeenCalledTimes(1);
    expect(fireShot.mock.calls[0]![1]).toEqual({ x: -1, y: 0 });

    // Not again until the cooldown has passed.
    manager.tick(0.1, 1.1, context(fireShot));
    expect(fireShot).toHaveBeenCalledTimes(1);
  });

  it("a walking enemy never shoots", () => {
    const manager = getEnemyManager();
    manager.spawnEnemy("cat", EnemyId.StreetCats, { x: 2, y: 0 }, cat);
    const fireShot = vi.fn();
    for (let i = 0; i < 20; i++) manager.tick(0.2, i * 0.2, context(fireShot));
    expect(fireShot).not.toHaveBeenCalled();
  });
});

describe("enemy shots", () => {
  const shot = { x: 5, y: 0, vx: -5, vy: 0, radius: 0.3, damage: 10, remaining: 3 };

  it("fly straight and hurt the player once when they land", () => {
    const manager = createEnemyShotManager();
    manager.add(shot);
    const hurt = vi.fn();

    manager.tick(0.5, { x: 0, y: 0 }, hurt);
    expect(manager.getShots()[0]!.x).toBe(2.5);
    expect(hurt).not.toHaveBeenCalled();

    manager.tick(0.5, { x: 0, y: 0 }, hurt);
    expect(hurt).toHaveBeenCalledExactlyOnceWith(10);
    expect(manager.getShots()).toHaveLength(0);
  });

  it("fade when they miss", () => {
    const manager = createEnemyShotManager();
    manager.add(shot);
    const hurt = vi.fn();
    for (let i = 0; i < 40; i++) manager.tick(0.1, { x: 0, y: 8 }, hurt);
    expect(hurt).not.toHaveBeenCalled();
    expect(manager.getShots()).toHaveLength(0);
  });
});
