import { beforeEach, describe, expect, it, vi } from "vitest";
import { getEnemyManager, resetEnemyManager } from "./enemyManager";
import { blowShofar, PICKUP_EFFECTS } from "./pickupEffects";
import { getEnemy } from "@/data/config/enemiesNormalized";
import { EnemyId } from "@/types";

const bounds = { halfWidth: 10, halfHeight: 6, width: 20, height: 12 };
const origin = { x: 0, y: 0 };

const cat = () => {
  const data = getEnemy(EnemyId.StreetCats);
  if (!data) throw new Error("Enemy data not found");
  return data;
};

const tickContext = (isFrozen: boolean, reportContactDamage = vi.fn()) => ({
  getPlayerPosition: () => origin,
  getViewportBounds: () => null,
  getCullDistance: () => 9999,
  reportContactDamage,
  isFrozen: () => isFrozen,
});

describe("shofar", () => {
  beforeEach(() => resetEnemyManager());

  it("kills the enemies on screen and leaves the ones off screen", () => {
    const manager = getEnemyManager();
    manager.spawnEnemy("near", EnemyId.StreetCats, { x: 5, y: 3 }, cat());
    manager.spawnEnemy("far", EnemyId.StreetCats, { x: 30, y: 0 }, cat());

    expect(blowShofar(manager, origin, bounds)).toBe(1);
    expect(manager.isAlive("near")).toBe(false);
    expect(manager.isAlive("far")).toBe(true);
  });

  it("still pays out: the dead go through the normal death path", () => {
    const manager = getEnemyManager();
    manager.spawnEnemy("near", EnemyId.StreetCats, { x: 5, y: 3 }, cat());
    blowShofar(manager, origin, bounds);

    const events = manager.tick(10, 0, tickContext(false));
    expect(events).toHaveLength(1);
    expect(events[0]?.wasCulled).toBeUndefined();
    expect(events[0]?.xpDrop).toBe(cat().stats.xpDrop);
  });

  it("only wounds a miniboss or a boss", () => {
    const manager = getEnemyManager();
    const tough = { ...cat(), stats: { ...cat().stats, hp: 1000 } };
    manager.spawnEnemy("mini", EnemyId.StreetCats, { x: 1, y: 0 }, tough, {
      isMiniboss: true,
    });
    manager.spawnEnemy("boss", EnemyId.StreetCats, { x: 2, y: 0 }, tough, {
      boss: { hitRadius: 1 },
    });

    blowShofar(manager, origin, bounds);
    const left = 1000 - PICKUP_EFFECTS.shofarBossDamage;
    expect(manager.getEnemy("mini")?.hp).toBe(left);
    expect(manager.getEnemy("boss")?.hp).toBe(left);
  });
});

describe("red light", () => {
  beforeEach(() => resetEnemyManager());

  it("holds the enemies in place and stops their contact damage", () => {
    const manager = getEnemyManager();
    manager.spawnEnemy("walker", EnemyId.StreetCats, { x: 5, y: 0 }, cat());
    manager.spawnEnemy("toucher", EnemyId.StreetCats, { x: 0.1, y: 0 }, cat());
    const damage = vi.fn();

    manager.tick(0.5, 0, tickContext(true, damage));
    expect(manager.getEnemy("walker")?.position.x).toBe(5);
    expect(damage).not.toHaveBeenCalled();

    manager.tick(0.5, 0.5, tickContext(false, damage));
    expect(manager.getEnemy("walker")?.position.x).toBeLessThan(5);
    expect(damage).toHaveBeenCalled();
  });

  it("does not stop a boss", () => {
    const manager = getEnemyManager();
    manager.spawnEnemy("boss", EnemyId.StreetCats, { x: 5, y: 0 }, cat(), {
      boss: { hitRadius: 1 },
    });
    manager.tick(0.5, 0, tickContext(true));
    expect(manager.getEnemy("boss")?.position.x).toBeLessThan(5);
  });
});
