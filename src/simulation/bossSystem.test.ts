import { describe, expect, it } from "vitest";
import { EnemyId } from "@/types";
import type { BossSpawn } from "@/data/config/bosses";
import { createBossSystem, getDueBosses, type BossBody } from "./bossSystem";
import { createHazardManager } from "./hazardManager";

const charger: BossSpawn = {
  time: 10,
  enemyId: EnemyId.LightRail,
  nameHe: "דחפור",
  hitRadius: 1.5,
  ability: {
    kind: "charge",
    cooldown: 2,
    windup: 0.5,
    duration: 1,
    speedMultiplier: 4,
  },
};
const bomber: BossSpawn = {
  time: 20,
  enemyId: EnemyId.Iran,
  nameHe: "טיל",
  hitRadius: 1.5,
  isFinal: true,
  ability: {
    kind: "barrage",
    cooldown: 3,
    count: 4,
    spread: 5,
    radius: 1.5,
    delay: 1,
    damage: 20,
  },
};

const body = (): BossBody => ({
  position: { x: 0, y: 0 },
  hp: 100,
  maxHp: 100,
  speed: 1,
  flashTimer: 0,
});

describe("getDueBosses", () => {
  it("returns a boss once, when its time is crossed", () => {
    const schedule = [charger, bomber];
    expect(getDueBosses(schedule, 0, 9)).toEqual([]);
    expect(getDueBosses(schedule, 9, 10)).toEqual([charger]);
    expect(getDueBosses(schedule, 10, 19.9)).toEqual([]);
    expect(getDueBosses(schedule, 19.9, 20.1)).toEqual([bomber]);
  });
});

describe("boss system: charge", () => {
  it("walks, stops to wind up, rushes, then walks again", () => {
    const system = createBossSystem();
    const boss = body();
    system.register("b", charger, 1);
    const deps = {
      getBody: () => boss,
      getPlayerPosition: () => ({ x: 5, y: 0 }),
      addHazard: () => {},
    };

    system.tick(1.9, deps);
    expect(boss.speed).toBe(1);

    system.tick(0.2, deps); // cooldown over: wind-up
    expect(boss.speed).toBe(0);
    system.tick(0.2, deps);
    expect(boss.speed).toBe(0);
    expect(boss.flashTimer).toBeGreaterThan(0);

    system.tick(0.4, deps); // wind-up over: rush
    expect(boss.speed).toBe(4);

    system.tick(1.1, deps); // rush over
    expect(boss.speed).toBe(1);
  });
});

describe("boss system: barrage", () => {
  it("marks spots around the player, the first one right on them", () => {
    const system = createBossSystem();
    system.register("b", bomber, 1);
    const hazards: { x: number; y: number; radius: number }[] = [];
    const deps = {
      getBody: () => body(),
      getPlayerPosition: () => ({ x: 10, y: -4 }),
      addHazard: (hazard: { x: number; y: number; radius: number }) =>
        hazards.push(hazard),
      random: () => 0.5,
    };

    system.tick(2.9, deps);
    expect(hazards).toHaveLength(0);
    system.tick(0.2, deps);
    expect(hazards).toHaveLength(4);
    expect(hazards[0]).toMatchObject({ x: 10, y: -4, radius: 1.5 });
    for (const hazard of hazards) {
      expect(Math.hypot(hazard.x - 10, hazard.y + 4)).toBeLessThanOrEqual(5);
    }
  });
});

describe("boss system: bookkeeping", () => {
  it("reports the living boss and forgets it when it dies", () => {
    const system = createBossSystem();
    const boss = body();
    boss.hp = 25;
    system.register("b", bomber, 1);
    const deps = { getBody: () => boss };

    expect(system.getActive(deps)).toMatchObject({ id: "b", hpRatio: 0.25 });
    boss.hp = 0;
    expect(system.getActive(deps)).toBeNull();

    expect(system.handleDeath("b")?.isFinal).toBe(true);
    expect(system.handleDeath("b")).toBeNull();
  });
});

describe("hazard manager", () => {
  it("hurts the player only if they are still in the spot when it explodes", () => {
    const manager = createHazardManager();
    manager.add({ x: 0, y: 0, radius: 1, delay: 1, damage: 20 });
    const hits: number[] = [];
    const hurt = (damage: number) => hits.push(damage);

    manager.tick(0.9, { x: 0, y: 0 }, hurt);
    expect(hits).toEqual([]);
    // The player walked out in time.
    manager.tick(0.2, { x: 3, y: 0 }, hurt);
    expect(hits).toEqual([]);
    expect(manager.getHazards()[0]?.exploded).toBe(true);

    manager.tick(0.5, { x: 0, y: 0 }, hurt);
    expect(manager.getHazards()).toHaveLength(0);
    expect(hits).toEqual([]);

    manager.add({ x: 0, y: 0, radius: 1, delay: 1, damage: 20 });
    manager.tick(1, { x: 0.5, y: 0 }, hurt);
    expect(hits).toEqual([20]);
    // One explosion, one hit.
    manager.tick(0.1, { x: 0.5, y: 0 }, hurt);
    expect(hits).toEqual([20]);
  });
});
