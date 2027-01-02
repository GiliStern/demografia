import { EnemyId } from "@/types";
import { WaveId } from "./waves";

/**
 * What a boss does on top of walking at the player.
 *
 * - `charge`: stops, flashes for `windup` seconds, then rushes for `duration`.
 * - `barrage`: marks `count` spots around the player; after `delay` seconds
 *   each one explodes and hurts whoever is still standing in it.
 */
export type BossAbility =
  | {
      kind: "charge";
      cooldown: number;
      windup: number;
      duration: number;
      speedMultiplier: number;
    }
  | {
      kind: "barrage";
      cooldown: number;
      count: number;
      /** How far from the player the extra spots may land. */
      spread: number;
      radius: number;
      delay: number;
      damage: number;
    };

export interface BossSpawn {
  /** Run time in seconds at which the boss walks in. */
  time: number;
  enemyId: EnemyId;
  nameHe: string;
  /** Body radius for weapon hits and contact damage, in world units. */
  hitRadius: number;
  ability: BossAbility;
  /** Beating the final boss wins the stage. */
  isFinal?: boolean;
}

export const BOSSES: Record<WaveId, BossSpawn[]> = {
  [WaveId.TelAviv]: [
    {
      time: 300,
      enemyId: EnemyId.LightRail,
      nameHe: "עבודות הרכבת הקלה",
      hitRadius: 1.6,
      ability: {
        kind: "charge",
        cooldown: 6,
        windup: 0.9,
        duration: 1.3,
        speedMultiplier: 4.5,
      },
    },
    {
      time: 600,
      enemyId: EnemyId.Iran,
      nameHe: "איראן",
      hitRadius: 1.5,
      isFinal: true,
      ability: {
        kind: "barrage",
        cooldown: 4.5,
        count: 6,
        spread: 5,
        radius: 1.5,
        delay: 1.3,
        damage: 25,
      },
    },
  ],
};
