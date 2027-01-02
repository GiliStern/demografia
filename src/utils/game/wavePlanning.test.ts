import { describe, it, expect } from "vitest";
import {
  findCurrentWave,
  shouldSpawnEnemy,
  getEnemyTypesToSpawn,
  getEnemyTypesToSpawnByCount,
  getSpawnOrders,
} from "./wavePlanning";
import { EnemyId } from "@/types";
import type { WaveDataRuntime } from "@/data/normalizeConfig";
import type { ActiveEnemy } from "@/types/hooks/game";

const stageWaves: WaveDataRuntime[] = [
  {
    timeStart: 0,
    timeEnd: 30,
    enemies: [
      { id: EnemyId.StreetCats, spawnInterval: 1.0, minAlive: 5 },
    ],
  },
  {
    timeStart: 30,
    timeEnd: 60,
    enemies: [
      { id: EnemyId.StreetCats, spawnInterval: 1.0, minAlive: 3 },
      { id: EnemyId.Hipster, spawnInterval: 2.0, minAlive: 2 },
    ],
  },
];

describe("findCurrentWave", () => {
  it("returns wave when timer is within range", () => {
    expect(findCurrentWave(stageWaves, 0)).toEqual(stageWaves[0]);
    expect(findCurrentWave(stageWaves, 15)).toEqual(stageWaves[0]);
    expect(findCurrentWave(stageWaves, 30)).toEqual(stageWaves[1]);
    expect(findCurrentWave(stageWaves, 45)).toEqual(stageWaves[1]);
  });

  it("returns undefined when timer is outside all waves", () => {
    expect(findCurrentWave(stageWaves, -1)).toBeUndefined();
    expect(findCurrentWave(stageWaves, 60)).toBeUndefined();
    expect(findCurrentWave(stageWaves, 100)).toBeUndefined();
  });
});

describe("shouldSpawnEnemy", () => {
  it("returns true when under max and interval elapsed", () => {
    expect(
      shouldSpawnEnemy(
        { id: EnemyId.StreetCats, spawnInterval: 1.0, minAlive: 5 },
        2,
        0,
        1.5
      )
    ).toBe(true);
  });

  it("returns false when at max active", () => {
    expect(
      shouldSpawnEnemy(
        { id: EnemyId.StreetCats, spawnInterval: 1.0, minAlive: 5 },
        5,
        0,
        10
      )
    ).toBe(false);
  });

  it("returns false when interval not elapsed", () => {
    expect(
      shouldSpawnEnemy(
        { id: EnemyId.StreetCats, spawnInterval: 1.0, minAlive: 5 },
        0,
        5,
        5.5
      )
    ).toBe(false);
  });
});

describe("getEnemyTypesToSpawn", () => {
  it("returns enemy types that should spawn this frame", () => {
    const enemies: ActiveEnemy[] = [
      { id: "e1", typeId: EnemyId.StreetCats, position: [0, 0, 0] },
    ];
    const tracker = { [EnemyId.StreetCats]: { lastSpawn: 0 } };
    const wave = stageWaves[1]!;
    const now = 2.5;

    const toSpawn = getEnemyTypesToSpawn(wave, enemies, tracker, now);
    expect(toSpawn).toContain(EnemyId.Hipster);
    expect(toSpawn).toContain(EnemyId.StreetCats);
  });

  it("excludes type when at max active", () => {
    const enemies: ActiveEnemy[] = [
      { id: "e1", typeId: EnemyId.StreetCats, position: [0, 0, 0] },
      { id: "e2", typeId: EnemyId.StreetCats, position: [0, 0, 0] },
      { id: "e3", typeId: EnemyId.StreetCats, position: [0, 0, 0] },
    ];
    const tracker = { [EnemyId.StreetCats]: { lastSpawn: 0 } };
    const wave = stageWaves[1]!;
    const now = 5.0;

    const toSpawn = getEnemyTypesToSpawn(wave, enemies, tracker, now);
    expect(toSpawn).not.toContain(EnemyId.StreetCats);
  });
});

describe("getEnemyTypesToSpawnByCount", () => {
  it("matches getEnemyTypesToSpawn for the same active counts", () => {
    const wave = stageWaves[1]!;
    const enemies: ActiveEnemy[] = [
      { id: "a", typeId: EnemyId.StreetCats, position: [0, 0, 0] },
      { id: "b", typeId: EnemyId.StreetCats, position: [0, 0, 0] },
      { id: "c", typeId: EnemyId.StreetCats, position: [0, 0, 0] },
      { id: "d", typeId: EnemyId.Hipster, position: [0, 0, 0] },
    ];
    const tracker = {};
    const counts: Record<string, number> = {
      [EnemyId.StreetCats]: 3,
      [EnemyId.Hipster]: 1,
    };

    for (const multiplier of [1, 2]) {
      expect(
        getEnemyTypesToSpawnByCount(
          wave,
          (typeId) => counts[typeId] ?? 0,
          tracker,
          45,
          multiplier,
        ),
      ).toEqual(getEnemyTypesToSpawn(wave, enemies, tracker, 45, multiplier));
    }
    // Cats are at min_alive (3); only the hipster may spawn.
    expect(
      getEnemyTypesToSpawnByCount(wave, (t) => counts[t] ?? 0, tracker, 45),
    ).toEqual([EnemyId.Hipster]);
  });
});

describe("getSpawnOrders", () => {
  const wave = {
    timeStart: 0,
    timeEnd: 60,
    enemies: [
      { id: EnemyId.StreetCats, spawnInterval: 1, minAlive: 15 },
      { id: EnemyId.Hipster, spawnInterval: 1, minAlive: 6, groupSpawn: true },
    ],
  };

  it("tops a type up to its quota in one burst", () => {
    const orders = getSpawnOrders(wave, () => 5, {}, 10);
    expect(orders[0]).toEqual({
      id: EnemyId.StreetCats,
      count: 10,
      groupSpawn: false,
    });
    expect(orders[1]?.groupSpawn).toBe(true);
  });

  it("limits one burst", () => {
    const orders = getSpawnOrders(wave, () => 0, {}, 10, 1, 8);
    expect(orders[0]?.count).toBe(8);
  });

  it("still sends one more of a kind that is at its floor", () => {
    const orders = getSpawnOrders(wave, () => 40, {}, 10);
    expect(orders.map((order) => order.count)).toEqual([1, 1]);
  });

  it("orders nothing before the interval has passed", () => {
    const tracker = {
      [EnemyId.StreetCats]: { lastSpawn: 9.5 },
      [EnemyId.Hipster]: { lastSpawn: 9.5 },
    };
    expect(getSpawnOrders(wave, () => 0, tracker, 10)).toHaveLength(0);
  });
});
