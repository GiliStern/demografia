import {
  ENDLESS_SWARM_INTERVAL,
  SWARM_TUNING,
  type SwarmSpawn,
} from "@/data/config/swarms";
import type { ViewportBounds } from "@/types";

interface Point {
  x: number;
  y: number;
}

type ScreenSize = Pick<ViewportBounds, "halfWidth" | "halfHeight">;

/**
 * The swarms whose time came in the window (previousTime, now]. After the
 * last listed swarm, the final few keep repeating so a long run stays busy.
 */
export const getDueSwarms = (
  schedule: readonly SwarmSpawn[],
  previousTime: number,
  now: number,
  endlessInterval = ENDLESS_SWARM_INTERVAL,
): SwarmSpawn[] => {
  const due = schedule.filter(
    (swarm) => swarm.time > previousTime && swarm.time <= now,
  );
  const last = schedule[schedule.length - 1];
  if (!last || now <= last.time) return due;

  // Endless phase: one swarm per interval, cycling through the last four.
  const tail = schedule.slice(-4);
  const firstIndex =
    Math.floor(Math.max(previousTime - last.time, 0) / endlessInterval) + 1;
  const lastIndex = Math.floor((now - last.time) / endlessInterval);
  for (let index = firstIndex; index <= lastIndex; index++) {
    const template = tail[(index - 1) % tail.length];
    if (!template) continue;
    due.push({ ...template, time: last.time + index * endlessInterval });
  }
  return due;
};

/**
 * Spawn points for a ring swarm: evenly spread around the player, just
 * outside the screen, so the enemies close in from every side together.
 */
export const planRingSwarm = (
  player: Point,
  screen: ScreenSize,
  count: number,
  random: () => number = Math.random,
  tuning: typeof SWARM_TUNING = SWARM_TUNING,
): Point[] => {
  const points: Point[] = [];
  const offset = random() * Math.PI * 2;
  for (let i = 0; i < count; i++) {
    const angle = offset + (i / count) * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    // Distance along this ray to the edge of the screen rectangle.
    const toEdge = Math.min(
      screen.halfWidth / Math.max(Math.abs(cos), 1e-6),
      screen.halfHeight / Math.max(Math.abs(sin), 1e-6),
    );
    const distance =
      toEdge + tuning.ringMargin + random() * tuning.ringJitter;
    points.push({
      x: player.x + cos * distance,
      y: player.y + sin * distance,
    });
  }
  return points;
};

export interface FlybyPlan {
  positions: Point[];
  /** Every bird flies at this velocity; it never turns. */
  velocity: Point;
  /** Seconds until the whole flock has left the far side of the screen. */
  lifetime: number;
}

/**
 * A flock that starts outside one side of the screen and crosses it in a
 * straight line through (roughly) the player's position.
 */
export const planFlyby = (
  player: Point,
  screen: ScreenSize,
  count: number,
  speed: number,
  random: () => number = Math.random,
  tuning: typeof SWARM_TUNING = SWARM_TUNING,
): FlybyPlan => {
  // Mostly sideways, so the flock reads as crossing the screen.
  const fromLeft = random() < 0.5;
  const tilt = (random() - 0.5) * 0.7;
  const direction = {
    x: (fromLeft ? 1 : -1) * Math.cos(tilt),
    y: Math.sin(tilt),
  };
  const across = { x: -direction.y, y: direction.x };

  const reach =
    Math.hypot(screen.halfWidth, screen.halfHeight) + tuning.flybyMargin;
  const aim = {
    x: player.x + (random() - 0.5) * 2 * tuning.flybyAimJitter,
    y: player.y + (random() - 0.5) * 2 * tuning.flybyAimJitter,
  };
  const spread = screen.halfHeight * tuning.flybySpread;

  const positions: Point[] = [];
  for (let i = 0; i < count; i++) {
    const side = (random() - 0.5) * 2 * spread;
    const back = reach + random() * tuning.flybyDepth;
    positions.push({
      x: aim.x - direction.x * back + across.x * side,
      y: aim.y - direction.y * back + across.y * side,
    });
  }

  const safeSpeed = Math.max(speed, 0.1);
  return {
    positions,
    velocity: { x: direction.x * safeSpeed, y: direction.y * safeSpeed },
    lifetime: (reach * 2 + tuning.flybyDepth) / safeSpeed,
  };
};

export interface MarchPlan {
  /** Each enemy's start and the straight line it walks; it never turns. */
  units: { position: Point; velocity: Point }[];
  /** Seconds until the whole formation has left the far side of the screen. */
  lifetime: number;
}

/**
 * Two lines of enemies, one outside each of two opposite screen edges, that
 * march toward each other across the whole screen. The lines are long enough
 * to cover the edge and tight enough that nobody walks between two of them:
 * the way out is the other axis, or through.
 */
export const planWall = (
  player: Point,
  screen: ScreenSize,
  layers: number,
  speed: number,
  random: () => number = Math.random,
  tuning: typeof SWARM_TUNING = SWARM_TUNING,
): MarchPlan => {
  // Either the walls come from left and right, or from top and bottom.
  const horizontal = random() < 0.5;
  const reach =
    (horizontal ? screen.halfWidth : screen.halfHeight) + tuning.wallMargin;
  const halfSpan =
    (horizontal ? screen.halfHeight : screen.halfWidth) + tuning.wallMargin;
  const perLine = Math.ceil((halfSpan * 2) / tuning.wallSpacing) + 1;
  const walkSpeed = Math.max(speed * tuning.wallSpeedMultiplier, 0.1);
  const depth = (Math.max(1, layers) - 1) * tuning.wallLayerGap;

  const units: MarchPlan["units"] = [];
  for (const side of [-1, 1]) {
    for (let layer = 0; layer < Math.max(1, layers); layer++) {
      const along = side * (reach + layer * tuning.wallLayerGap);
      for (let i = 0; i < perLine; i++) {
        const across = -halfSpan + i * tuning.wallSpacing;
        units.push({
          position: horizontal
            ? { x: player.x + along, y: player.y + across }
            : { x: player.x + across, y: player.y + along },
          velocity: horizontal
            ? { x: -side * walkSpeed, y: 0 }
            : { x: 0, y: -side * walkSpeed },
        });
      }
    }
  }
  return { units, lifetime: (reach * 2 + depth) / walkSpeed };
};

/**
 * A column that starts outside one side of the screen and rushes straight
 * across it, a few abreast, through where the player stands right now.
 */
export const planCharge = (
  player: Point,
  screen: ScreenSize,
  count: number,
  speed: number,
  random: () => number = Math.random,
  tuning: typeof SWARM_TUNING = SWARM_TUNING,
): MarchPlan => {
  const direction = random() < 0.5 ? 1 : -1;
  const reach = screen.halfWidth + tuning.chargeMargin;
  const rushSpeed = Math.max(speed * tuning.chargeSpeedMultiplier, 0.1);
  const lanes = Math.max(1, tuning.chargeLanes);
  const ranks = Math.ceil(count / lanes);

  const units: MarchPlan["units"] = [];
  for (let i = 0; i < count; i++) {
    const lane = i % lanes;
    const rank = Math.floor(i / lanes);
    units.push({
      position: {
        x: player.x - direction * (reach + rank * tuning.chargeRankGap),
        y: player.y + (lane - (lanes - 1) / 2) * tuning.chargeLaneGap,
      },
      velocity: { x: direction * rushSpeed, y: 0 },
    });
  }
  return {
    units,
    lifetime: (reach * 2 + ranks * tuning.chargeRankGap) / rushSpeed,
  };
};
