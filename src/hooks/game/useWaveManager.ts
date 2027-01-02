import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useViewportStore } from "@/store/gameStore";
import { usePlayerStore } from "@/store/playerStore";
import { useSessionStore } from "@/store/sessionStore";
import { getEnemyManager } from "@/simulation/enemyManager";
import { getEnemy } from "@/data/config/enemiesNormalized";
import { WaveId } from "@/data/config/waves";
import { getNormalizedWaves } from "@/data/config/wavesNormalized";
import { MINIBOSSES } from "@/data/config/minibosses";
import { buildMinibossData, getDueMinibosses } from "@/utils/entities/miniboss";
import type { SpawnTracker } from "@/types/hooks/game";
import { getSpawnPositionOutsideViewport } from "@/utils/rendering/viewportBounds";
import { VIEWPORT_CONFIG } from "@/data/config/viewportConfig";
import {
  findCurrentWave,
  getEnemyTypesToSpawnByCount,
} from "@/utils/game/wavePlanning";

const DEFAULT_STAGE = WaveId.TelAviv;

function generateId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);
}

/**
 * Wave spawn hook - drives EnemyManager directly.
 * No React state for enemies; spawn logic runs in useFrame.
 */
export function useWaveManager(): void {
  const spawnTrackerRef = useRef<SpawnTracker>({});
  const lastRunTimerRef = useRef(0);
  const prevRunningRef = useRef(false);

  // Per-frame values (timer, player position, viewport) are read from the
  // stores inside useFrame; subscribing to them would re-render every frame.
  const isPaused = useSessionStore((state) => state.isPaused);
  const isRunning = useSessionStore((state) => state.isRunning);

  const enemyManager = getEnemyManager();

  useEffect(() => {
    if (isRunning && !prevRunningRef.current) {
      spawnTrackerRef.current = {};
      lastRunTimerRef.current = 0;
    }
    prevRunningRef.current = isRunning;
  }, [isRunning]);

  useFrame(() => {
    if (isPaused || !isRunning) return;
    const viewportBounds = useViewportStore.getState().viewportBounds;
    if (!viewportBounds) return;
    const runTimer = useSessionStore.getState().runTimer;

    // Curse: enemies spawn faster and arrive tougher and quicker.
    const curse = Math.max(
      1,
      usePlayerStore.getState().getEffectivePlayerStats().curse,
    );

    const playerPosition = usePlayerStore.getState().playerPosition;

    const dueMinibosses = getDueMinibosses(
      MINIBOSSES[DEFAULT_STAGE],
      lastRunTimerRef.current,
      runTimer,
    );
    lastRunTimerRef.current = runTimer;
    for (const { enemyId } of dueMinibosses) {
      const enemyData = getEnemy(enemyId);
      if (!enemyData) continue;
      enemyManager.spawnEnemy(
        generateId(),
        enemyId,
        getSpawnPositionOutsideViewport(
          playerPosition,
          viewportBounds,
          VIEWPORT_CONFIG.ENEMY_SPAWN_MARGIN,
        ),
        buildMinibossData(enemyData, runTimer),
        { isMiniboss: true },
      );
    }

    const stageWaves = getNormalizedWaves(DEFAULT_STAGE);
    const currentWave = findCurrentWave(stageWaves, runTimer);
    if (!currentWave) return;

    const toSpawn = getEnemyTypesToSpawnByCount(
      currentWave,
      (typeId) => enemyManager.countByType(typeId),
      spawnTrackerRef.current,
      runTimer,
      curse,
    );

    if (toSpawn.length === 0) return;

    for (const typeId of toSpawn) {
      const enemyData = getEnemy(typeId);
      if (!enemyData) continue;

      const spawnPos = getSpawnPositionOutsideViewport(
        playerPosition,
        viewportBounds,
        VIEWPORT_CONFIG.ENEMY_SPAWN_MARGIN,
      );

      const id = generateId();
      const cursedData =
        curse === 1
          ? enemyData
          : {
              ...enemyData,
              stats: {
                ...enemyData.stats,
                hp: enemyData.stats.hp * curse,
                speed: enemyData.stats.speed * curse,
              },
            };
      enemyManager.spawnEnemy(id, typeId, spawnPos, cursedData);
      spawnTrackerRef.current[typeId] = { lastSpawn: runTimer };
    }
  });
}
