import {
  canAuraHit,
  getAuraPushDirection,
  getAuraRadius,
  isInAura,
  pruneAuraHits,
} from "@/utils/weapons/aura";
import { hitEverythingInArea } from "./hits";
import type { AuraSystem } from "./types";

/** How often forgotten enemies are cleared from the hit timers (seconds). */
const PRUNE_INTERVAL = 2;

/**
 * Garlic-style aura: a permanent circle around the player. Every enemy inside
 * is hit on its own timer and pushed outwards.
 */
export const createAuraSystem = (): AuraSystem => {
  const lastHits = new Map<string, number>();
  let lastPrune = 0;

  const system: AuraSystem = {
    kind: "aura",
    radius: 0,
    update({ ctx, runtime, time, weaponId }) {
      const radius = getAuraRadius(runtime.area);
      system.radius = radius;
      const center = ctx.getPlayerPosition();

      hitEverythingInArea({
        ctx,
        weaponId,
        damage: runtime.damage,
        knockback: runtime.knockback,
        touches: (position, targetRadius) =>
          isInAura(center, radius, position, targetRadius),
        pushDirection: (position) => getAuraPushDirection(center, position),
        canHit: (targetId) => {
          if (!canAuraHit(lastHits.get(targetId), time, runtime.cooldown)) {
            return false;
          }
          lastHits.set(targetId, time);
          return true;
        },
      });

      if (time - lastPrune >= PRUNE_INTERVAL) {
        pruneAuraHits(lastHits, time, runtime.cooldown);
        lastPrune = time;
      }
    },
  };
  return system;
};
