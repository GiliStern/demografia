/**
 * Normalized wave config - camelCase runtime types.
 * Use this in gameplay code instead of raw WAVES.
 */

import { WAVE_PRESSURE, WaveId, WAVES } from "./waves";
import { normalizeWaveData, type WaveDataRuntime } from "../normalizeConfig";
import { createNormalizedArrayAccessor } from "../createNormalizedAccessor";

const getRawWaves = (stage: WaveId) => WAVES[stage] ?? [];

export const getNormalizedWaves = createNormalizedArrayAccessor<
  WaveId,
  (typeof WAVES)[WaveId][number],
  WaveDataRuntime
>(getRawWaves, (raw) => {
  const wave = normalizeWaveData(raw);
  return {
    ...wave,
    enemies: wave.enemies.map((enemy) => ({
      ...enemy,
      spawnInterval: enemy.spawnInterval / WAVE_PRESSURE.spawnRate,
      maxActive: Math.round(enemy.maxActive * WAVE_PRESSURE.maxActive),
    })),
  };
});

/**
 * Returns the end time (seconds) of the last wave for a stage.
 * Used to detect when all waves are complete (win condition).
 */
export function getStageLastWaveEndTime(stage: WaveId): number {
  const waves = getNormalizedWaves(stage);
  const last = waves[waves.length - 1];
  return last?.timeEnd ?? 0;
}
