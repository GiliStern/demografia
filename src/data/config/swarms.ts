import { EnemyId } from "@/types";
import { WaveId } from "./waves";

/**
 * A swarm is a burst of enemies that arrives all at once, on top of the
 * regular wave spawns and ignoring their caps.
 *
 * - `ring`: the enemies close in on the player from every side.
 * - `flyby`: a flock crosses the screen in a straight line, over obstacles,
 *   without chasing the player, and leaves. Flocks come often and without a
 *   warning: they are part of the street, not an event.
 * - `wall`: two lines of tough enemies close in from opposite sides of the
 *   screen and march across it. `count` is how many lines thick each is.
 * - `charge`: a tight column rushes across the screen from one side, straight
 *   through where the player stands.
 */
export type SwarmKind = "ring" | "flyby" | "wall" | "charge";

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
  flybySpread: 0.4,
  /** How far behind the leaders the last birds trail, in world units. */
  flybyDepth: 4,
  /** The flock aims at the player, give or take this many world units. */
  flybyAimJitter: 2,
  /** How far outside the screen edge a wall forms. */
  wallMargin: 1.5,
  /** Gap between neighbours in a wall; under a body's width, so it blocks. */
  wallSpacing: 1.1,
  /** Distance between the lines of a wall more than one line thick. */
  wallLayerGap: 1.2,
  /** A wall walks slower than its enemies normally do… */
  wallSpeedMultiplier: 0.55,
  /** …and each of them has this much HP for every level of the player. */
  wallHpPerLevel: 30,
  /** How many enemies ride side by side in a charge. */
  chargeLanes: 3,
  /** Gap between the lanes, and between one rank and the next. */
  chargeLaneGap: 1,
  chargeRankGap: 1.3,
  /** A charge is this many times faster than its enemies normally are. */
  chargeSpeedMultiplier: 2.2,
  /** How far outside the screen edge a charge starts. */
  chargeMargin: 2,
} as const;

/** When a stage's list runs out, swarms keep coming at this interval. */
export const ENDLESS_SWARM_INTERVAL = 30;

/**
 * As in Mad Forest, nothing happens before 2:00. After that flocks of crows
 * are the running event, in bursts; a wall comes with each boss, and the
 * protest is the one big set piece.
 */
export const SWARMS: Record<WaveId, SwarmSpawn[]> = {
  [WaveId.TelAviv]: [
    { time: 120, kind: "flyby", enemyId: EnemyId.Crows, count: 24 },
    { time: 125, kind: "flyby", enemyId: EnemyId.Crows, count: 24 },
    { time: 210, kind: "flyby", enemyId: EnemyId.Crows, count: 30 },
    { time: 270, kind: "flyby", enemyId: EnemyId.Crows, count: 36 },
    { time: 310, kind: "wall", enemyId: EnemyId.Tourist, count: 1 },
    { time: 390, kind: "flyby", enemyId: EnemyId.Crows, count: 44 },
    { time: 430, kind: "flyby", enemyId: EnemyId.Crows, count: 50 },
    { time: 435, kind: "flyby", enemyId: EnemyId.Crows, count: 50 },
    { time: 440, kind: "flyby", enemyId: EnemyId.Crows, count: 50 },
    { time: 455, kind: "charge", enemyId: EnemyId.ScooterSwarm, count: 18 },
    // The Kaplan protest: one huge crowd.
    {
      time: 480,
      kind: "ring",
      enemyId: EnemyId.Protester,
      count: 70,
      nameHe: "מחאת קפלן",
    },
    { time: 510, kind: "flyby", enemyId: EnemyId.Crows, count: 60 },
    { time: 555, kind: "flyby", enemyId: EnemyId.Crows, count: 70 },
    { time: 570, kind: "flyby", enemyId: EnemyId.Crows, count: 70 },
    { time: 610, kind: "wall", enemyId: EnemyId.Tourist, count: 1 },
  ],
};
