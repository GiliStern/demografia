import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useViewportStore } from "@/store/gameStore";
import { usePlayerStore } from "@/store/playerStore";
import { useSessionStore } from "@/store/sessionStore";
import { getEnemyManager } from "@/simulation/enemyManager";
import { getEnemy } from "@/data/config/enemiesNormalized";
import {
  GROUP_SPAWN_SIZE,
  GROUP_SPAWN_SPREAD,
  MAX_SPAWN_BURST,
} from "@/data/config/waves";
import { SWARMS, SWARM_TUNING } from "@/data/config/swarms";
import { BOSSES } from "@/data/config/bosses";
import { getBossSystem, getDueBosses } from "@/simulation/bossSystem";
import { getHazardManager } from "@/simulation/hazardManager";
import { useBossStore } from "@/store/bossStore";
import { addShake, SHAKE } from "@/simulation/screenShake";
import { getEnemyShotManager } from "@/simulation/enemyShotManager";
import {
  buildEliteData,
  getEliteChance,
  scaleEnemyForTime,
} from "@/utils/entities/enemyScaling";
import {
  getDueSwarms,
  planCharge,
  planFlyby,
  planRingSwarm,
  planWall,
} from "@/utils/entities/swarm";
import { getNormalizedWaves } from "@/data/config/wavesNormalized";
import { MINIBOSSES } from "@/data/config/minibosses";
import { buildMinibossData, getDueMinibosses } from "@/utils/entities/miniboss";
import type { SpawnTracker } from "@/types/hooks/game";
import {
  getSpawnPositionOutsideViewport,
  isInViewport,
} from "@/utils/rendering/viewportBounds";
import { trackRunFrame } from "@/utils/debug/runTelemetry";
import { useWeaponsStore } from "@/store/weaponsStore";
import { VIEWPORT_CONFIG } from "@/data/config/viewportConfig";
import { findCurrentWave, getSpawnOrders } from "@/utils/game/wavePlanning";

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
  const lastPlayerPositionRef = useRef({ x: 0, y: 0 });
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

  useFrame((_, delta) => {
    if (isPaused || !isRunning) return;
    const viewportBounds = useViewportStore.getState().viewportBounds;
    if (!viewportBounds) return;
    const { runTimer, stageId: stage } = useSessionStore.getState();

    // Curse: enemies spawn faster and arrive tougher and quicker.
    const curse = Math.max(
      1,
      usePlayerStore.getState().getEffectivePlayerStats().curse,
    );

    const playerPosition = usePlayerStore.getState().playerPosition;
    // Where the player went since the last frame: new enemies favour that side.
    const heading = {
      x: playerPosition.x - lastPlayerPositionRef.current.x,
      y: playerPosition.y - lastPlayerPositionRef.current.y,
    };
    lastPlayerPositionRef.current = { x: playerPosition.x, y: playerPosition.y };

    if (import.meta.env.DEV) {
      trackRunFrame(runTimer, playerPosition, () => {
        const session = useSessionStore.getState();
        const player = usePlayerStore.getState();
        let onScreen = 0;
        for (const position of enemyManager.getEnemyPositions().values()) {
          if (isInViewport(position, playerPosition, viewportBounds)) onScreen++;
        }
        return {
          level: session.level,
          kills: session.killCount,
          health:
            Math.round(
              (player.currentHealth /
                player.getEffectivePlayerStats().maxHealth) *
                100,
            ) / 100,
          enemies: enemyManager.getCount(),
          onScreen,
          weapons: useWeaponsStore.getState().activeWeapons.length,
        };
      });
    }

    const dueMinibosses = getDueMinibosses(
      MINIBOSSES[stage],
      lastRunTimerRef.current,
      runTimer,
    );
    const dueBosses = getDueBosses(
      BOSSES[stage],
      lastRunTimerRef.current,
      runTimer,
    );
    const bossSystem = getBossSystem();
    for (const boss of dueBosses) {
      const enemyData = getEnemy(boss.enemyId);
      if (!enemyData) continue;
      const id = generateId();
      enemyManager.spawnEnemy(
        id,
        boss.enemyId,
        getSpawnPositionOutsideViewport(
          playerPosition,
          viewportBounds,
          VIEWPORT_CONFIG.ENEMY_SPAWN_MARGIN + boss.hitRadius,
        ),
        enemyData,
        { boss: { hitRadius: boss.hitRadius } },
      );
      bossSystem.register(id, boss, enemyData.stats.speed);
      addShake(SHAKE.bossArrives);
    }

    // Boss abilities and the hazards they leave on the ground.
    const getBody = (id: string) => enemyManager.getEnemy(id);
    const hazards = getHazardManager();
    bossSystem.tick(delta, {
      getBody,
      getPlayerPosition: () => playerPosition,
      addHazard: (hazard) => hazards.add(hazard),
    });
    hazards.tick(delta, playerPosition, (damage) => {
      usePlayerStore.getState().takeDamage(damage);
    });
    getEnemyShotManager().tick(delta, playerPosition, (damage) => {
      usePlayerStore.getState().takeDamage(damage);
    });

    // Boss bar: only touch the store when what it shows changes.
    const activeBoss = bossSystem.getActive({ getBody });
    const bossHud = useBossStore.getState();
    const bossName = activeBoss?.spawn.nameHe ?? null;
    const bossHp = activeBoss ? Math.ceil(activeBoss.hpRatio * 200) / 200 : 0;
    if (bossHud.name !== bossName || bossHud.hpRatio !== bossHp) {
      bossHud.setBoss(bossName, bossHp);
    }

    const dueSwarms = getDueSwarms(
      SWARMS[stage],
      lastRunTimerRef.current,
      runTimer,
    );
    lastRunTimerRef.current = runTimer;

    for (const swarm of dueSwarms) {
      const baseData = getEnemy(swarm.enemyId);
      if (!baseData) continue;
      const enemyData = scaleEnemyForTime(baseData, runTimer);
      if (swarm.kind === "flyby") {
        const plan = planFlyby(
          playerPosition,
          viewportBounds,
          swarm.count,
          enemyData.stats.speed,
        );
        for (const position of plan.positions) {
          enemyManager.spawnEnemy(generateId(), swarm.enemyId, position, enemyData, {
            flight: { velocity: plan.velocity, lifetime: plan.lifetime },
          });
        }
      } else if (swarm.kind === "wall" || swarm.kind === "charge") {
        const isWall = swarm.kind === "wall";
        const plan = isWall
          ? planWall(
              playerPosition,
              viewportBounds,
              swarm.count,
              enemyData.stats.speed,
            )
          : planCharge(
              playerPosition,
              viewportBounds,
              swarm.count,
              enemyData.stats.speed,
            );
        const marcherData = isWall
          ? {
              ...enemyData,
              stats: {
                ...enemyData.stats,
                hp: enemyData.stats.hp * SWARM_TUNING.wallHpMultiplier,
              },
            }
          : enemyData;
        for (const unit of plan.units) {
          enemyManager.spawnEnemy(
            generateId(),
            swarm.enemyId,
            unit.position,
            marcherData,
            { flight: { velocity: unit.velocity, lifetime: plan.lifetime } },
          );
        }
      } else {
        for (const position of planRingSwarm(
          playerPosition,
          viewportBounds,
          swarm.count,
        )) {
          enemyManager.spawnEnemy(generateId(), swarm.enemyId, position, enemyData);
        }
      }
    }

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

    const stageWaves = getNormalizedWaves(stage);
    // Past the last wave the stage keeps going at its final, hardest pace.
    const currentWave =
      findCurrentWave(stageWaves, runTimer) ??
      stageWaves[stageWaves.length - 1];
    if (!currentWave) return;

    const orders = getSpawnOrders(
      currentWave,
      (typeId) => enemyManager.countByType(typeId),
      spawnTrackerRef.current,
      runTimer,
      curse,
      MAX_SPAWN_BURST,
    );

    if (orders.length === 0) return;

    const eliteChance = getEliteChance(runTimer);
    for (const order of orders) {
      const typeId = order.id;
      const baseData = getEnemy(typeId);
      if (!baseData) continue;
      // Later in the run the same enemy arrives with more HP.
      const enemyData = scaleEnemyForTime(baseData, runTimer);
      const pickEdge = () =>
        getSpawnPositionOutsideViewport(
          playerPosition,
          viewportBounds,
          VIEWPORT_CONFIG.ENEMY_SPAWN_MARGIN,
          heading,
        );
      const spawnPos = pickEdge();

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
      // A group arrives as one pack; a top-up comes in from all round.
      const isGroup = order.groupSpawn;
      const groupSize = isGroup ? GROUP_SPAWN_SIZE : order.count;
      for (let i = 0; i < groupSize; i++) {
        const position =
          i === 0
            ? spawnPos
            : !isGroup
              ? pickEdge()
              : {
                x: spawnPos.x + (Math.random() - 0.5) * 2 * GROUP_SPAWN_SPREAD,
                y: spawnPos.y + (Math.random() - 0.5) * 2 * GROUP_SPAWN_SPREAD,
              };
        // Now and then one of them is an elite.
        const isElite = Math.random() < eliteChance;
        enemyManager.spawnEnemy(
          generateId(),
          typeId,
          position,
          isElite ? buildEliteData(cursedData) : cursedData,
          { isElite },
        );
      }
      spawnTrackerRef.current[typeId] = { lastSpawn: runTimer };
    }
  });
}
