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

// In front of the characters (0): whoever walks above a prop's foot is behind it.
const OBSTACLE_Z = 0.25;
/** Drawn after the characters, so a faded prop shows them through it. */
const OBSTACLE_RENDER_ORDER = 10;
/** Opacity of a prop the player is standing behind. */
const HIDING_OPACITY = 0.4;
/** Extra world units drawn around the screen, so tall props never pop in. */
const VIEW_MARGIN = 6;
const MAX_VISIBLE = 256;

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
        // The player is behind the prop when above its foot and inside its picture.
        const hidesPlayer =
          player.y > obstacle.y &&
          player.y < obstacle.y + kind.scale &&
          Math.abs(player.x - obstacle.x) < kind.scale / 2;
        instances.push({
          id: `${obstacle.x}:${obstacle.y}`,
          position: [
            obstacle.x,
            obstacle.y + getObstacleSpriteLift(kind),
            OBSTACLE_Z,
          ],
          scale: kind.scale,
          spriteIndex: kind.spriteIndex,
          opacity: hidesPlayer ? HIDING_OPACITY : 1,
        });
      },
    );

    // Props stand close together in formations: draw the far ones first so
    // the near ones overlap them.
    instances.sort((a, b) => b.position[1] - a.position[1]);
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
            renderOrder={OBSTACLE_RENDER_ORDER}
          />
        );
      })}
    </>
  );
};
