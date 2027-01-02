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
  /** …and each of them takes this many times the usual beating. */
  wallHpMultiplier: 3,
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

export const SWARMS: Record<WaveId, SwarmSpawn[]> = {
  [WaveId.TelAviv]: [
    { time: 40, kind: "ring", enemyId: EnemyId.StreetCats, count: 24 },
    { time: 45, kind: "flyby", enemyId: EnemyId.Crows, count: 23 },
    { time: 75, kind: "flyby", enemyId: EnemyId.Crows, count: 28 },
    { time: 100, kind: "flyby", enemyId: EnemyId.Crows, count: 32 },
    { time: 105, kind: "ring", enemyId: EnemyId.StreetCats, count: 32 },
    { time: 130, kind: "flyby", enemyId: EnemyId.Crows, count: 37 },
    { time: 150, kind: "charge", enemyId: EnemyId.ScooterSwarm, count: 12 },
    { time: 160, kind: "flyby", enemyId: EnemyId.Crows, count: 42 },
    { time: 170, kind: "ring", enemyId: EnemyId.Hipster, count: 20 },
    { time: 185, kind: "wall", enemyId: EnemyId.Hipster, count: 1 },
    { time: 190, kind: "flyby", enemyId: EnemyId.Crows, count: 46 },
    { time: 215, kind: "flyby", enemyId: EnemyId.Crows, count: 50 },
    { time: 225, kind: "ring", enemyId: EnemyId.StreetCats, count: 44 },
    { time: 240, kind: "flyby", enemyId: EnemyId.Crows, count: 54 },
    { time: 245, kind: "charge", enemyId: EnemyId.ScooterSwarm, count: 18 },
    { time: 265, kind: "flyby", enemyId: EnemyId.Crows, count: 58 },
    { time: 290, kind: "flyby", enemyId: EnemyId.Crows, count: 62 },
    { time: 295, kind: "ring", enemyId: EnemyId.Hipster, count: 28 },
    { time: 315, kind: "flyby", enemyId: EnemyId.Crows, count: 66 },
    { time: 335, kind: "wall", enemyId: EnemyId.Tourist, count: 1 },
    { time: 340, kind: "flyby", enemyId: EnemyId.Crows, count: 70 },
    { time: 350, kind: "ring", enemyId: EnemyId.StreetCats, count: 56 },
    { time: 365, kind: "flyby", enemyId: EnemyId.Crows, count: 74 },
    { time: 370, kind: "charge", enemyId: EnemyId.ScooterSwarm, count: 24 },
    { time: 390, kind: "flyby", enemyId: EnemyId.Crows, count: 78 },
    { time: 410, kind: "ring", enemyId: EnemyId.Tourist, count: 24 },
    { time: 420, kind: "flyby", enemyId: EnemyId.Crows, count: 83 },
    { time: 440, kind: "flyby", enemyId: EnemyId.Crows, count: 86 },
    // The Kaplan protest: one huge crowd.
    {
      time: 450,
      kind: "ring",
      enemyId: EnemyId.Protester,
      count: 90,
      nameHe: "מחאת קפלן",
    },
    { time: 465, kind: "flyby", enemyId: EnemyId.Crows, count: 90 },
    { time: 470, kind: "ring", enemyId: EnemyId.StreetCats, count: 64 },
    { time: 485, kind: "wall", enemyId: EnemyId.Hipster, count: 2 },
    { time: 495, kind: "flyby", enemyId: EnemyId.Crows, count: 95 },
    { time: 500, kind: "ring", enemyId: EnemyId.Hipster, count: 36 },
    { time: 515, kind: "charge", enemyId: EnemyId.ScooterSwarm, count: 30 },
    { time: 520, kind: "flyby", enemyId: EnemyId.Crows, count: 99 },
    { time: 545, kind: "flyby", enemyId: EnemyId.Crows, count: 103 },
    { time: 560, kind: "ring", enemyId: EnemyId.StreetCats, count: 72 },
    { time: 570, kind: "flyby", enemyId: EnemyId.Crows, count: 107 },
    { time: 590, kind: "flyby", enemyId: EnemyId.Crows, count: 110 },
  ],
};
