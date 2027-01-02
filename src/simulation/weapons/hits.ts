import { METER_COLLISION_RADIUS } from "@/data/config/meters";
import type { WeaponId } from "@/types";
import type { Vec2 } from "@/utils/weapons/weaponMath";
import { getEnemyManager } from "../enemyManager";
import type { GameplayContext } from "../gameplayContext";

/** Enemy body radius every weapon assumes. */
export const ENEMY_HIT_RADIUS = 0.5;

interface AreaHitParams {
  ctx: GameplayContext;
  /** The weapon doing the hitting, for the kill and damage statistics. */
  weaponId: WeaponId;
  damage: number;
  knockback: number;
  /** Does the shape touch a circle of this radius at this position? */
  touches: (position: Vec2, radius: number) => boolean;
  /** Direction the enemy is pushed in. */
  pushDirection: (enemyPosition: Vec2) => Vec2;
  /** Return false to skip an enemy or meter, e.g. while its hit timer runs. */
  canHit?: (targetId: string) => boolean;
}

/**
 * Damages every living enemy the shape touches and breaks the parking meters
 * in it. Shared by the weapons that hit an area instead of firing projectiles.
 */
export const hitEverythingInArea = ({
  ctx,
  weaponId,
  damage,
  knockback,
  touches,
  pushDirection,
  canHit,
}: AreaHitParams): void => {
  const { applyEnemyHit, onMeterHit, getMeterPositions } =
    ctx.getProjectileTickContext();

  getEnemyManager().forEachEnemy((enemy) => {
    // Dying enemies are still drawn but can no longer be hit.
    if (enemy.hp <= 0) return;
    if (!touches(enemy.position, Math.max(ENEMY_HIT_RADIUS, enemy.hitRadius))) {
      return;
    }
    if (canHit && !canHit(enemy.id)) return;
    applyEnemyHit({
      enemyId: enemy.id,
      damage,
      knockback,
      hitDir: pushDirection(enemy.position),
      weaponId,
    });
  });

  for (const [meterId, position] of getMeterPositions()) {
    if (!touches(position, METER_COLLISION_RADIUS)) continue;
    if (canHit && !canHit(meterId)) continue;
    onMeterHit(meterId);
  }
};
