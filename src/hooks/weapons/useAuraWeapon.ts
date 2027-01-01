/**
 * Aura weapon (Garlic-style) - no projectiles and no physics bodies.
 * A permanent circle around the player: every enemy inside is hit on its own
 * short timer and pushed outwards. The returned radius is only for drawing.
 */
import { useRef } from "react";
import type { WeaponId } from "@/types";
import { METER_COLLISION_RADIUS } from "@/data/config/meters";
import { getGameplayContext } from "@/simulation/gameplayContext";
import { getEnemyManager } from "@/simulation/enemyManager";
import { usePauseAwareFrame } from "@/hooks/game/usePauseAwareFrame";
import { buildWeaponRuntime } from "@/utils/weapons/weaponLifecycle";
import {
  canAuraHit,
  getAuraPushDirection,
  getAuraRadius,
  isInAura,
  pruneAuraHits,
} from "@/utils/weapons/aura";

// Same enemy size the projectile, orbit and slash weapons assume.
const ENEMY_HIT_RADIUS = 0.5;
/** How often forgotten enemies are cleared from the hit timers (seconds). */
const PRUNE_INTERVAL = 2;

export const useAuraWeapon = ({ weaponId }: { weaponId: WeaponId }) => {
  // Own clock that only advances while the game runs, so pausing never skips a hit.
  const timeRef = useRef(0);
  const lastHits = useRef(new Map<string, number>());
  const lastPrune = useRef(0);
  /** Current aura radius in world units (0 until the first frame). */
  const radiusRef = useRef(0);

  usePauseAwareFrame((_, delta) => {
    timeRef.current += delta;
    const time = timeRef.current;

    const ctx = getGameplayContext();
    const runtime = buildWeaponRuntime(
      ctx.getWeaponStats(weaponId),
      ctx.getEffectivePlayerStats(),
    );
    const radius = getAuraRadius(runtime.area);
    radiusRef.current = radius;

    const center = ctx.getPlayerPosition();
    const { applyEnemyHit, onMeterHit, getMeterPositions } =
      ctx.getProjectileTickContext();

    getEnemyManager().forEachEnemy((enemy) => {
      // Dying enemies are still drawn but can no longer be hit.
      if (enemy.hp <= 0) return;
      if (!isInAura(center, radius, enemy.position, ENEMY_HIT_RADIUS)) return;
      if (!canAuraHit(lastHits.current.get(enemy.id), time, runtime.cooldown)) {
        return;
      }
      lastHits.current.set(enemy.id, time);
      applyEnemyHit({
        enemyId: enemy.id,
        damage: runtime.damage,
        knockback: runtime.knockback,
        hitDir: getAuraPushDirection(center, enemy.position),
      });
    });

    for (const [meterId, meterPos] of getMeterPositions()) {
      if (isInAura(center, radius, meterPos, METER_COLLISION_RADIUS)) {
        onMeterHit(meterId);
      }
    }

    if (time - lastPrune.current >= PRUNE_INTERVAL) {
      pruneAuraHits(lastHits.current, time, runtime.cooldown);
      lastPrune.current = time;
    }
  });

  return { radiusRef };
};
