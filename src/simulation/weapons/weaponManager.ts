/**
 * Runs every weapon the player holds, once per frame, outside React.
 * Each weapon id gets one system chosen by its pattern; the React side only
 * draws what the systems expose (see components/weapons).
 */
import type { WeaponId } from "@/types";
import {
  WEAPON_PATTERNS,
  type WeaponPattern,
} from "@/data/config/weaponPatterns";
import { getWeapon } from "@/data/config/weaponsNormalized";
import { buildWeaponRuntime } from "@/utils/weapons/weaponLifecycle";
import type { GameplayContext } from "../gameplayContext";
import { createAuraSystem } from "./auraSystem";
import { createColumnSystem } from "./columnSystem";
import { createMeleeSlashSystem } from "./meleeSlashSystem";
import { createOrbitSystem } from "./orbitSystem";
import { createProjectileSystem } from "./projectileSystem";
import type { WeaponSystem } from "./types";

const SYSTEM_FACTORIES: Record<WeaponPattern, () => WeaponSystem> = {
  projectile_directional: () =>
    createProjectileSystem({ targeting: "playerDirection", stagger: true }),
  projectile_closest: () =>
    createProjectileSystem({ targeting: "nearestEnemy", stagger: true }),
  projectile_bounce: () =>
    createProjectileSystem({
      targeting: "randomDirection",
      behaviorType: "bounce",
    }),
  projectile_arc: () =>
    createProjectileSystem({ targeting: "arc", behaviorType: "arc" }),
  projectile_radial: () => createProjectileSystem({ targeting: "radial" }),
  orbital: createOrbitSystem,
  melee_slash: createMeleeSlashSystem,
  aura: createAuraSystem,
  column: createColumnSystem,
};

export interface WeaponManager {
  /** Advance every active weapon by one frame. */
  tick(
    delta: number,
    clockTime: number,
    activeWeapons: readonly WeaponId[],
    ctx: GameplayContext,
  ): void;
  getSystem<K extends WeaponSystem["kind"]>(
    weaponId: WeaponId,
    kind: K,
  ): Extract<WeaponSystem, { kind: K }> | undefined;
  reset(): void;
}

export const createWeaponManager = (): WeaponManager => {
  const systems = new Map<WeaponId, WeaponSystem>();
  let time = 0;

  return {
    tick(delta, clockTime, activeWeapons, ctx) {
      time += delta;

      // Weapons the player no longer holds (e.g. replaced by an evolution).
      for (const weaponId of systems.keys()) {
        if (!activeWeapons.includes(weaponId)) systems.delete(weaponId);
      }

      const playerStats = ctx.getEffectivePlayerStats();
      for (const weaponId of activeWeapons) {
        const weapon = getWeapon(weaponId);
        if (!weapon) continue;

        let system = systems.get(weaponId);
        if (!system) {
          system = SYSTEM_FACTORIES[WEAPON_PATTERNS[weaponId]]();
          systems.set(weaponId, system);
        }

        const stats = ctx.getWeaponStats(weaponId);
        system.update({
          weaponId,
          weapon,
          stats,
          playerStats,
          runtime: buildWeaponRuntime(
            stats,
            playerStats,
            weapon.stageDamage?.[ctx.getStageId()],
          ),
          time,
          delta,
          clockTime,
          ctx,
        });
      }
    },
    getSystem(weaponId, kind) {
      const system = systems.get(weaponId);
      return system?.kind === kind
        ? (system as Extract<WeaponSystem, { kind: typeof kind }>)
        : undefined;
    },
    reset() {
      systems.clear();
      time = 0;
    },
  };
};

let manager: WeaponManager | null = null;

export const getWeaponManager = (): WeaponManager => {
  manager ??= createWeaponManager();
  return manager;
};

export const resetWeaponManager = (): void => {
  manager?.reset();
};
