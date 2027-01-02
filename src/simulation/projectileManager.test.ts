import { describe, expect, it } from "vitest";
import { WeaponId, type CentralizedProjectile } from "@/types";
import { createProjectileManager } from "./projectileManager";

const createProjectile = (
  overrides: Partial<CentralizedProjectile> = {},
): CentralizedProjectile => ({
  id: "proj-1",
  position: { x: 0, y: 0, z: 0 },
  velocity: { x: 10, y: 0 },
  damage: 5,
  textureUrl: "test.png",
  spriteIndex: 0,
  spriteFrameSize: 32,
  scale: 1,
  spawnTime: 0,
  duration: 10,
  weaponId: WeaponId.Pitas,
  behaviorType: "normal",
  ...overrides,
});

describe("projectileManager", () => {
  describe("pierce", () => {
    it("removes projectile with pierce=0 immediately when it hits an enemy (getSnapshot excludes it same tick)", () => {
      const manager = createProjectileManager();
      const damageCalls: { id: string; damage: number }[] = [];

      manager.addProjectile(
        createProjectile({
          id: "pierce-zero",
          pierce: 0,
          position: { x: 0, y: 0, z: 0 },
          velocity: { x: 10, y: 0 },
        }),
      );

      const ctx = {
        getEnemyPositions: () => new Map([["enemy-1", { x: 0.5, y: 0 }]]),
        getMeterPositions: () => new Map(),
        getViewportBounds: () => null,
        getPlayerPosition: () => ({ x: 0, y: 0 }),
        applyEnemyHit: ({
          enemyId,
          damage,
        }: {
          enemyId: string;
          damage: number;
          knockback: number;
          hitDir: { x: number; y: number };
        }) => {
          damageCalls.push({ id: enemyId, damage });
        },
        onMeterHit: () => {},
      };

      manager.tick(0.1, 0.1, ctx);

      expect(manager.getCount()).toBe(0);
      expect(manager.getProjectile("pierce-zero")).toBeUndefined();
      expect(damageCalls).toEqual([{ id: "enemy-1", damage: 5 }]);
    });

    it("keeps projectile with pierce=1 after first hit and removes after second hit", () => {
      const manager = createProjectileManager();
      const damageCalls: { id: string; damage: number }[] = [];

      manager.addProjectile(
        createProjectile({
          id: "pierce-one",
          pierce: 1,
          position: { x: 0, y: 0, z: 0 },
          velocity: { x: 10, y: 0 },
        }),
      );

      const enemyMap = new Map<string, { x: number; y: number }>([
        ["enemy-1", { x: 0.5, y: 0 }],
      ]);
      const ctx = {
        getEnemyPositions: () => enemyMap,
        getMeterPositions: () => new Map(),
        getViewportBounds: () => null,
        getPlayerPosition: () => ({ x: 0, y: 0 }),
        applyEnemyHit: ({
          enemyId,
          damage,
        }: {
          enemyId: string;
          damage: number;
          knockback: number;
          hitDir: { x: number; y: number };
        }) => {
          damageCalls.push({ id: enemyId, damage });
        },
        onMeterHit: () => {},
      };

      manager.tick(0.1, 0.1, ctx);

      expect(manager.getCount()).toBe(1);
      expect(manager.getProjectile("pierce-one")).toBeDefined();
      expect(manager.getProjectile("pierce-one")?.pierce).toBe(0);
      expect(damageCalls).toHaveLength(1);
      expect(damageCalls[0]).toEqual({ id: "enemy-1", damage: 5 });

      enemyMap.delete("enemy-1");
      enemyMap.set("enemy-2", { x: 1.5, y: 0 });
      manager.tick(0.1, 0.2, ctx);

      expect(manager.getCount()).toBe(0);
      expect(manager.getProjectile("pierce-one")).toBeUndefined();
      expect(damageCalls).toHaveLength(2);
      expect(damageCalls[1]).toEqual({ id: "enemy-2", damage: 5 });
    });

    it("uses segment-vs-circle collision so fast projectiles do not tunnel through enemies", () => {
      const manager = createProjectileManager();
      const damageCalls: { id: string; damage: number }[] = [];

      manager.addProjectile(
        createProjectile({
          id: "fast",
          pierce: 0,
          position: { x: 0, y: 0, z: 0 },
          velocity: { x: 20, y: 0 },
        }),
      );

      const ctx = {
        getEnemyPositions: () => new Map([["e1", { x: 0.5, y: 0 }]]),
        getMeterPositions: () => new Map(),
        getViewportBounds: () => null,
        getPlayerPosition: () => ({ x: 0, y: 0 }),
        applyEnemyHit: ({
          enemyId,
          damage,
        }: {
          enemyId: string;
          damage: number;
          knockback: number;
          hitDir: { x: number; y: number };
        }) => damageCalls.push({ id: enemyId, damage }),
        onMeterHit: () => {},
      };

      manager.tick(0.1, 0.1, ctx);

      expect(manager.getCount()).toBe(0);
      expect(damageCalls).toHaveLength(1);
    });
  });

  describe("knockback", () => {
    it("calls applyEnemyHit with knockback and hit direction from projectile velocity", () => {
      const manager = createProjectileManager();
      const hits: {
        enemyId: string;
        damage: number;
        knockback: number;
        hitDir: { x: number; y: number };
      }[] = [];

      manager.addProjectile(
        createProjectile({
          id: "knockback-proj",
          pierce: 0,
          position: { x: 0, y: 0, z: 0 },
          velocity: { x: 10, y: 0 },
          knockback: 1,
        }),
      );

      const ctx = {
        getEnemyPositions: () => new Map([["enemy-1", { x: 0.5, y: 0 }]]),
        getMeterPositions: () => new Map(),
        getViewportBounds: () => null,
        getPlayerPosition: () => ({ x: 0, y: 0 }),
        applyEnemyHit: (params: {
          enemyId: string;
          damage: number;
          knockback: number;
          hitDir: { x: number; y: number };
        }) => hits.push(params),
        onMeterHit: () => {},
      };

      manager.tick(0.1, 0.1, ctx);

      expect(hits).toHaveLength(1);
      expect(hits[0]!.enemyId).toBe("enemy-1");
      expect(hits[0]!.damage).toBe(5);
      expect(hits[0]!.knockback).toBe(1);
      expect(hits[0]!.hitDir.x).toBeCloseTo(1);
      expect(hits[0]!.hitDir.y).toBeCloseTo(0);
    });

    it("uses projectile-to-enemy vector when velocity is near zero", () => {
      const manager = createProjectileManager();
      const hits: { hitDir: { x: number; y: number } }[] = [];

      manager.addProjectile(
        createProjectile({
          id: "zero-vel",
          pierce: 0,
          position: { x: 0, y: 0, z: 0 },
          velocity: { x: 0, y: 0 },
          knockback: 1,
        }),
      );

      // Enemy at (1, 0) - projectile at (0,0) with zero velocity stays in place;
      // segment (0,0)-(0,0) is a point; circle at (1,0) r=0.5 doesn't contain (0,0).
      // Put enemy at (0.3, 0) so the stationary projectile (0,0) is inside collision radius.
      const ctx = {
        getEnemyPositions: () => new Map([["e1", { x: 0.3, y: 0 }]]),
        getMeterPositions: () => new Map(),
        getViewportBounds: () => null,
        getPlayerPosition: () => ({ x: 0, y: 0 }),
        applyEnemyHit: (params: { hitDir: { x: number; y: number } }) =>
          hits.push({ hitDir: params.hitDir }),
        onMeterHit: () => {},
      };

      manager.tick(0.1, 0.1, ctx);

      expect(hits).toHaveLength(1);
      // hitDir from projectile (0,0) to enemy (0.3, 0) = (0.3, 0) normalized = (1, 0)
      expect(hits[0]!.hitDir.x).toBeCloseTo(1);
      expect(hits[0]!.hitDir.y).toBeCloseTo(0);
    });
  });

  describe("per-tick bookkeeping", () => {
    it("checks every enemy for every projectile and leaves the caller's projectile untouched", () => {
      const manager = createProjectileManager();
      const source = createProjectile({ id: "a", pierce: 5 });
      manager.addProjectiles([
        source,
        createProjectile({ id: "b", position: { x: 0, y: 5, z: 0 }, pierce: 5 }),
      ]);

      const hits: string[] = [];
      let positionLookups = 0;
      const ctx = {
        getEnemyPositions: () => {
          positionLookups++;
          return new Map([
            ["far", { x: 100, y: 100 }],
            ["on-a", { x: 0.5, y: 0 }],
            ["on-b", { x: 0.5, y: 5 }],
          ]);
        },
        getMeterPositions: () => new Map<string, { x: number; y: number }>(),
        getViewportBounds: () => null,
        getPlayerPosition: () => ({ x: 0, y: 0 }),
        applyEnemyHit: ({ enemyId }: { enemyId: string }) => hits.push(enemyId),
        onMeterHit: () => {},
      };

      manager.tick(0.1, 0, ctx);

      expect(positionLookups).toBe(1);
      expect(hits).toEqual(["on-a", "on-b"]);
      expect(manager.getProjectile("a")!.position.x).toBeCloseTo(1);
      expect(manager.getProjectile("a")!.pierce).toBe(4);
      expect(manager.getProjectile("b")!.position).toEqual({ x: 1, y: 5, z: 0 });
      // The manager works on its own copy.
      expect(source.position).toEqual({ x: 0, y: 0, z: 0 });
      expect(source.pierce).toBe(5);
    });

    it("passes through an enemy another projectile killed earlier in the same tick (DEM-53)", () => {
      const manager = createProjectileManager();
      const shot = (id: string) => ({
        id,
        weaponId: WeaponId.Pitas,
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 10, y: 0 },
        damage: 5,
        textureUrl: "test.png",
        spriteIndex: 0,
        spriteFrameSize: 32,
        scale: 1,
        spawnTime: 0,
        duration: 5,
        pierce: 0,
      });
      manager.addProjectiles([shot("first"), shot("second")]);

      const alive = new Set(["weak", "behind"]);
      const hits: string[] = [];
      manager.tick(0.1, 0, {
        getEnemyPositions: () =>
          new Map([
            ["weak", { x: 0.4, y: 0 }],
            ["behind", { x: 0.8, y: 0 }],
          ]),
        getMeterPositions: () => new Map<string, { x: number; y: number }>(),
        getViewportBounds: () => null,
        getPlayerPosition: () => ({ x: 0, y: 0 }),
        applyEnemyHit: ({ enemyId }) => {
          hits.push(enemyId);
          alive.delete(enemyId);
        },
        isEnemyAlive: (enemyId) => alive.has(enemyId),
        onMeterHit: () => {},
      });

      expect(hits).toEqual(["weak", "behind"]);
    });
  });
});
