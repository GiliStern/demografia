import { runStats } from "./runStats";
import { useSettingsStore } from "@/store/settingsStore";
/**
 * GameplayContext - Explicit, injectable facade for simulation systems.
 * Replaces ad-hoc multi-store access with a single abstraction.
 * Use getGameplayContext() in production; setGameplayContext() for tests.
 */

import { getEnemyShotManager } from "./enemyShotManager";
import { WALKER_RADIUS } from "@/data/config/obstacles";
import { getObstacleField } from "./obstacleField";
import type {
  CentralizedProjectile,
  FloorPickupPayload,
  ViewportBounds,
} from "@/types";
import type { PlayerStats } from "@/types";
import type { EnemyPositionMap } from "@/utils/game/waveUtils";
import type { TickContext } from "./projectileManager";
import type { EnemyTickContext } from "./enemyManager";
import {
  resolveXpOrbAttractionRange,
  type XpOrbTickContext,
} from "./xpOrbManager";
import { getFloatingDamageManager } from "./floatingDamageManager";
import { useGameStore } from "@/store/gameStore";
import { usePlayerStore } from "@/store/playerStore";
import { useSessionStore } from "@/store/sessionStore";
import { useWeaponsStore } from "@/store/weaponsStore";
import { getEnemyManager } from "./enemyManager";
import { getMeterManager } from "./meterManager";
import { resolveMeterDrop } from "@/data/config/meterDrops";
import { FLOOR_PICKUPS } from "@/data/config/floorPickups";
import { generatePrefixedId } from "@/utils/common/idGenerator";
import { createContactDamageReporter } from "./enemyManager";
import { getCullDistance } from "@/utils/rendering/viewportBounds";
import { VIEWPORT_CONFIG } from "@/data/config/viewportConfig";
import { playSfx } from "@/utils/assets/audioManager";
import { sfx } from "@/assets/assetPaths";

export interface GameplayContext {
  /** Read APIs */
  getPlayerPosition(): { x: number; y: number };
  getPlayerDirection(): { x: number; y: number };
  getEffectivePlayerStats(): PlayerStats;
  getWeaponStats(weaponId: string): import("@/types").WeaponStats;
  getEnemyPositions(): EnemyPositionMap;
  getViewportBounds(): ViewportBounds | null;
  getCullDistance(): number;
  getSessionState(): { isRunning: boolean; isPaused: boolean };

  /** Command APIs */
  addProjectiles(projectiles: CentralizedProjectile[]): void;
  applyDamageToEnemy(id: string, damage: number): void;
  reportContactDamage(amount: number): void;

  /** Build tick contexts for managers */
  getProjectileTickContext(): TickContext;
  getEnemyTickContext(): EnemyTickContext;
  getXpOrbTickContext(): XpOrbTickContext;
}

function createDefaultGameplayContext(): GameplayContext {
  const contactReporter = createContactDamageReporter(
    (amount) => usePlayerStore.getState().takeDamage(amount),
    () => useSessionStore.getState().runTimer,
  );

  // Built once: these are requested every frame (and once per orbiting body).
  const projectileTickContext: TickContext = {
    getEnemyPositions: () =>
      getEnemyManager().getEnemyPositions() as EnemyPositionMap,
    getMeterPositions: () => getMeterManager().getMeterPositions(),
    getViewportBounds: () => useGameStore.getState().viewportBounds,
    getPlayerPosition: () => usePlayerStore.getState().playerPosition,
    applyEnemyHit: ({ enemyId, damage, knockback, hitDir, weaponId }) => {
      const enemies = getEnemyManager();
      // A dying enemy takes no more hits: no damage number and no sound either.
      if (!enemies.applyHit(enemyId, damage, knockback, hitDir, weaponId)) {
        return;
      }
      if (weaponId) runStats.recordDamage(weaponId, damage);
      const position = enemies.getEnemy(enemyId)?.position;
      if (position && useSettingsStore.getState().damageNumbers) {
        getFloatingDamageManager().add(position.x, position.y, damage);
      }
      playSfx(sfx.hit);
    },
    isEnemyAlive: (enemyId) => getEnemyManager().isAlive(enemyId),
    onMeterHit: (meterId) => {
      const position = getMeterManager().destroyMeter(meterId);
      if (!position) return;
      runStats.recordMeterBroken();

      const playerLevel = useSessionStore.getState().level;
      const luck = usePlayerStore.getState().getEffectivePlayerStats().luck;
      const pickupId = resolveMeterDrop(playerLevel, luck);
      const pickup = FLOOR_PICKUPS[pickupId];
      if (!pickup) return;

      const payload: FloorPickupPayload | undefined =
        pickup.goldAmount != null
          ? { goldAmount: pickup.goldAmount }
          : undefined;

      useGameStore.getState().addFloorPickup({
        id: generatePrefixedId("pickup"),
        position,
        pickupId,
        ...(payload && { payload }),
      });
    },
  };

  const enemyTickContext: EnemyTickContext = {
    getPlayerPosition: () => usePlayerStore.getState().playerPosition,
    getViewportBounds: () => useGameStore.getState().viewportBounds,
    getCullDistance: () => {
      const bounds = useGameStore.getState().viewportBounds;
      return bounds
        ? getCullDistance(bounds, VIEWPORT_CONFIG.ENEMY_CULL_MULTIPLIER)
        : 9999;
    },
    reportContactDamage: contactReporter,
    fireShot: (from, direction, attack) => {
      getEnemyShotManager().add({
        x: from.x,
        y: from.y,
        vx: direction.x * attack.shotSpeed,
        vy: direction.y * attack.shotSpeed,
        radius: attack.shotRadius,
        damage: attack.shotDamage,
        remaining: attack.shotLifetime,
      });
    },
    isFrozen: () => {
      const { runTimer, freezeEndTime } = useSessionStore.getState();
      return runTimer < freezeEndTime;
    },
    resolveObstacles: (position, toward, step, detour) => {
      getObstacleField().walkAround(
        position,
        WALKER_RADIUS,
        toward,
        step,
        detour,
      );
    },
  };

  const xpOrbTickContext: XpOrbTickContext = {
    getPlayerPosition: () => usePlayerStore.getState().playerPosition,
    getAttractionRange: () => {
      const { runTimer, magnetPulseEndTime } = useSessionStore.getState();
      return resolveXpOrbAttractionRange({
        runTimer,
        magnetPulseEndTime,
        magnet: usePlayerStore.getState().getEffectivePlayerStats().magnet,
      });
    },
    collectXp: (xpValue) => useSessionStore.getState().addXp(xpValue),
  };

  return {
    getPlayerPosition: () => usePlayerStore.getState().playerPosition,
    getPlayerDirection: () => usePlayerStore.getState().playerDirection,
    getEffectivePlayerStats: () =>
      usePlayerStore.getState().getEffectivePlayerStats(),
    getWeaponStats: (weaponId) =>
      useWeaponsStore
        .getState()
        .getWeaponStats(weaponId as import("@/types").WeaponId),
    getEnemyPositions: () =>
      getEnemyManager().getEnemyPositions() as EnemyPositionMap,
    getViewportBounds: () => useGameStore.getState().viewportBounds,
    getCullDistance: () => {
      const bounds = useGameStore.getState().viewportBounds;
      return bounds
        ? getCullDistance(bounds, VIEWPORT_CONFIG.ENEMY_CULL_MULTIPLIER)
        : 9999;
    },
    getSessionState: () => ({
      isRunning: useSessionStore.getState().isRunning,
      isPaused: useSessionStore.getState().isPaused,
    }),

    addProjectiles: (projectiles) =>
      useGameStore.getState().addProjectiles(projectiles),
    applyDamageToEnemy: (id, damage) =>
      getEnemyManager().applyDamage(id, damage),
    reportContactDamage: contactReporter,

    getProjectileTickContext: () => projectileTickContext,
    getEnemyTickContext: () => enemyTickContext,
    getXpOrbTickContext: () => xpOrbTickContext,
  };
}

let _context: GameplayContext | null = null;

export function getGameplayContext(): GameplayContext {
  _context ??= createDefaultGameplayContext();
  return _context;
}

export function setGameplayContext(ctx: GameplayContext | null): void {
  _context = ctx;
}

/**
 * Resets the gameplay context so the next getGameplayContext() creates a fresh
 * instance. Call when starting a new game to clear internal state (e.g. contact
 * damage throttle) that would otherwise carry over from the previous session.
 */
export function resetGameplayContext(): void {
  _context = null;
}
