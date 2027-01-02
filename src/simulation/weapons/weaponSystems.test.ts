import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  WeaponId,
  type CentralizedProjectile,
  type PlayerStats,
} from "@/types";
import { INITIAL_PLAYER_STATS } from "@/data/config/characters";
import { WEAPON_PATTERNS } from "@/data/config/weaponPatterns";
import { WEAPONS } from "@/data/config/weaponsConfig";
import { resolveWeaponStats } from "@/utils/weapons/weaponUtils";
import { getAuraRadius } from "@/utils/weapons/aura";
import type { GameplayContext } from "../gameplayContext";
import { ORBIT_HIT_COOLDOWN, ORBIT_RADIUS_MULTIPLIER } from "./orbitSystem";
import { STAGGER_SECONDS } from "./projectileSystem";
import { createWeaponManager } from "./weaponManager";

interface FakeEnemy {
  id: string;
  hp: number;
  position: { x: number; y: number };
}

const world = vi.hoisted(() => ({
  enemies: [] as FakeEnemy[],
  stageId: "tel_aviv",
}));

vi.mock("../enemyManager", () => ({
  getEnemyManager: () => ({
    forEachEnemy: (visit: (enemy: FakeEnemy & { hitRadius: number }) => void) =>
      world.enemies.forEach((enemy) => visit({ ...enemy, hitRadius: 0.5 })),
  }),
}));

interface Hit {
  enemyId: string;
  damage: number;
  hitDir: { x: number; y: number };
}

const createWorld = (
  levels: Partial<Record<WeaponId, number>> = {},
  playerStats: PlayerStats = INITIAL_PLAYER_STATS,
) => {
  const projectiles: CentralizedProjectile[] = [];
  const hits: Hit[] = [];
  const brokenMeters: string[] = [];
  const meters = new Map<string, { x: number; y: number }>();
  const player = { position: { x: 0, y: 0 }, direction: { x: 1, y: 0 } };

  const ctx = {
    getPlayerPosition: () => player.position,
    getPlayerDirection: () => player.direction,
    getEffectivePlayerStats: () => playerStats,
    getStageId: () => world.stageId,
    getWeaponStats: (weaponId: string) =>
      resolveWeaponStats(
        WEAPONS[weaponId as WeaponId],
        levels[weaponId as WeaponId] ?? 1,
      ),
    getEnemyPositions: () =>
      new Map(world.enemies.map((enemy) => [enemy.id, enemy.position])),
    addProjectiles: (added: CentralizedProjectile[]) =>
      projectiles.push(...added),
    getProjectileTickContext: () => ({
      applyEnemyHit: (hit: Hit) => hits.push(hit),
      onMeterHit: (meterId: string) => brokenMeters.push(meterId),
      getMeterPositions: () => meters,
    }),
  } as unknown as GameplayContext;

  const manager = createWeaponManager();
  /** Advance the simulation in 60 fps steps. */
  const run = (seconds: number, weapons: WeaponId[]) => {
    const steps = Math.round(seconds * 60);
    for (let step = 0; step < steps; step++) {
      manager.tick(1 / 60, 0, weapons, ctx);
    }
  };

  return { manager, run, ctx, projectiles, hits, brokenMeters, meters, player };
};

beforeEach(() => {
  world.enemies = [];
});

describe("weapon patterns", () => {
  it("gives every weapon a pattern", () => {
    for (const weaponId of Object.values(WeaponId)) {
      expect(WEAPON_PATTERNS[weaponId], weaponId).toBeDefined();
    }
  });
});

describe("projectile weapons", () => {
  it("fires in the direction the player faces", () => {
    const { run, projectiles, player } = createWorld();
    player.direction = { x: -1, y: 0 };
    run(WEAPONS[WeaponId.StarOfDavid].stats.cooldown + 0.1, [
      WeaponId.StarOfDavid,
    ]);
    expect(projectiles.length).toBeGreaterThan(0);
    expect(projectiles[0]!.velocity.x).toBeLessThan(0);
    expect(projectiles[0]!.weaponId).toBe(WeaponId.StarOfDavid);
  });

  it("aims at the nearest enemy", () => {
    const { run, projectiles } = createWorld();
    world.enemies = [
      { id: "far", hp: 10, position: { x: 50, y: 0 } },
      { id: "near", hp: 10, position: { x: 0, y: 3 } },
    ];
    run(WEAPONS[WeaponId.Sabra].stats.cooldown + 0.1, [WeaponId.Sabra]);
    const shot = projectiles[0]!;
    expect(shot.velocity.y).toBeGreaterThan(0);
    expect(Math.abs(shot.velocity.x)).toBeLessThan(0.001);
  });

  it("staggers the shots of one volley", () => {
    const level = 5;
    const { amount, cooldown = 0 } = resolveWeaponStats(
      WEAPONS[WeaponId.Sabra],
      level,
    );
    expect(amount).toBeGreaterThan(1);
    const { run, projectiles } = createWorld({ [WeaponId.Sabra]: level });

    run(cooldown + 0.05, [WeaponId.Sabra]);
    expect(projectiles).toHaveLength(1);
    run(STAGGER_SECONDS * (amount - 1), [WeaponId.Sabra]);
    expect(projectiles).toHaveLength(amount);
  });

  it("fires a full ring at once for radial weapons", () => {
    const { run, projectiles } = createWorld();
    const stats = WEAPONS[WeaponId.BurekasOfDeath].stats;
    run(stats.cooldown + 0.05, [WeaponId.BurekasOfDeath]);
    expect(projectiles).toHaveLength(stats.amount);
    const angles = new Set(
      projectiles.map((p) => Math.atan2(p.velocity.y, p.velocity.x).toFixed(3)),
    );
    expect(angles.size).toBe(stats.amount);
  });

  it("marks bounce and arc projectiles for the projectile manager", () => {
    const bounce = createWorld();
    bounce.run(WEAPONS[WeaponId.KeterChairs].stats.cooldown + 0.05, [
      WeaponId.KeterChairs,
    ]);
    expect(bounce.projectiles[0]!.behaviorType).toBe("bounce");

    const arc = createWorld();
    arc.run(WEAPONS[WeaponId.Pitas].stats.cooldown + 0.05, [WeaponId.Pitas]);
    expect(arc.projectiles[0]!.behaviorType).toBe("arc");
    expect(arc.projectiles[0]!.acceleration?.y).toBeLessThan(0);
    expect(arc.projectiles[0]!.velocity.y).toBeGreaterThan(0);
  });

  it("gives every projectile a unique id", () => {
    const { run, projectiles } = createWorld();
    run(10, [WeaponId.BurekasOfDeath]);
    expect(new Set(projectiles.map((p) => p.id)).size).toBe(projectiles.length);
  });
});

describe("melee slash", () => {
  it("hits enemies in front of the player and not behind", () => {
    const { run, hits, manager } = createWorld();
    world.enemies = [
      { id: "front", hp: 10, position: { x: 1.5, y: 0 } },
      { id: "behind", hp: 10, position: { x: -1.5, y: 0 } },
      { id: "dead", hp: 0, position: { x: 1, y: 0 } },
    ];
    run(0.05, [WeaponId.Crowbar]);
    expect(hits.map((hit) => hit.enemyId)).toEqual(["front"]);
    expect(hits[0]!.hitDir).toEqual({ x: 1, y: 0 });
    expect(
      manager.getSystem(WeaponId.Crowbar, "melee_slash")?.slashes,
    ).toHaveLength(1);
  });

  it("drops the swing visual after it has played", () => {
    const { run, manager } = createWorld();
    run(0.5, [WeaponId.Crowbar]);
    expect(
      manager.getSystem(WeaponId.Crowbar, "melee_slash")?.slashes,
    ).toHaveLength(0);
  });
});

describe("aura", () => {
  it("hits enemies inside on a per-enemy timer and pushes them outwards", () => {
    const { run, hits, manager } = createWorld();
    const cooldown = WEAPONS[WeaponId.Amba].stats.cooldown;
    world.enemies = [
      { id: "inside", hp: 10, position: { x: 0, y: 1 } },
      { id: "outside", hp: 10, position: { x: 20, y: 0 } },
    ];

    run(0.1, [WeaponId.Amba]);
    expect(hits.map((hit) => hit.enemyId)).toEqual(["inside"]);
    expect(hits[0]!.hitDir.y).toBeCloseTo(1);

    run(cooldown, [WeaponId.Amba]);
    expect(hits).toHaveLength(2);
    expect(manager.getSystem(WeaponId.Amba, "aura")?.radius).toBeCloseTo(
      getAuraRadius(WEAPONS[WeaponId.Amba].stats.area),
    );
  });

  it("breaks parking meters it touches", () => {
    const { run, brokenMeters, meters } = createWorld();
    meters.set("meter-1", { x: 1, y: 0 });
    run(0.1, [WeaponId.Amba]);
    expect(brokenMeters).toContain("meter-1");
  });
});

describe("orbital", () => {
  it("places the orbiters on a circle around the player", () => {
    const { run, manager, player } = createWorld();
    player.position = { x: 5, y: -2 };
    const stats = WEAPONS[WeaponId.Kaparot].stats;
    run(0.1, [WeaponId.Kaparot]);

    const orbiters = manager.getSystem(WeaponId.Kaparot, "orbital")!.orbiters;
    expect(orbiters).toHaveLength(stats.amount);
    for (const orbiter of orbiters) {
      expect(Math.hypot(orbiter.x - 5, orbiter.y + 2)).toBeCloseTo(
        stats.area * ORBIT_RADIUS_MULTIPLIER,
      );
    }
  });

  it("hits an enemy on its path, with a short per-enemy cooldown", () => {
    const { run, hits, manager } = createWorld();
    run(1 / 60, [WeaponId.Kaparot]);
    const first = manager.getSystem(WeaponId.Kaparot, "orbital")!.orbiters[0]!;
    world.enemies = [{ id: "e", hp: 10, position: { x: first.x, y: first.y } }];

    run(1 / 60, [WeaponId.Kaparot]);
    expect(hits).toHaveLength(1);
    run(ORBIT_HIT_COOLDOWN / 2, [WeaponId.Kaparot]);
    expect(hits).toHaveLength(1);
  });

  it("removes the ring after its duration and brings it back after the delay", () => {
    const { run, manager } = createWorld();
    const stats = WEAPONS[WeaponId.Kaparot].stats;
    const orbiterCount = () =>
      manager.getSystem(WeaponId.Kaparot, "orbital")!.orbiters.length;

    // The delay is counted from the start of the ring.
    const delay = stats.cooldownPause ?? stats.cooldown ?? 0;
    expect(delay).toBeGreaterThan(stats.duration + 0.2);

    run(stats.duration + 0.1, [WeaponId.Kaparot]);
    expect(orbiterCount()).toBe(0);
    run(delay - stats.duration, [WeaponId.Kaparot]);
    expect(orbiterCount()).toBe(stats.amount);
  });
});

describe("weapon manager", () => {
  it("drops the system of a weapon the player no longer holds", () => {
    const { run, manager } = createWorld();
    run(0.1, [WeaponId.Amba]);
    expect(manager.getSystem(WeaponId.Amba, "aura")).toBeDefined();
    run(0.1, [WeaponId.Crowbar]);
    expect(manager.getSystem(WeaponId.Amba, "aura")).toBeUndefined();
  });

  it("only returns a system of the requested kind", () => {
    const { run, manager } = createWorld();
    run(0.1, [WeaponId.Amba]);
    expect(manager.getSystem(WeaponId.Amba, "orbital")).toBeUndefined();
  });

  it("starts from scratch after a reset", () => {
    const { run, manager, projectiles } = createWorld();
    const cooldown = WEAPONS[WeaponId.BurekasOfDeath].stats.cooldown;
    run(cooldown - 0.1, [WeaponId.BurekasOfDeath]);
    manager.reset();
    run(cooldown - 0.1, [WeaponId.BurekasOfDeath]);
    expect(projectiles).toHaveLength(0);
  });

  it("applies the player's might and cooldown to what a weapon does", () => {
    const strong = createWorld(
      {},
      { ...INITIAL_PLAYER_STATS, might: 2, cooldown: 0.5 },
    );
    const cooldown = WEAPONS[WeaponId.BurekasOfDeath].stats.cooldown;
    strong.run(cooldown * 0.5 + 0.05, [WeaponId.BurekasOfDeath]);
    expect(strong.projectiles.length).toBeGreaterThan(0);
    expect(strong.projectiles[0]!.damage).toBe(
      WEAPONS[WeaponId.BurekasOfDeath].stats.damage * 2,
    );
  });
});

describe("women's song", () => {
  const SONG = [WeaponId.WomensSong];
  const at = (id: string, x: number, y: number): FakeEnemy => ({
    id,
    hp: 100,
    position: { x, y },
  });

  it("hits what is above and below, not what is beside the player", () => {
    world.enemies = [at("above", 0, 5), at("below", 0, -5), at("beside", 3, 0)];
    const { run, hits } = createWorld();
    run(0.1, SONG);
    expect(hits.map((hit) => hit.enemyId)).toEqual(["above", "below"]);
    expect(hits[0]?.damage).toBe(WEAPONS[WeaponId.WomensSong].stats.damage);
  });

  it("hits each enemy once a song, and sings again after the cooldown", () => {
    world.enemies = [at("above", 0, 3)];
    const { run, hits } = createWorld();
    run(1.9, SONG);
    expect(hits).toHaveLength(1);
    run(0.2, SONG);
    expect(hits).toHaveLength(2);
  });

  it("gets wider and longer with levels", () => {
    world.enemies = [at("beside", 2.2, 0)];
    const first = createWorld();
    first.run(0.1, SONG);
    expect(first.hits).toHaveLength(0);
    const last = createWorld({ [WeaponId.WomensSong]: 8 });
    last.run(1.9, SONG);
    // Two seconds of singing reach the same enemy twice.
    expect(last.hits.map((hit) => hit.damage)).toEqual([40, 40]);
  });

  it("hurts more in Jerusalem, and only this weapon does", () => {
    world.enemies = [at("above", 0, 1)];
    world.stageId = "jerusalem";
    const { run, hits } = createWorld();
    run(0.1, SONG);
    expect(hits[0]?.damage).toBe(15);
    hits.length = 0;
    run(0.1, [WeaponId.Amba]);
    expect(hits[0]?.damage).toBe(WEAPONS[WeaponId.Amba].stats.damage);
    world.stageId = "tel_aviv";
  });
});
