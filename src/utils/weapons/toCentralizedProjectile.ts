import type { CentralizedProjectile, ProjectileData, WeaponId } from "@/types";
import type { WeaponDefinitionRuntime } from "@/data/normalizeConfig";

/** Enemy collision radius of a projectile at Area 1. */
export const PROJECTILE_BASE_HIT_RADIUS = 0.5;

/** Overrides for weapon-specific fields (e.g. arc acceleration). */
export interface ToCentralizedProjectileOverrides {
  acceleration?: { x: number; y: number; z?: number };
  flipX?: boolean;
  knockback?: number;
}

/**
 * Maps ProjectileData (local shot) to CentralizedProjectile (batched render format).
 * Use this to eliminate duplicated mapping blocks across weapon hooks.
 */
export function toCentralizedProjectile(
  shot: ProjectileData,
  weapon: WeaponDefinitionRuntime,
  weaponId: WeaponId,
  spawnTime: number,
  behaviorType: CentralizedProjectile["behaviorType"] = "normal",
  overrides?: ToCentralizedProjectileOverrides,
  area = 1,
): CentralizedProjectile {
  const pos = shot.position;
  const vel = shot.velocity;
  return {
    id: shot.id,
    position: { x: pos.x, y: pos.y, z: pos.z },
    velocity: { x: vel.x, y: vel.y },
    damage: shot.damage,
    textureUrl: weapon.spriteConfig.textureUrl,
    spriteIndex: weapon.spriteConfig.index,
    spriteFrameSize: weapon.spriteConfig.spriteFrameSize ?? 32,
    scale: weapon.spriteConfig.scale * area,
    hitRadius: PROJECTILE_BASE_HIT_RADIUS * area,
    spawnTime,
    duration: shot.duration,
    weaponId,
    behaviorType,
    shouldSpin: Boolean(weapon.shouldSpin),
    spriteFrameCount: weapon.spriteConfig.spriteFrameCount ?? 2,
    ...(shot.pierce !== undefined && { pierce: shot.pierce }),
    ...overrides,
    knockback: overrides?.knockback ?? weapon.stats.knockback ?? 1,
  };
}
