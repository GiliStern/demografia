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
