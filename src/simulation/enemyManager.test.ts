import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetEnemyManager, getEnemyManager,
  createContactDamageReporter,
} from "./enemyManager";
import { EnemyId } from "@/types";
import { getEnemy } from "@/data/config/enemiesNormalized";

describe("enemyManager", () => {
  beforeEach(() => {
    resetEnemyManager();
  });

  it("spawns, updates position via tick, and removes enemies", () => {
    const manager = getEnemyManager();
    const enemyData = getEnemy(EnemyId.StreetCats);
    if (!enemyData) throw new Error("Enemy data not found");

    manager.spawnEnemy(
      "enemy-1",
      EnemyId.StreetCats,
      { x: 1, y: 2 },
      enemyData,
    );
    expect(manager.getEnemy("enemy-1")?.position).toEqual({ x: 1, y: 2 });
    expect(manager.hasEnemy("enemy-1")).toBe(true);

    const ctx = {
      getPlayerPosition: () => ({ x: 5, y: 8 }),
      getViewportBounds: () => null,
      getCullDistance: () => 9999,
      reportContactDamage: vi.fn(),
    };

    manager.tick(0.1, 0, ctx);
    const afterTick = manager.getEnemy("enemy-1");
    expect(afterTick).toBeDefined();
    expect(afterTick!.position.x).toBeGreaterThan(1);
    expect(afterTick!.position.y).toBeGreaterThan(2);

    manager.removeEnemy("enemy-1");
    expect(manager.getEnemy("enemy-1")).toBeUndefined();
    expect(manager.hasEnemy("enemy-1")).toBe(false);
  });

  it("applyDamage reduces HP and tick emits death events when HP <= 0", () => {
    const manager = getEnemyManager();
    const enemyData = getEnemy(EnemyId.StreetCats);
    if (!enemyData) throw new Error("Enemy data not found");

    manager.spawnEnemy(
      "enemy-1",
      EnemyId.StreetCats,
      { x: 0, y: 0 },
      enemyData,
    );
    expect(manager.getEnemy("enemy-1")?.hp).toBe(3);

    manager.applyDamage("enemy-1", 1);
    expect(manager.getEnemy("enemy-1")?.hp).toBe(2);

    manager.applyDamage("enemy-1", 5);
    const ctx = {
      getPlayerPosition: () => ({ x: 0, y: 0 }),
      getViewportBounds: () => null,
      getCullDistance: () => 9999,
      reportContactDamage: vi.fn(),
    };
    let deathEvents: ReturnType<typeof manager.tick> = [];
    for (let t = 0; t < 50; t++) {
      deathEvents = manager.tick(0.016, t * 0.016, ctx);
      if (deathEvents.length > 0) break;
    }

    expect(deathEvents).toHaveLength(1);
    const ev = deathEvents[0]!;
    expect(ev.id).toBe("enemy-1");
    expect(ev.typeId).toBe(EnemyId.StreetCats);
    expect(ev.xpDrop).toBe(0.7);
    expect(manager.hasEnemy("enemy-1")).toBe(false);
  });

  it("clearAll removes all enemies", () => {
    const manager = getEnemyManager();
    const enemyData = getEnemy(EnemyId.StreetCats);
    if (!enemyData) throw new Error("Enemy data not found");

    manager.spawnEnemy("e1", EnemyId.StreetCats, { x: 0, y: 0 }, enemyData);
    const hipsterData = getEnemy(EnemyId.Hipster);
    if (!hipsterData) throw new Error("Hipster data not found");
    manager.spawnEnemy("e2", EnemyId.Hipster, { x: 1, y: 1 }, hipsterData);

    expect(manager.getCount()).toBe(2);

    manager.clearAll();
    expect(manager.getCount()).toBe(0);
    expect(manager.getEnemyPositions().size).toBe(0);
  });

  it("emits death event when enemy is culled beyond cullDistance", () => {
    const manager = getEnemyManager();
    const enemyData = getEnemy(EnemyId.StreetCats);
    if (!enemyData) throw new Error("Enemy data not found");

    manager.spawnEnemy(
      "culled-1",
      EnemyId.StreetCats,
      { x: 100, y: 100 },
      enemyData,
    );
    const ctx = {
      getPlayerPosition: () => ({ x: 0, y: 0 }),
      getViewportBounds: () => ({
        width: 100,
        height: 100,
        halfWidth: 50,
        halfHeight: 50,
      }),
      getCullDistance: () => 50,
      reportContactDamage: vi.fn(),
    };

    const deathEvents = manager.tick(0.016, 0, ctx);

    expect(deathEvents).toHaveLength(1);
    expect(deathEvents[0]!.id).toBe("culled-1");
    expect(deathEvents[0]!.wasCulled).toBe(true);
    expect(manager.hasEnemy("culled-1")).toBe(false);
  });

  it("getEnemyPositions returns positions for projectile collision", () => {
    const manager = getEnemyManager();
    const enemyData = getEnemy(EnemyId.StreetCats);
    if (!enemyData) throw new Error("Enemy data not found");

    manager.spawnEnemy("e1", EnemyId.StreetCats, { x: 10, y: 20 }, enemyData);
    const positions = manager.getEnemyPositions();
    expect(positions.get("e1")).toEqual({ x: 10, y: 20 });
  });

  describe("knockback", () => {
    it("applyHit applies knockback velocity when knockback > knockbackResistance", () => {
      const manager = getEnemyManager();
      const enemyData = getEnemy(EnemyId.StreetCats); // knockback_resistance: 0
      if (!enemyData) throw new Error("Enemy data not found");

      manager.spawnEnemy("e1", EnemyId.StreetCats, { x: 0, y: 0 }, enemyData);
      manager.applyHit("e1", 1, 1, { x: 1, y: 0 }); // knockback=1 > 0

      const enemy = manager.getEnemy("e1");
      expect(enemy).toBeDefined();
      expect(enemy!.knockbackVelocity.x).toBeGreaterThan(0);
      expect(enemy!.knockbackVelocity.y).toBe(0);
      expect(enemy!.hp).toBe(2); // 3 - 1 damage
      expect(enemy!.flashTimer).toBeGreaterThan(0);
    });

    it("applyHit does not apply knockback when knockback <= knockbackResistance", () => {
      const manager = getEnemyManager();
      const hipsterData = getEnemy(EnemyId.Hipster); // knockback_resistance: 0.1
      if (!hipsterData) throw new Error("Hipster data not found");

      manager.spawnEnemy("e1", EnemyId.Hipster, { x: 0, y: 0 }, hipsterData);
      manager.applyHit("e1", 1, 0.1, { x: 1, y: 0 }); // knockback=0.1 <= 0.1

      const enemy = manager.getEnemy("e1");
      expect(enemy).toBeDefined();
      expect(enemy!.knockbackVelocity.x).toBe(0);
      expect(enemy!.knockbackVelocity.y).toBe(0);
      expect(enemy!.hp).toBe(hipsterData.stats.hp - 1);
      expect(enemy!.flashTimer).toBeGreaterThan(0); // flash still applies
    });

    it("tick applies knockback velocity to position and dampens it", () => {
      const manager = getEnemyManager();
      const enemyData = getEnemy(EnemyId.StreetCats);
      if (!enemyData) throw new Error("Enemy data not found");

      manager.spawnEnemy("e1", EnemyId.StreetCats, { x: 0, y: 0 }, enemyData);
      manager.applyHit("e1", 0, 1, { x: 1, y: 0 }); // no damage, full knockback

      const ctx = {
        getPlayerPosition: () => ({ x: 0, y: 0 }), // same pos = no chase movement
        getViewportBounds: () => null,
        getCullDistance: () => 9999,
        reportContactDamage: vi.fn(),
      };

      const velocityBeforeTick = manager.getEnemy("e1")!.knockbackVelocity.x;
      expect(manager.getEnemy("e1")!.position).toEqual({ x: 0, y: 0 });
      expect(velocityBeforeTick).toBeGreaterThan(0);

      manager.tick(0.1, 0, ctx);

      const afterTick = manager.getEnemy("e1");
      expect(afterTick!.position.x).toBeGreaterThan(0); // moved in hit direction
      expect(afterTick!.position.y).toBe(0);
      expect(afterTick!.knockbackVelocity.x).toBeLessThan(velocityBeforeTick); // dampened
    });

    it("knockback impulse strength scales with effective knockback", () => {
      const manager = getEnemyManager();
      const touristData = getEnemy(EnemyId.Tourist); // knockback_resistance: 0.2
      if (!touristData) throw new Error("Tourist data not found");

      manager.spawnEnemy("e1", EnemyId.Tourist, { x: 0, y: 0 }, touristData);
      manager.applyHit("e1", 0, 1, { x: 1, y: 0 }); // effectiveKnockback = 0.8

      const enemy = manager.getEnemy("e1");
      expect(enemy!.knockbackVelocity.x).toBeGreaterThan(0);
      expect(enemy!.knockbackVelocity.x).toBeLessThan(8); // less than full impulse (knockback=1, resistance=0)
    });
  });
});

describe("enemyManager read helpers", () => {
  beforeEach(() => {
    resetEnemyManager();
  });

  it("countByType and forEachEnemy cover the whole roster, including dying enemies", () => {
    const manager = getEnemyManager();
    const cat = getEnemy(EnemyId.StreetCats);
    const hipster = getEnemy(EnemyId.Hipster);
    if (!cat || !hipster) throw new Error("Enemy data not found");

    manager.spawnEnemy("c1", EnemyId.StreetCats, { x: 1, y: 0 }, cat);
    manager.spawnEnemy("c2", EnemyId.StreetCats, { x: 2, y: 0 }, cat);
    manager.spawnEnemy("h1", EnemyId.Hipster, { x: 3, y: 0 }, hipster);
    manager.applyDamage("c2", 1e9); // dying: still in the roster until its animation ends

    expect(manager.countByType(EnemyId.StreetCats)).toBe(2);
    expect(manager.countByType(EnemyId.Hipster)).toBe(1);
    expect(manager.countByType(EnemyId.Tourist)).toBe(0);

    const visited: string[] = [];
    manager.forEachEnemy((e) => visited.push(e.id));
    expect(visited).toEqual(manager.getSnapshot().map((e) => e.id));
    expect(visited).toEqual(["c1", "c2", "h1"]);
  });

  it("lets the tick context keep walking enemies out of obstacles", () => {
    const manager = getEnemyManager();
    const enemyData = getEnemy(EnemyId.StreetCats);
    if (!enemyData) throw new Error("Enemy data not found");
    manager.spawnEnemy("enemy-1", EnemyId.StreetCats, { x: 0, y: 0 }, enemyData);

    const resolveObstacles = vi.fn((position: { x: number; y: number }) => {
      position.y = 7;
    });
    manager.tick(0.1, 0, {
      getPlayerPosition: () => ({ x: 10, y: 0 }),
      getViewportBounds: () => null,
      getCullDistance: () => 9999,
      reportContactDamage: vi.fn(),
      resolveObstacles,
    });

    expect(resolveObstacles).toHaveBeenCalledWith(
      expect.anything(),
      { x: 10, y: 0 },
      enemyData.stats.speed * 0.1,
      expect.objectContaining({ turn: 0 }),
    );
    expect(manager.getEnemy("enemy-1")?.position.y).toBe(7);
  });

  it("marks a miniboss's death and never culls it for distance", () => {
    const manager = getEnemyManager();
    const enemyData = getEnemy(EnemyId.StreetCats);
    if (!enemyData) throw new Error("Enemy data not found");
    manager.spawnEnemy("boss", EnemyId.StreetCats, { x: 500, y: 0 }, enemyData, {
      isMiniboss: true,
    });
    manager.spawnEnemy("cat", EnemyId.StreetCats, { x: 500, y: 0 }, enemyData);

    const ctx = {
      getPlayerPosition: () => ({ x: 0, y: 0 }),
      getViewportBounds: () => ({
        halfWidth: 10,
        halfHeight: 10,
        width: 20,
        height: 20,
      }),
      getCullDistance: () => 50,
      reportContactDamage: vi.fn(),
    };

    const culled = manager.tick(0.016, 0, ctx);
    expect(culled.map((event) => event.id)).toEqual(["cat"]);
    expect(manager.hasEnemy("boss")).toBe(true);

    manager.applyDamage("boss", 9999);
    const deaths = manager.tick(1, 1, ctx);
    expect(deaths).toHaveLength(1);
    expect(deaths[0]).toMatchObject({ id: "boss", isMiniboss: true });
    expect(deaths[0]?.wasCulled).toBeUndefined();
  });
});

describe("enemyManager dying enemies (DEM-53)", () => {
  beforeEach(() => {
    resetEnemyManager();
  });

  it("ignores hits on an enemy that is already dying", () => {
    const manager = getEnemyManager();
    const enemyData = getEnemy(EnemyId.StreetCats);
    if (!enemyData) throw new Error("Enemy data not found");
    manager.spawnEnemy("e", EnemyId.StreetCats, { x: 3, y: 0 }, enemyData);

    expect(manager.isAlive("e")).toBe(true);
    expect(manager.applyHit("e", 9999, 0, { x: 1, y: 0 })).toBe(true);
    expect(manager.isAlive("e")).toBe(false);

    const ctx = {
      getPlayerPosition: () => ({ x: 0, y: 0 }),
      getViewportBounds: () => null,
      getCullDistance: () => 9999,
      reportContactDamage: vi.fn(),
    };
    manager.tick(0.2, 0, ctx);
    const dying = manager.getEnemy("e")!;
    const remaining = dying.deathAnimationRemaining;
    const velocityX = dying.knockbackVelocity.x;

    // Later hits neither restart the death animation nor push the body around.
    expect(manager.applyHit("e", 5, 3, { x: 1, y: 0 })).toBe(false);
    expect(manager.applyDamage("e", 5)).toBe(false);
    expect(dying.deathAnimationRemaining).toBe(remaining);
    expect(dying.knockbackVelocity.x).toBe(velocityX);

    expect(manager.applyHit("missing", 5, 0, { x: 1, y: 0 })).toBe(false);
    expect(manager.tick(0.2, 0.2, ctx)).toHaveLength(1);
  });
});

describe("enemyManager flyers", () => {
  beforeEach(() => {
    resetEnemyManager();
  });

  it("flies a flyer in a straight line, over obstacles, and removes it when its time is up", () => {
    const manager = getEnemyManager();
    const enemyData = getEnemy(EnemyId.Crows);
    if (!enemyData) throw new Error("Enemy data not found");
    manager.spawnEnemy("crow", EnemyId.Crows, { x: 0, y: 0 }, enemyData, {
      flight: { velocity: { x: 10, y: 0 }, lifetime: 0.25 },
    });

    const resolveObstacles = vi.fn();
    const ctx = {
      // The player is the other way: a flyer must not turn towards it.
      getPlayerPosition: () => ({ x: -50, y: 30 }),
      getViewportBounds: () => ({
        width: 20,
        height: 12,
        halfWidth: 10,
        halfHeight: 6,
      }),
      getCullDistance: () => 1,
      reportContactDamage: vi.fn(),
      resolveObstacles,
    };

    expect(manager.tick(0.1, 0, ctx)).toEqual([]);
    const crow = manager.getEnemy("crow")!;
    expect(crow.position.x).toBeCloseTo(1);
    expect(crow.position.y).toBeCloseTo(0);
    expect(resolveObstacles).not.toHaveBeenCalled();

    manager.tick(0.1, 0.1, ctx);
    const events = manager.tick(0.1, 0.2, ctx);
    expect(events).toHaveLength(1);
    expect(events[0]?.wasCulled).toBe(true);
    expect(manager.hasEnemy("crow")).toBe(false);
  });
});

describe("contact damage", () => {
  it("lands by the time of the run, however fast the run is played", () => {
    const takeDamage = vi.fn();
    let time = 1;
    const report = createContactDamageReporter(takeDamage, () => time);

    report(1);
    report(1);
    expect(takeDamage).toHaveBeenCalledExactlyOnceWith(1);

    time = 1.6;
    report(1);
    expect(takeDamage).toHaveBeenLastCalledWith(2);

    // A new run starts its clock over.
    time = 0;
    report(3);
    expect(takeDamage).toHaveBeenLastCalledWith(3);
  });
});
