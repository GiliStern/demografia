import { useSettingsStore } from "@/store/settingsStore";
import { useCallback } from "react";
import { handleEnemyDeaths } from "@/simulation/enemyDeaths";
import { getPlayerPositionSnapshot } from "@/store/gameStoreAccess";
import { getEnemyManager } from "@/simulation/enemyManager";
import { getGameplayContext } from "@/simulation/gameplayContext";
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
  const enemyManager = getEnemyManager();
  const tickContext = getGameplayContext().getEnemyTickContext();

  const getBatches = useCallback(
    ({ delta, currentTime }: { delta: number; currentTime: number }) => {
      const deathEvents = enemyManager.tick(delta, currentTime, tickContext);

      handleEnemyDeaths(deathEvents);

      const playerPos = getPlayerPositionSnapshot();
      const batchableEntities: BatchableEntity[] = [];
      enemyManager.forEachEnemy((e) => {
        batchableEntities.push(toBatchable(e, playerPos));
      });
      return batchEntitiesByTexture(batchableEntities);
    },
    [enemyManager, tickContext],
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
