import { getAuraPushDirection } from "@/utils/weapons/aura";
import {
  COLUMN_HIT_INTERVAL,
  getColumnHalfWidth,
  isInColumn,
} from "@/utils/weapons/songColumn";
import { hitEverythingInArea } from "./hits";
import type { ColumnSystem } from "./types";

/**
 * Song of Mana: every `cooldown` seconds the player sings for `duration`
 * seconds, and a tall wave that moves along hits everything above and below.
 */
export const createColumnSystem = (): ColumnSystem => {
  const lastHits = new Map<string, number>();
  let startedAt = Number.NEGATIVE_INFINITY;

  const system: ColumnSystem = {
    kind: "column",
    halfWidth: 0,
    progress: 0,
    update({ ctx, runtime, time, weaponId }) {
      if (time - startedAt >= Math.max(runtime.cooldown, runtime.duration)) {
        startedAt = time;
        lastHits.clear();
      }
      const sung = time - startedAt;
      if (sung >= runtime.duration) {
        system.halfWidth = 0;
        return;
      }

      const halfWidth = getColumnHalfWidth(runtime.area);
      system.halfWidth = halfWidth;
      system.progress = sung / runtime.duration;
      const center = ctx.getPlayerPosition();
      hitEverythingInArea({
        ctx,
        weaponId,
        damage: runtime.damage,
        knockback: runtime.knockback,
        touches: (position, targetRadius) =>
          isInColumn(center, halfWidth, position, targetRadius),
        pushDirection: (position) => getAuraPushDirection(center, position),
        canHit: (targetId) => {
          const lastHit = lastHits.get(targetId);
          if (lastHit !== undefined && time - lastHit < COLUMN_HIT_INTERVAL) {
            return false;
          }
          lastHits.set(targetId, time);
          return true;
        },
      });
    },
  };
  return system;
};
