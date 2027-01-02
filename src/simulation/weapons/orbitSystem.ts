import { distanceSq } from "@/utils/weapons/weaponMath";
import { hitEverythingInArea } from "./hits";
import type { OrbitSystem } from "./types";

/** Orbit radius in world units at Area 1. */
export const ORBIT_RADIUS_MULTIPLIER = 1.5;
/** Collision radius of one orbiter. */
export const ORBITER_RADIUS = 0.5;
/** Seconds before the same orbiter can hit the same target again. */
export const ORBIT_HIT_COOLDOWN = 0.3;

/**
 * Orbiters circle the player for `duration` seconds, damaging what they touch,
 * then disappear until the cooldown has passed.
 */
export const createOrbitSystem = (): OrbitSystem => {
  let angle = 0;
  let ringStartedAt: number | null = null;
  let lastRingStart = Number.NEGATIVE_INFINITY;
  let ringCount = 0;
  let ringSize = 0;
  const lastHits = new Map<string, number>();

  const system: OrbitSystem = {
    kind: "orbital",
    orbiters: [],
    update({ ctx, stats, playerStats, runtime, time, delta, weaponId }) {
      angle += stats.speed * delta;

      const ringExpired =
        ringStartedAt !== null &&
        runtime.duration > 0 &&
        time - ringStartedAt > runtime.duration;
      if (ringExpired) {
        ringStartedAt = null;
        lastHits.clear();
      }

      if (ringStartedAt === null) {
        const respawnDelay =
          (stats.cooldownPause ?? stats.cooldown ?? Number.POSITIVE_INFINITY) *
          (playerStats.cooldown || 1);
        // The delay is counted from the start of the previous ring.
        if (time - lastRingStart < respawnDelay) {
          system.orbiters = [];
          return;
        }
        ringStartedAt = time;
        lastRingStart = time;
        ringCount += 1;
        ringSize = Math.max(1, Math.round(stats.amount));
      }

      const center = ctx.getPlayerPosition();
      const radius = runtime.area * ORBIT_RADIUS_MULTIPLIER;
      system.orbiters = Array.from({ length: ringSize }, (_, index) => {
        const orbiterAngle = angle + (index / ringSize) * Math.PI * 2;
        return {
          id: `${ringCount}-${index}`,
          x: center.x + Math.cos(orbiterAngle) * radius,
          y: center.y + Math.sin(orbiterAngle) * radius,
        };
      });

      for (const orbiter of system.orbiters) {
        hitEverythingInArea({
          ctx,
          weaponId,
          damage: runtime.damage,
          knockback: runtime.knockback,
          touches: (position) =>
            distanceSq(orbiter, position) <= ORBITER_RADIUS * ORBITER_RADIUS,
          pushDirection: (position) => {
            const dx = position.x - orbiter.x;
            const dy = position.y - orbiter.y;
            const length = Math.hypot(dx, dy);
            return length > 0.01
              ? { x: dx / length, y: dy / length }
              : { x: 1, y: 0 };
          },
          canHit: (targetId) => {
            const key = `${orbiter.id}:${targetId}`;
            const lastHit = lastHits.get(key);
            if (lastHit !== undefined && time - lastHit < ORBIT_HIT_COOLDOWN) {
              return false;
            }
            lastHits.set(key, time);
            return true;
          },
        });
      }
    },
  };
  return system;
};
