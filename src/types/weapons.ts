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
}

