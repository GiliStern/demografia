import { EnemyId } from "@/types";
import { WaveId } from "./waves";

export interface MinibossSpawn {
  /** Run time in seconds at which the miniboss walks in. */
  time: number;
  enemyId: EnemyId;
}

/**
 * A miniboss is a regular enemy, bigger and much tougher, drawn with a blue
 * outline. It drops a chest when it dies.
 */
export const MINIBOSS_TUNING = {
  /** HP multiplier at the start of a run… */
  hpMultiplier: 20,
  /** …growing by this much for every minute played. */
  hpMultiplierPerMinute: 8,
  damageMultiplier: 2,
  speedMultiplier: 0.85,
  /**
   * A miniboss is never faster than this, however fast the enemy it is made
   * from: it has to be possible to walk away from it (the player moves at 3).
   */
  maxSpeed: 2.2,
  scaleMultiplier: 1.5,
  xpMultiplier: 5,
  /** Added to the enemy's own resistance; 1 means it cannot be pushed. */
  knockbackResistanceBonus: 0.7,
} as const;

export const MINIBOSSES: Record<WaveId, MinibossSpawn[]> = {
  [WaveId.TelAviv]: [
    // Apart from the bosses of 5:00 and 10:00, so that two never meet.
    { time: 150, enemyId: EnemyId.Hipster },
    { time: 420, enemyId: EnemyId.ScooterSwarm },
    { time: 540, enemyId: EnemyId.Tourist },
  ],
};
