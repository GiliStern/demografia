import type { PlayerStats, WeaponId, WeaponStats } from "@/types";
import type { WeaponDefinitionRuntime } from "@/data/normalizeConfig";
import type { WeaponRuntime } from "@/utils/weapons/weaponLifecycle";
import type { Vec2 } from "@/utils/weapons/weaponMath";
import type { GameplayContext } from "../gameplayContext";
import type { ScheduledSlash } from "@/utils/weapons/meleeSlash";

/** Everything a weapon system may read or do during one tick. */
export interface WeaponTickEnv {
  weaponId: WeaponId;
  weapon: WeaponDefinitionRuntime;
  /** Weapon stats at the current level, before player multipliers. */
  stats: WeaponStats;
  playerStats: PlayerStats;
  /** Stats with the player's multipliers applied. */
  runtime: WeaponRuntime;
  /** Seconds of play since the run started; stops while paused. */
  time: number;
  delta: number;
  /** The render clock, which projectiles are aged against. */
  clockTime: number;
  ctx: GameplayContext;
}

export interface ActiveSlash extends ScheduledSlash {
  id: string;
  /** Size multiplier at the moment of the swing. */
  area: number;
  startedAt: number;
}

export interface Orbiter extends Vec2 {
  id: string;
}

interface SystemBase {
  update(env: WeaponTickEnv): void;
}

export interface ProjectileWeaponSystem extends SystemBase {
  kind: "projectile";
}

export interface MeleeSlashSystem extends SystemBase {
  kind: "melee_slash";
  /** Swings still on screen, for drawing. */
  slashes: ActiveSlash[];
  time: number;
}

export interface AuraSystem extends SystemBase {
  kind: "aura";
  /** Current hit radius in world units, for drawing. */
  radius: number;
}

export interface OrbitSystem extends SystemBase {
  kind: "orbital";
  /** World positions of the orbiters, for drawing. */
  orbiters: Orbiter[];
}

export interface ColumnSystem extends SystemBase {
  kind: "column";
  /** Half the width of the wave in world units; 0 between songs. */
  halfWidth: number;
  /** How far into the song, 0 to 1, for drawing. */
  progress: number;
}

export type WeaponSystem =
  | ProjectileWeaponSystem
  | MeleeSlashSystem
  | AuraSystem
  | ColumnSystem
  | OrbitSystem;
