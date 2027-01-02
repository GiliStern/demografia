import { describe, expect, it } from "vitest";
import { EnemyId } from "@/types";
import type { SwarmSpawn } from "@/data/config/swarms";
import { getDueSwarms, planFlyby, planRingSwarm } from "./swarm";

const schedule: SwarmSpawn[] = [
  { time: 10, kind: "ring", enemyId: EnemyId.StreetCats, count: 5 },
  { time: 20, kind: "flyby", enemyId: EnemyId.Crows, count: 8 },
];
const screen = { halfWidth: 10, halfHeight: 6 };
/** Deterministic stand-in for Math.random. */
const sequence = (values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length] ?? 0;
};

describe("getDueSwarms", () => {
  it("returns each listed swarm once, when its time is crossed", () => {
    expect(getDueSwarms(schedule, 0, 9.9)).toEqual([]);
    expect(getDueSwarms(schedule, 9.9, 10)).toEqual([schedule[0]]);
    expect(getDueSwarms(schedule, 10, 19)).toEqual([]);
    expect(getDueSwarms(schedule, 19, 21)).toEqual([schedule[1]]);
  });

  it("keeps sending swarms after the list ends", () => {
    expect(getDueSwarms(schedule, 21, 49, 30)).toEqual([]);
    const first = getDueSwarms(schedule, 49, 50.1, 30);
    expect(first).toHaveLength(1);
    expect(first[0]?.time).toBe(50);
    expect(getDueSwarms(schedule, 50.1, 79, 30)).toEqual([]);
    expect(getDueSwarms(schedule, 79, 80, 30)[0]?.time).toBe(80);
    // The endless swarms alternate between the listed ones.
    expect(getDueSwarms(schedule, 49, 50, 30)[0]?.kind).not.toBe(
      getDueSwarms(schedule, 79, 80, 30)[0]?.kind,
    );
  });

  it("does nothing for an empty schedule", () => {
    expect(getDueSwarms([], 0, 1000)).toEqual([]);
  });
});

describe("planRingSwarm", () => {
  it("surrounds the player just outside the screen", () => {
    const player = { x: 100, y: -50 };
    const points = planRingSwarm(player, screen, 16, sequence([0.25, 0.5]));
    expect(points).toHaveLength(16);
    for (const point of points) {
      const dx = Math.abs(point.x - player.x);
      const dy = Math.abs(point.y - player.y);
      expect(dx > screen.halfWidth || dy > screen.halfHeight).toBe(true);
      expect(Math.hypot(dx, dy)).toBeLessThan(20);
    }
    // Enemies come from all four sides.
    expect(points.some((p) => p.x > player.x + screen.halfWidth)).toBe(true);
    expect(points.some((p) => p.x < player.x - screen.halfWidth)).toBe(true);
    expect(points.some((p) => p.y > player.y + screen.halfHeight)).toBe(true);
    expect(points.some((p) => p.y < player.y - screen.halfHeight)).toBe(true);
  });
});

describe("planFlyby", () => {
  it("starts the flock off-screen and flies it across the player", () => {
    const player = { x: 5, y: 5 };
    const plan = planFlyby(player, screen, 12, 6, sequence([0.2, 0.5, 0.5]));
    expect(plan.positions).toHaveLength(12);
    expect(Math.hypot(plan.velocity.x, plan.velocity.y)).toBeCloseTo(6);
    // random 0.2 < 0.5: the flock comes from the left and flies right.
    expect(plan.velocity.x).toBeGreaterThan(0);
    for (const start of plan.positions) {
      expect(start.x).toBeLessThan(player.x - screen.halfWidth);
      // By the end of its lifetime the bird is past the far edge.
      const endX = start.x + plan.velocity.x * plan.lifetime;
      expect(endX).toBeGreaterThan(player.x + screen.halfWidth);
    }
  });
});
