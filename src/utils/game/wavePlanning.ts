/**
 * Pure wave planning helpers - deterministic, testable, no React or store.
 * Uses normalized (camelCase) wave config.
 */

import type { EnemyId } from "@/types";
import type { ActiveEnemy } from "@/types/hooks/game";
import type {
  WaveDataRuntime,
  WaveEnemyConfigRuntime,
} from "@/data/normalizeConfig";
import { countActiveEnemiesOfType } from "./waveUtils";

export type SpawnTracker = Record<string, { lastSpawn: number }>;

export type { WaveEnemyConfigRuntime };

/**
 * Returns the wave active at the given run timer.
 */
export function findCurrentWave(
  stageWaves: WaveDataRuntime[],
  runTimer: number
): WaveDataRuntime | undefined {
  return stageWaves.find(
    (w) => runTimer >= w.timeStart && runTimer < w.timeEnd
  );
}

/**
 * Determines if an enemy of this type should spawn this frame.
 * `spawnRateMultiplier` above 1 shortens the wait between spawns (Curse).
 */
export function shouldSpawnEnemy(
  config: WaveEnemyConfigRuntime,
  activeCount: number,
  lastSpawn: number,
  now: number,
  spawnRateMultiplier = 1
): boolean {
  return (
    activeCount < config.maxActive &&
    now - lastSpawn >= config.spawnInterval / spawnRateMultiplier
  );
}

/**
 * Returns enemy type IDs that should spawn this frame.
 * Caller is responsible for spawning and updating the tracker.
 */
export function getEnemyTypesToSpawn(
  wave: WaveDataRuntime,
  enemies: ActiveEnemy[],
  tracker: SpawnTracker,
  now: number,
  spawnRateMultiplier = 1
): EnemyId[] {
  return getEnemyTypesToSpawnByCount(
    wave,
    (typeId) => countActiveEnemiesOfType(enemies, typeId),
    tracker,
    now,
    spawnRateMultiplier
  );
}

/**
 * Same as getEnemyTypesToSpawn, but asks the caller for the active count per
 * type, so the frame loop does not have to build an enemy list every frame.
 */
export function getEnemyTypesToSpawnByCount(
  wave: WaveDataRuntime,
  getActiveCount: (typeId: EnemyId) => number,
  tracker: SpawnTracker,
  now: number,
  spawnRateMultiplier = 1
): EnemyId[] {
  const toSpawn: EnemyId[] = [];

  for (const config of wave.enemies) {
    const lastSpawn = tracker[config.id]?.lastSpawn ?? 0;
    const activeOfType = getActiveCount(config.id);

    if (
      shouldSpawnEnemy(
        config,
        activeOfType,
        lastSpawn,
        now,
        spawnRateMultiplier
      )
    ) {
      toSpawn.push(config.id);
    }
  }

  return toSpawn;
}

export interface SpawnOrder {
  id: EnemyId;
  /** How many to bring in now. */
  count: number;
  groupSpawn: boolean;
}

/**
 * What to spawn this frame, and how many of each. As in Vampire Survivors, a
 * type that is below its quota is topped up in a burst, not one at a time, so
 * enemies left behind by a running player are replaced at once. `maxBurst`
 * keeps one tick from dropping a whole crowd on the same frame.
 */
export function getSpawnOrders(
  wave: WaveDataRuntime,
  getActiveCount: (typeId: EnemyId) => number,
  tracker: SpawnTracker,
  now: number,
  spawnRateMultiplier = 1,
  maxBurst = Infinity
): SpawnOrder[] {
  const orders: SpawnOrder[] = [];
  for (const config of wave.enemies) {
    const lastSpawn = tracker[config.id]?.lastSpawn ?? 0;
    const active = getActiveCount(config.id);
    if (!shouldSpawnEnemy(config, active, lastSpawn, now, spawnRateMultiplier)) {
      continue;
    }
    const missing = Math.ceil(config.maxActive - active);
    orders.push({
      id: config.id,
      count: Math.max(1, Math.min(missing, maxBurst)),
      groupSpawn: config.groupSpawn ?? false,
    });
  }
  return orders;
}

/**
 * Updates the spawn tracker after spawning an enemy.
 */
export function recordSpawn(
  tracker: SpawnTracker,
  enemyId: EnemyId,
  now: number
): SpawnTracker {
  return {
    ...tracker,
    [enemyId]: { lastSpawn: now },
  };
}
