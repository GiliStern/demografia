import { useSettingsStore } from "@/store/settingsStore";
import { runStats } from "@/simulation/runStats";
import { useCallback } from "react";
import { useSessionStore } from "@/store/sessionStore";
import { useGameStore } from "@/store/gameStore";
import { FloorPickupId } from "@/types";
import { generatePrefixedId } from "@/utils/common/idGenerator";
import { getPlayerPositionSnapshot } from "@/store/gameStoreAccess";
import { getEnemyManager } from "@/simulation/enemyManager";
import { getGameplayContext } from "@/simulation/gameplayContext";
import { getBossSystem } from "@/simulation/bossSystem";
import { BOSS_CHEST_TIER } from "@/data/config/chests";
import { getParticleManager, PARTICLES } from "@/simulation/particleManager";
import { addShake, SHAKE } from "@/simulation/screenShake";
import { getXpOrbManager } from "@/simulation/xpOrbManager";
import { buildEnemyDeathRewards } from "@/utils/entities/enemyLifecycle";
import { useBatchedInstancing } from "@/hooks/rendering/useBatchedInstancing";
import { InstancedSprite } from "./InstancedSprite";
import {
  batchEntitiesByTexture,
  type BatchableEntity,
  type EntityInstance,
} from "@/utils/performance/entityBatcher";
import type { EnemyRuntimeState } from "@/simulation/enemyManager";

const reduceFlashes = () => useSettingsStore.getState().reduceFlashes;

function toBatchable(
  e: EnemyRuntimeState,
  playerPos: { x: number; y: number },
): BatchableEntity {
  // Sprites face right. A flyer faces where it flies, the rest face the player.
  const flipX = e.flightVelocity
    ? e.flightVelocity.x < 0
    : playerPos.x < e.position.x;
  return {
    id: e.id,
    position: [e.position.x, e.position.y, 0],
    scale: e.scale,
    spriteIndex: e.spriteIndex,
    flipX,
    flash: e.flashTimer > 0 && !reduceFlashes() ? 1 : 0,
    outline: e.isMiniboss ? 1 : e.isElite ? 2 : 0,
    textureUrl: e.textureUrl,
    spriteFrameSize: e.spriteFrameSize,
  };
}

/**
 * BatchedEnemyRenderer - Centralized enemy simulation and rendering.
 * Runs enemy tick (movement, death, contact damage) and renders via GPU instancing.
 * Processes death events for rewards (XP, gold, kills).
 */
export const BatchedEnemyRenderer = () => {
  const addKill = useSessionStore((state) => state.addKill);

  const enemyManager = getEnemyManager();
  const xpOrbManager = getXpOrbManager();
  const tickContext = getGameplayContext().getEnemyTickContext();

  const getBatches = useCallback(
    ({ delta, currentTime }: { delta: number; currentTime: number }) => {
      const deathEvents = enemyManager.tick(delta, currentTime, tickContext);

      for (const ev of deathEvents) {
        if (ev.wasCulled) continue;
        const rewards = buildEnemyDeathRewards({
          position: ev.position,
          xpValue: ev.xpDrop,
        });
        xpOrbManager.addOrb(rewards.xpOrb);
        if (rewards.killIncrement > 0) {
          addKill();
          runStats.recordKill(ev.typeId, ev.killedBy ?? null);
        }
        if (ev.isBoss) {
          runStats.recordBossBeaten();
          // Beating the final boss wins the stage.
          if (getBossSystem().handleDeath(ev.id)?.isFinal) {
            useSessionStore.getState().endGame({ won: true });
            break;
          }
        }
        const isBig = ev.isMiniboss || ev.isBoss;
        getParticleManager().burst(
          ev.position,
          isBig ? PARTICLES.bigDeath : PARTICLES.death,
        );
        if (isBig) addShake(SHAKE.bigDeath);
        if (isBig) {
          useGameStore.getState().addFloorPickup({
            id: generatePrefixedId("pickup"),
            position: { ...ev.position },
            pickupId: FloorPickupId.Chest,
            ...(ev.isBoss && { payload: { minChestTier: BOSS_CHEST_TIER } }),
          });
        }
      }

      const playerPos = getPlayerPositionSnapshot();
      const batchableEntities: BatchableEntity[] = [];
      enemyManager.forEachEnemy((e) => {
        batchableEntities.push(toBatchable(e, playerPos));
      });
      return batchEntitiesByTexture(batchableEntities);
    },
    [enemyManager, xpOrbManager, tickContext, addKill],
  );

  const { batchKeys, batchDataRef, spriteSyncRefs } =
    useBatchedInstancing(getBatches);

  return (
    <>
      {batchKeys.map((key) => {
        const data = batchDataRef.current.get(key);
        if (!data) return null;
        return (
          <InstancedSprite
            key={key}
            ref={(r) => {
              if (r) spriteSyncRefs.current.set(key, r);
              else spriteSyncRefs.current.delete(key);
            }}
            textureUrl={data.textureUrl}
            instancesRef={
              data.instancesRef as React.MutableRefObject<
                EntityInstance[] | undefined
              >
            }
            spriteFrameSize={data.spriteFrameSize}
            maxInstances={Math.max(
              200,
              (data.instancesRef.current?.length ?? 0) + 50,
            )}
          />
        );
      })}
    </>
  );
};
