/**
 * Weapon-specific types.
 */

import type {
  PassiveId,
  WeaponData,
  WeaponId,
  WeaponStats,
} from "./domain";

export interface WeaponStatDelta {
  add?: Partial<WeaponStats>;
  mult?: Partial<WeaponStats>;
}

export interface WeaponLevel {
  level: number;
  description: string;
  statChanges?: WeaponStatDelta;
}

export interface WeaponEvolution {
  passiveRequired: PassiveId;
  evolvesTo: WeaponId;
}

export interface WeaponDefinition extends WeaponData {
  maxLevel?: number;
  levels?: WeaponLevel[];
  evolution?: WeaponEvolution;
  shouldSpin: boolean;
  /**
   * Damage multiplier on certain stages, by the stage's id (see stages.ts).
   * An id rather than a WaveId, so a stage still being built can be named.
   */
  stageDamage?: Record<string, number>;
}

