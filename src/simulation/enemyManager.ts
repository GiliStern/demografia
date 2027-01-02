/**
 * Enemy Manager
 *
 * Centralized enemy simulation - owns positions, HP, movement, and death.
 * Analogous to ProjectileManager. Keeps mutable state outside Zustand.
 * Rendering uses getSnapshot(); projectile collision uses getEnemyPositions.
 */

import { createDetour, type Detour } from "./obstacles";
import { RANGED_ENEMIES, type RangedAttack } from "@/data/config/enemyScaling";
import type { EnemyId, WeaponId } from "@/types";
import type { EnemyDataRuntime } from "@/data/normalizeConfig";
import type { ViewportBounds } from "@/types";
import { VIEWPORT_CONFIG } from "@/data/config/viewportConfig";

/** World units past the screen edge a flyer must reach before it is removed. */
const FLYER_EXIT_MARGIN = 1.5;
import { getEnemySpriteIndex } from "@/utils/entities/enemyAnimation";

const CONTACT_RADIUS = 0.5;
const CONTACT_DAMAGE_INTERVAL = 0.5;
const KNOCKBACK_DAMPING = 0.85;
const KNOCKBACK_STRENGTH = 8;
const FLASH_DURATION = 0.1;
const DEATH_ANIMATION_DURATION = 0.35;

export interface EnemyPosition {
  x: number;
  y: number;
  /** Extra body radius beyond the default, set only for big enemies (bosses). */
  r?: number;
}

export interface EnemyRuntimeState {
  id: string;
  typeId: EnemyId;
  position: EnemyPosition;
  hp: number;
  maxHp: number;
  speed: number;
  contactDamage: number;
  xpDrop: number;
  knockbackResistance: number;
  knockbackVelocity: { x: number; y: number };
  flashTimer: number;
  /** Seconds remaining for death animation (knockback + whiteout); 0 = alive */
  deathAnimationRemaining: number;
  textureUrl: string;
  spriteIndex: number;
  baseSpriteIndex: number;
  spriteFrameSize: number;
  scale: number;
  /** A tougher, outlined version of the enemy that drops a chest. */
  isMiniboss: boolean;
  /**
   * Set for an enemy that flies in a straight line instead of chasing the
   * player: it ignores obstacles and leaves when `flightRemaining` runs out.
   */
  flightVelocity: { x: number; y: number } | null;
  /** The way around an obstacle it is taking, if any. */
  detour: Detour;
  flightRemaining: number;
  /** A stage boss: never culled, walks over scenery, drops a chest. */
  isBoss: boolean;
  /** Body radius for weapon hits and contact damage. */
  hitRadius: number;
  /** A stronger regular enemy, drawn with a red outline. */
  isElite: boolean;
  /** Set for an enemy that stands back and shoots; null for the rest. */
  ranged: RangedAttack | null;
  /** Seconds until a ranged enemy may shoot again. */
  shotCooldown: number;
  /** The weapon that hit it last; null for a shofar or no hit at all. */
  lastHitBy: WeaponId | null;
}

export interface EnemySpawnOptions {
  isMiniboss?: boolean;
  isElite?: boolean;
  /** Fly in a straight line for `lifetime` seconds, then leave. */
  flight?: { velocity: { x: number; y: number }; lifetime: number };
  /** Spawn as a stage boss with this body radius. */
  boss?: { hitRadius: number };
}

export interface EnemyDeathEvent {
  id: string;
  typeId: EnemyId;
  position: EnemyPosition;
  xpDrop: number;
  isMiniboss: boolean;
  isBoss: boolean;
  /** The weapon that landed the killing hit, when a weapon did. */
  killedBy?: WeaponId | null;
  /** True when removed for being beyond cull distance (no rewards) */
  wasCulled?: boolean;
}

export interface EnemyTickContext {
  getPlayerPosition: () => { x: number; y: number };
  getViewportBounds: () => ViewportBounds | null;
  getCullDistance: () => number;
  /** Throttled internally; call every frame for enemies in contact range */
  reportContactDamage: (amount: number) => void;
  /**
   * Keeps a walking enemy out of solid scenery: moves `position` in place,
   * steering it around what blocks the way to `toward`. `step` is how far the
   * enemy walks this frame.
   */
  resolveObstacles?: (
    position: EnemyPosition,
    toward: EnemyPosition,
    step: number,
    detour: Detour,
  ) => void;
  /** While true the enemies stand still and hurt nobody; a boss ignores it. */
  isFrozen?: () => boolean;
  /** A ranged enemy shoots from `from` along the unit vector `direction`. */
  fireShot?: (
    from: EnemyPosition,
    direction: { x: number; y: number },
    attack: RangedAttack,
  ) => void;
}

export interface EnemyManager {
  spawnEnemy(
    id: string,
    typeId: EnemyId,
    position: EnemyPosition,
    enemyData: EnemyDataRuntime,
    options?: EnemySpawnOptions,
  ): void;
  /** Returns false when there was no living enemy to damage. */
  applyDamage(id: string, damage: number): boolean;
  /**
   * Returns false when there was no living enemy to hit: a dying enemy takes
   * no further damage, knockback or flash.
   */
  applyHit(
    id: string,
    damage: number,
    knockback: number,
    hitDir: { x: number; y: number },
    source?: WeaponId,
  ): boolean;
  /** True while the enemy exists and has HP left (a dying enemy is not alive). */
  isAlive(id: string): boolean;
  removeEnemy(id: string): void;
  clearAll(): void;
  getSnapshot(): EnemyRuntimeState[];
  /**
   * Visits every enemy (including dying ones) without copying. The callback
   * must treat the state as read-only and must not add or remove enemies.
   */
  forEachEnemy(callback: (enemy: EnemyRuntimeState) => void): void;
  /** Number of enemies of a type currently in the roster (including dying ones). */
  countByType(typeId: EnemyId): number;
  getEnemyPositions(): ReadonlyMap<string, EnemyPosition>;
  getEnemy(id: string): EnemyRuntimeState | undefined;
  getCount(): number;
  hasEnemy(id: string): boolean;
  /**
   * Runs movement, removes dead enemies, applies contact damage.
   * Returns death events for the caller to process (rewards, XP, etc.).
   */
  tick(
    delta: number,
    currentTime: number,
    ctx: EnemyTickContext,
  ): EnemyDeathEvent[];
}

function createThrottledContactDamage(
  takeDamage: (amount: number) => number | void,
  getTime: () => number,
): (amount: number) => void {
  let lastTime = 0;
  let accumulated = 0;
  return (amount: number) => {
    accumulated += amount;
    const now = getTime();
    // A clock that went back means a new run.
    if (now < lastTime || now - lastTime >= CONTACT_DAMAGE_INTERVAL) {
      if (accumulated > 0) {
        takeDamage(accumulated);
        accumulated = 0;
      }
      lastTime = now;
    }
  };
}

function distance(
  a: { x: number; y: number },
  b: { x: number; y: number },
): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function createEnemyManager(): EnemyManager {
  const roster = new Map<string, EnemyRuntimeState>();

  return {
    spawnEnemy(id, typeId, position, enemyData, options) {
      const { stats, spriteConfig } = enemyData;
      const baseIndex = spriteConfig.index ?? 0;
      roster.set(id, {
        id,
        typeId,
        position: { ...position },
        hp: stats.hp,
        maxHp: stats.hp,
        speed: stats.speed,
        contactDamage: stats.damage,
        xpDrop: stats.xpDrop,
        knockbackResistance: stats.knockbackResistance ?? 0,
        knockbackVelocity: { x: 0, y: 0 },
        flashTimer: 0,
        deathAnimationRemaining: 0,
        textureUrl: spriteConfig.textureUrl,
        spriteIndex: baseIndex,
        baseSpriteIndex: baseIndex,
        spriteFrameSize: spriteConfig.spriteFrameSize ?? 32,
        scale: spriteConfig.scale,
        isMiniboss: options?.isMiniboss ?? false,
        detour: createDetour(),
        flightVelocity: options?.flight
          ? { ...options.flight.velocity }
          : null,
        flightRemaining: options?.flight?.lifetime ?? 0,
        isBoss: options?.boss !== undefined,
        hitRadius: options?.boss?.hitRadius ?? CONTACT_RADIUS,
        isElite: options?.isElite ?? false,
        lastHitBy: null,
        ranged: options?.flight ? null : (RANGED_ENEMIES[typeId] ?? null),
        // The first shot comes a beat after the enemy gets in range.
        shotCooldown: 1,
      });
    },

    applyDamage(id, damage) {
      const enemy = roster.get(id);
      if (!enemy || enemy.hp <= 0) return false;
      enemy.lastHitBy = null;
      const newHp = Math.max(0, enemy.hp - damage);
      enemy.hp = newHp;
      if (newHp <= 0) {
        enemy.deathAnimationRemaining = DEATH_ANIMATION_DURATION;
        enemy.flashTimer = DEATH_ANIMATION_DURATION;
      }
      return true;
    },

    applyHit(id, damage, knockback, hitDir, source) {
      const enemy = roster.get(id);
      if (!enemy || enemy.hp <= 0) return false;
      enemy.lastHitBy = source ?? null;
      const newHp = Math.max(0, enemy.hp - damage);
      enemy.hp = newHp;
      enemy.flashTimer = newHp <= 0 ? DEATH_ANIMATION_DURATION : FLASH_DURATION;
      if (newHp <= 0) {
        enemy.deathAnimationRemaining = DEATH_ANIMATION_DURATION;
      }
      const effectiveKnockback = Math.max(
        0,
        knockback - enemy.knockbackResistance,
      );
      if (effectiveKnockback > 0) {
        const len = Math.sqrt(hitDir.x * hitDir.x + hitDir.y * hitDir.y);
        const nx = len > 0 ? hitDir.x / len : 1;
        const ny = len > 0 ? hitDir.y / len : 0;
        const impulse = effectiveKnockback * KNOCKBACK_STRENGTH;
        enemy.knockbackVelocity.x += nx * impulse;
        enemy.knockbackVelocity.y += ny * impulse;
      }
      return true;
    },

    isAlive(id) {
      return (roster.get(id)?.hp ?? 0) > 0;
    },

    removeEnemy(id) {
      roster.delete(id);
    },

    clearAll() {
      roster.clear();
    },

    getSnapshot() {
      return Array.from(roster.values()).map((e) => ({
        ...e,
        position: { ...e.position },
      }));
    },

    forEachEnemy(callback) {
      for (const enemy of roster.values()) {
        callback(enemy);
      }
    },

    countByType(typeId) {
      let count = 0;
      for (const enemy of roster.values()) {
        if (enemy.typeId === typeId) count++;
      }
      return count;
    },

    getEnemyPositions() {
      const map = new Map<string, EnemyPosition>();
      for (const [id, e] of roster) {
        // Dying enemies are still drawn but can no longer be targeted or hit.
        if (e.hp <= 0) continue;
        map.set(
          id,
          e.hitRadius > CONTACT_RADIUS
            ? { ...e.position, r: e.hitRadius - CONTACT_RADIUS }
            : { ...e.position },
        );
      }
      return map as ReadonlyMap<string, EnemyPosition>;
    },

    getEnemy(id) {
      return roster.get(id);
    },

    getCount() {
      return roster.size;
    },

    hasEnemy(id) {
      return roster.has(id);
    },

    tick(delta, currentTime, ctx) {
      const {
        getPlayerPosition,
        getViewportBounds,
        getCullDistance,
        reportContactDamage,
      } = ctx;
      const playerPos = getPlayerPosition();
      const viewportBounds = getViewportBounds();
      const cullDistance = getCullDistance();
      const isFrozen = ctx.isFrozen?.() ?? false;

      const deathEvents: EnemyDeathEvent[] = [];
      const toRemove: string[] = [];

      for (const enemy of roster.values()) {
        if (enemy.deathAnimationRemaining > 0) {
          enemy.position.x += enemy.knockbackVelocity.x * delta;
          enemy.position.y += enemy.knockbackVelocity.y * delta;
          enemy.knockbackVelocity.x *= KNOCKBACK_DAMPING;
          enemy.knockbackVelocity.y *= KNOCKBACK_DAMPING;
          enemy.deathAnimationRemaining -= delta;
          if (enemy.deathAnimationRemaining <= 0) {
            deathEvents.push({
              id: enemy.id,
              typeId: enemy.typeId,
              position: { ...enemy.position },
              xpDrop: enemy.xpDrop,
              isMiniboss: enemy.isMiniboss,
              isBoss: enemy.isBoss,
              killedBy: enemy.lastHitBy,
            });
            toRemove.push(enemy.id);
          }
          continue;
        }

        if (enemy.hp <= 0) {
          enemy.deathAnimationRemaining = DEATH_ANIMATION_DURATION;
          enemy.flashTimer = DEATH_ANIMATION_DURATION;
          continue;
        }

        if (isFrozen && !enemy.isBoss) {
          // Held in place: a hit still pushes it back and flashes it.
          enemy.position.x += enemy.knockbackVelocity.x * delta;
          enemy.position.y += enemy.knockbackVelocity.y * delta;
          enemy.knockbackVelocity.x *= KNOCKBACK_DAMPING;
          enemy.knockbackVelocity.y *= KNOCKBACK_DAMPING;
          enemy.flashTimer = Math.max(0, enemy.flashTimer - delta);
          continue;
        }

        const flight = enemy.flightVelocity;
        let isMoving = true;
        if (flight) {
          enemy.position.x += flight.x * delta;
          enemy.position.y += flight.y * delta;
        } else {
          const dx = playerPos.x - enemy.position.x;
          const dy = playerPos.y - enemy.position.y;
          const len = Math.sqrt(dx * dx + dy * dy);

          const ranged = enemy.ranged;
          if (ranged && len <= ranged.range) {
            // In range: stand and shoot instead of walking in.
            isMoving = false;
            enemy.shotCooldown -= delta;
            if (enemy.shotCooldown <= 0 && len > 0) {
              enemy.shotCooldown = ranged.cooldown;
              ctx.fireShot?.(
                enemy.position,
                { x: dx / len, y: dy / len },
                ranged,
              );
            }
          } else {
            isMoving = len > 0.1;
          }
          if (isMoving) {
            const nx = dx / len;
            const ny = dy / len;
            enemy.position.x += nx * enemy.speed * delta;
            enemy.position.y += ny * enemy.speed * delta;
          }
        }

        enemy.position.x += enemy.knockbackVelocity.x * delta;
        enemy.position.y += enemy.knockbackVelocity.y * delta;
        enemy.knockbackVelocity.x *= KNOCKBACK_DAMPING;
        enemy.knockbackVelocity.y *= KNOCKBACK_DAMPING;

        // Flyers pass over the scenery, and a boss ploughs through it.
        if (!flight && !enemy.isBoss) {
          ctx.resolveObstacles?.(
            enemy.position,
            playerPos,
            isMoving ? enemy.speed * delta : 0,
            enemy.detour,
          );
        }

        enemy.flashTimer = Math.max(0, enemy.flashTimer - delta);

        enemy.spriteIndex = getEnemySpriteIndex(
          currentTime,
          enemy.baseSpriteIndex,
          isMoving,
        );

        const distToPlayer = distance(enemy.position, playerPos);
        if (distToPlayer < enemy.hitRadius) {
          // `contactDamage` is per frame at 60 fps; scaling by the real frame
          // time keeps a touch equally painful on a slow or a 120 Hz screen.
          reportContactDamage(enemy.contactDamage * delta * 60);
        }

        if (flight) {
          // A flyer is not culled for distance: it leaves when its time is up,
          // and only once it is off screen. A player walking along with a
          // flock would otherwise see it vanish in mid-air.
          enemy.flightRemaining -= delta;
          const inView =
            viewportBounds !== null &&
            viewportBounds !== undefined &&
            Math.abs(enemy.position.x - playerPos.x) <=
              viewportBounds.halfWidth + FLYER_EXIT_MARGIN &&
            Math.abs(enemy.position.y - playerPos.y) <=
              viewportBounds.halfHeight + FLYER_EXIT_MARGIN;
          if (enemy.flightRemaining <= 0 && !inView) {
            deathEvents.push({
              id: enemy.id,
              typeId: enemy.typeId,
              position: { ...enemy.position },
              xpDrop: enemy.xpDrop,
              isMiniboss: false,
              isBoss: false,
              wasCulled: true,
            });
            toRemove.push(enemy.id);
          }
        } else if (viewportBounds && !enemy.isMiniboss && !enemy.isBoss) {
          // A miniboss is never dropped for being far away: it keeps coming.
          // Anyone else is dropped a little way off screen and comes back at
          // its edge, so the crowd stays around a player who runs.
          const offScreen =
            Math.abs(enemy.position.x - playerPos.x) >
              viewportBounds.halfWidth + VIEWPORT_CONFIG.ENEMY_CULL_MARGIN ||
            Math.abs(enemy.position.y - playerPos.y) >
              viewportBounds.halfHeight + VIEWPORT_CONFIG.ENEMY_CULL_MARGIN;
          if (offScreen || distToPlayer > cullDistance) {
            deathEvents.push({
              id: enemy.id,
              typeId: enemy.typeId,
              position: { ...enemy.position },
              xpDrop: enemy.xpDrop,
              isMiniboss: false,
              isBoss: false,
              wasCulled: true,
            });
            toRemove.push(enemy.id);
          }
        }
      }

      for (const id of toRemove) {
        roster.delete(id);
      }

      return deathEvents;
    },
  };
}

let globalManager: EnemyManager | null = null;

export function getEnemyManager(): EnemyManager {
  return (globalManager ??= createEnemyManager());
}

export function resetEnemyManager(): void {
  if (globalManager) {
    globalManager.clearAll();
  }
}

/**
 * Creates a throttled contact damage reporter for use in EnemyTickContext.
 * Pass the result to tick context's reportContactDamage. `getTime` is the time
 * of the run in seconds, not the wall clock, so that a run played faster than
 * real time hurts the same.
 */
export function createContactDamageReporter(
  takeDamage: (amount: number) => number | void,
  getTime: () => number,
): (amount: number) => void {
  return createThrottledContactDamage(takeDamage, getTime);
}
