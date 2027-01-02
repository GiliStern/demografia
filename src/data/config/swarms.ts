import { EnemyId } from "@/types";
import { WaveId } from "./waves";

/**
 * A swarm is a burst of enemies that arrives all at once, on top of the
 * regular wave spawns and ignoring their caps.
 *
 * - `ring`: the enemies close in on the player from every side.
 * - `flyby`: a flock crosses the screen in a straight line, over obstacles,
 *   without chasing the player, and leaves.
 */
export type SwarmKind = "ring" | "flyby";

export interface SwarmSpawn {
  /** Run time in seconds at which the swarm arrives. */
  time: number;
  kind: SwarmKind;
  enemyId: EnemyId;
  count: number;
  /** Named in the warning instead of the enemy, for a one-off event. */
  nameHe?: string;
}

export const SWARM_TUNING = {
  /** How far outside the screen edge a ring forms, in world units. */
  ringMargin: 1.5,
  /** Random spread of each ring enemy along its ray, so the ring looks alive. */
  ringJitter: 1.2,
  /** How far outside the screen edge a flock starts. */
  flybyMargin: 2,
  /** Flock size across its flight path, as a share of the screen. */
  flybySpread: 0.7,
  /** How far behind the leaders the last birds trail, in world units. */
  flybyDepth: 6,
  /** The flock aims at the player, give or take this many world units. */
  flybyAimJitter: 2,
} as const;

/** When a stage's list runs out, swarms keep coming at this interval. */
export const ENDLESS_SWARM_INTERVAL = 30;

export const SWARMS: Record<WaveId, SwarmSpawn[]> = {
  [WaveId.TelAviv]: [
    { time: 40, kind: "ring", enemyId: EnemyId.StreetCats, count: 24 },
    { time: 75, kind: "flyby", enemyId: EnemyId.Crows, count: 18 },
    { time: 105, kind: "ring", enemyId: EnemyId.StreetCats, count: 32 },
    { time: 135, kind: "flyby", enemyId: EnemyId.Crows, count: 24 },
    { time: 170, kind: "ring", enemyId: EnemyId.Hipster, count: 20 },
    { time: 200, kind: "flyby", enemyId: EnemyId.Crows, count: 30 },
    { time: 225, kind: "ring", enemyId: EnemyId.StreetCats, count: 44 },
    { time: 265, kind: "flyby", enemyId: EnemyId.Crows, count: 36 },
    { time: 295, kind: "ring", enemyId: EnemyId.Hipster, count: 28 },
    { time: 320, kind: "flyby", enemyId: EnemyId.Crows, count: 40 },
    { time: 350, kind: "ring", enemyId: EnemyId.StreetCats, count: 56 },
    { time: 385, kind: "flyby", enemyId: EnemyId.Crows, count: 44 },
    { time: 410, kind: "ring", enemyId: EnemyId.Tourist, count: 24 },
    // The Kaplan protest: one huge crowd.
    {
      time: 450,
      kind: "ring",
      enemyId: EnemyId.Protester,
      count: 90,
      nameHe: "מחאת קפלן",
    },
    { time: 470, kind: "ring", enemyId: EnemyId.StreetCats, count: 64 },
    { time: 500, kind: "ring", enemyId: EnemyId.Hipster, count: 36 },
    { time: 530, kind: "flyby", enemyId: EnemyId.Crows, count: 56 },
    { time: 560, kind: "ring", enemyId: EnemyId.StreetCats, count: 72 },
    { time: 585, kind: "flyby", enemyId: EnemyId.Crows, count: 60 },
  ],
};
