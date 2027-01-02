import type { WeaponId } from "@/types";
/**
 * Projectile Simulation Manager
 *
 * Owns frame-rate projectile state and simulation. Keeps projectile positions,
 * velocity, expiry, and collision resolution in a ref-backed structure instead
 * of Zustand. The store only handles coarse lifecycle (add/remove/clear).
 */

import type { CentralizedProjectile } from "@/types";
import type { ViewportBounds } from "@/types";
import { advanceProjectile } from "@/utils/projectiles/projectileRuntime";
import { reflectInBounds } from "@/utils/weapons/weaponMath";
import type { EnemyPositionMap } from "@/utils/game/waveUtils";
import { METER_COLLISION_RADIUS } from "@/data/config/meters";

const COLLISION_RADIUS = 0.5;
/**
 * A projectile that goes through a few enemies hits each of them once. One
 * with this much pierce or more (a bouncing chair) may hit the same enemy
 * again whenever it passes over it.
 */
const REPEAT_HIT_PIERCE = 50;
/** Enemies each piercing projectile already went through, by projectile id. */
const alreadyHit = new Map<string, Set<string>>();

/** Returns true if the segment from (x0,y0) to (x1,y1) intersects the circle at (cx,cy) with radius r. */
function segmentIntersectsCircle(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  r: number,
): boolean {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    const dSq = (cx - x0) ** 2 + (cy - y0) ** 2;
    return dSq <= r * r;
  }
  const t = Math.max(0, Math.min(1, ((cx - x0) * dx + (cy - y0) * dy) / lenSq));
  const nx = x0 + t * dx;
  const ny = y0 + t * dy;
  const distSq = (cx - nx) ** 2 + (cy - ny) ** 2;
  return distSq <= r * r;
}

/**
 * Flattens the enemy map into parallel id/position arrays. Called once per
 * tick (not once per projectile) so the collision loop allocates nothing.
 */
function collectEnemies(
  enemies: EnemyPositionMap,
  ids: string[],
  positions: { x: number; y: number; r?: number }[],
): void {
  ids.length = 0;
  positions.length = 0;
  if (enemies instanceof Map) {
    for (const [id, pos] of enemies as ReadonlyMap<
      string,
      { x: number; y: number; r?: number }
    >) {
      ids.push(id);
      positions.push(pos);
    }
    return;
  }
  const record = enemies as Record<string, { x: number; y: number }>;
  for (const id of Object.keys(record)) {
    const pos = record[id];
    if (pos) {
      ids.push(id);
      positions.push(pos);
    }
  }
}

export interface ApplyEnemyHitParams {
  enemyId: string;
  damage: number;
  knockback: number;
  hitDir: { x: number; y: number };
  /** The weapon that dealt the hit, for the kill and damage statistics. */
  weaponId?: WeaponId;
}

export interface TickContext {
  getEnemyPositions: () => EnemyPositionMap;
  getMeterPositions: () => ReadonlyMap<string, { x: number; y: number }>;
  getViewportBounds: () => ViewportBounds | null;
  getPlayerPosition: () => { x: number; y: number };
  applyEnemyHit: (params: ApplyEnemyHitParams) => void;
  /**
   * The enemy list is read once per tick, so an enemy killed by one projectile
   * is still in it for the next. When given, enemies that are no longer alive
   * are passed through instead of being hit again.
   */
  isEnemyAlive?: (enemyId: string) => boolean;
  onMeterHit: (meterId: string) => void;
}

export interface ProjectileManager {
  addProjectile(projectile: CentralizedProjectile): void;
  addProjectiles(projectiles: CentralizedProjectile[]): void;
  removeProjectile(id: string): void;
  clearProjectiles(): void;
  getSnapshot(): CentralizedProjectile[];
  getMap(): ReadonlyMap<string, CentralizedProjectile>;
  getProjectile(id: string): CentralizedProjectile | undefined;
  getCount(): number;
  tick(delta: number, currentTime: number, ctx: TickContext): void;
}

export function createProjectileManager(): ProjectileManager {
  const projectiles = new Map<string, CentralizedProjectile>();
  // Scratch buffers reused across ticks.
  const enemyIds: string[] = [];
  const enemyPositions: { x: number; y: number; r?: number }[] = [];

  return {
    addProjectile(projectile) {
      projectiles.set(projectile.id, { ...projectile });
    },

    addProjectiles(newProjectiles) {
      for (const p of newProjectiles) {
        projectiles.set(p.id, { ...p });
      }
    },

    removeProjectile(id) {
      projectiles.delete(id);
      alreadyHit.delete(id);
    },

    clearProjectiles() {
      projectiles.clear();
      alreadyHit.clear();
    },

    getSnapshot() {
      return Array.from(projectiles.values());
    },

    getMap() {
      return projectiles as ReadonlyMap<string, CentralizedProjectile>;
    },

    getCount() {
      return projectiles.size;
    },

    getProjectile(id) {
      return projectiles.get(id);
    },

    tick(delta, currentTime, ctx) {
      const {
        getEnemyPositions,
        getMeterPositions,
        getViewportBounds,
        getPlayerPosition,
        applyEnemyHit,
        isEnemyAlive,
        onMeterHit,
      } = ctx;
      const toRemove: string[] = [];
      collectEnemies(getEnemyPositions(), enemyIds, enemyPositions);
      const enemyCount = enemyIds.length;
      const currentMeters = getMeterPositions();
      const viewportBounds = getViewportBounds();
      const playerPosition = getPlayerPosition();

      for (const projectile of projectiles.values()) {
        const age = currentTime - projectile.spawnTime;

        if (age >= projectile.duration) {
          toRemove.push(projectile.id);
          continue;
        }

        let velocity = projectile.velocity;
        if (projectile.behaviorType === "bounce" && viewportBounds) {
          velocity = reflectInBounds(
            { x: projectile.position.x, y: projectile.position.y },
            projectile.velocity,
            playerPosition,
            viewportBounds.halfWidth,
            viewportBounds.halfHeight,
          );
        }

        // Only bounce projectiles get a reflected velocity; avoid copying otherwise.
        const nextState = advanceProjectile(
          velocity === projectile.velocity
            ? projectile
            : { ...projectile, velocity },
          delta,
        );
        const newPosition = nextState.position;

        const x0 = projectile.position.x;
        const y0 = projectile.position.y;
        const x1 = newPosition.x;
        const y1 = newPosition.y;

        let hitEnemy = false;
        let hitMeter = false;
        let shouldRemoveOnHit = false;
        const hitRadius = projectile.hitRadius ?? COLLISION_RADIUS;
        for (let i = 0; i < enemyCount; i++) {
          const enemyId = enemyIds[i]!;
          const enemyPos = enemyPositions[i]!;
          if (isEnemyAlive && !isEnemyAlive(enemyId)) continue;
          if (alreadyHit.get(projectile.id)?.has(enemyId)) continue;
          if (
            segmentIntersectsCircle(
              x0,
              y0,
              x1,
              y1,
              enemyPos.x,
              enemyPos.y,
              // Big enemies (bosses) carry their extra body radius.
              hitRadius + (enemyPos.r ?? 0),
            )
          ) {
            const vx = projectile.velocity.x;
            const vy = projectile.velocity.y;
            const len = Math.sqrt(vx * vx + vy * vy);
            const hitDir =
              len > 0.01
                ? { x: vx / len, y: vy / len }
                : {
                    x: enemyPos.x - projectile.position.x,
                    y: enemyPos.y - projectile.position.y,
                  };
            const hitDirLen = Math.sqrt(
              hitDir.x * hitDir.x + hitDir.y * hitDir.y,
            );
            const normalizedHitDir =
              hitDirLen > 0.01
                ? { x: hitDir.x / hitDirLen, y: hitDir.y / hitDirLen }
                : { x: 1, y: 0 };
            applyEnemyHit({
              enemyId,
              damage: projectile.damage,
              knockback: projectile.knockback ?? 0,
              hitDir: normalizedHitDir,
              weaponId: projectile.weaponId,
            });
            hitEnemy = true;
            if ((projectile.pierce ?? 0) < REPEAT_HIT_PIERCE) {
              let seen = alreadyHit.get(projectile.id);
              if (!seen) alreadyHit.set(projectile.id, (seen = new Set()));
              seen.add(enemyId);
            }
            const pierceLeft = (projectile.pierce ?? 0) - 1;
            if (pierceLeft < 0) {
              shouldRemoveOnHit = true;
            }
            break;
          }
        }

        if (!hitEnemy) {
          for (const [meterId, meterPos] of currentMeters) {
            if (
              segmentIntersectsCircle(
                x0,
                y0,
                x1,
                y1,
                meterPos.x,
                meterPos.y,
                METER_COLLISION_RADIUS,
              )
            ) {
              onMeterHit(meterId);
              hitMeter = true;
              shouldRemoveOnHit = true;
              break;
            }
          }
        }

        if (shouldRemoveOnHit) {
          toRemove.push(projectile.id);
        } else if (hitEnemy || hitMeter) {
          // The manager owns these objects (copied on add), so update in place.
          const existing = projectiles.get(projectile.id);
          if (existing) {
            existing.position = newPosition;
            existing.velocity = nextState.velocity;
            existing.pierce = (existing.pierce ?? 0) - 1;
          }
        } else {
          const existing = projectiles.get(projectile.id);
          if (existing) {
            existing.position = newPosition;
            existing.velocity = nextState.velocity;
          }
        }
      }

      for (const id of toRemove) {
        alreadyHit.delete(id);
        projectiles.delete(id);
      }
    },
  };
}

let globalManager: ProjectileManager | null = null;

export function getProjectileManager(): ProjectileManager {
  return (globalManager ??= createProjectileManager());
}

export function resetProjectileManager(): void {
  if (globalManager) {
    globalManager.clearProjectiles();
  }
}
