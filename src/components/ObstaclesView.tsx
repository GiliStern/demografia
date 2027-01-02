import { useCallback } from "react";
import {
  OBSTACLE_KINDS,
  OBSTACLE_SPRITE,
  getObstacleSpriteLift,
} from "@/data/config/obstacles";
import { useBatchedInstancing } from "@/hooks/rendering/useBatchedInstancing";
import { getGameplayContext } from "@/simulation/gameplayContext";
import { getObstacleField } from "@/simulation/obstacleField";
import type { EntityBatch, EntityInstance } from "@/utils/performance/entityBatcher";
import { InstancedSprite } from "./InstancedSprite";

// Behind the characters (0), above the ground (-2).
const OBSTACLE_Z = -0.5;
/** Extra world units drawn around the screen, so tall props never pop in. */
const VIEW_MARGIN = 6;
const MAX_VISIBLE = 64;

/** Draws the obstacles around the player. Collision lives in the simulation. */
export const ObstaclesView = () => {
  const getBatches = useCallback((): EntityBatch[] => {
    const ctx = getGameplayContext();
    const bounds = ctx.getViewportBounds();
    if (!bounds) return [];

    const player = ctx.getPlayerPosition();
    const halfWidth = bounds.halfWidth + VIEW_MARGIN;
    const halfHeight = bounds.halfHeight + VIEW_MARGIN;
    const instances: EntityInstance[] = [];

    getObstacleField().forEachInRect(
      player.x - halfWidth,
      player.y - halfHeight,
      player.x + halfWidth,
      player.y + halfHeight,
      (obstacle) => {
        const kind = OBSTACLE_KINDS[obstacle.kindIndex];
        if (!kind) return;
        instances.push({
          id: `${obstacle.x}:${obstacle.y}`,
          position: [
            obstacle.x,
            obstacle.y + getObstacleSpriteLift(kind),
            OBSTACLE_Z,
          ],
          scale: kind.scale,
          spriteIndex: kind.spriteIndex,
        });
      },
    );

    return [{ ...OBSTACLE_SPRITE, instances }];
  }, []);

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
            ref={(sprite) => {
              if (sprite) spriteSyncRefs.current.set(key, sprite);
              else spriteSyncRefs.current.delete(key);
            }}
            textureUrl={data.textureUrl}
            instancesRef={data.instancesRef}
            spriteFrameSize={data.spriteFrameSize}
            maxInstances={MAX_VISIBLE}
          />
        );
      })}
    </>
  );
};
