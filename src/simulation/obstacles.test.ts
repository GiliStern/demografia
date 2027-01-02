import { describe, expect, it } from "vitest";
import { OBSTACLE_FORMATIONS, TEL_AVIV_OBSTACLES } from "@/data/config/obstacles";
import {
  createDetour,
  createObstacleField,
  type Obstacle,
  type ObstacleFieldConfig,
} from "./obstacles";

const CONFIG: ObstacleFieldConfig = {
  cellSize: 8,
  density: 0.5,
  clearRadius: 5,
  seed: 7,
  kinds: [
    { radius: 0.5, weight: 3 },
    { radius: 1.2, weight: 1 },
  ],
};

const collect = (config = CONFIG, half = 400): Obstacle[] => {
  const found: Obstacle[] = [];
  createObstacleField(config).forEachInRect(-half, -half, half, half, (o) =>
    found.push(o),
  );
  return found;
};

describe("obstacle field layout", () => {
  it("is the same every time for the same seed", () => {
    expect(collect()).toEqual(collect());
  });

  it("changes with the seed", () => {
    expect(collect()).not.toEqual(collect({ ...CONFIG, seed: 8 }));
  });

  it("fills roughly `density` of the cells and uses every kind by weight", () => {
    const obstacles = collect();
    const cells = 100 * 100;
    expect(obstacles.length / cells).toBeGreaterThan(0.45);
    expect(obstacles.length / cells).toBeLessThan(0.55);

    const small = obstacles.filter((o) => o.kindIndex === 0).length;
    expect(small / obstacles.length).toBeGreaterThan(0.7);
    expect(small / obstacles.length).toBeLessThan(0.8);
  });

  it("keeps every obstacle inside its own cell", () => {
    const field = createObstacleField(CONFIG);
    for (let cellX = -20; cellX < 20; cellX++) {
      for (let cellY = -20; cellY < 20; cellY++) {
        const o = field.getCellObstacle(cellX, cellY);
        if (!o) continue;
        expect(o.x - o.radius).toBeGreaterThanOrEqual(cellX * 8);
        expect(o.x + o.radius).toBeLessThanOrEqual((cellX + 1) * 8);
        expect(o.y - o.radius).toBeGreaterThanOrEqual(cellY * 8);
        expect(o.y + o.radius).toBeLessThanOrEqual((cellY + 1) * 8);
      }
    }
  });

  it("leaves the start area clear", () => {
    for (const o of collect({ ...CONFIG, density: 1 }, 40)) {
      expect(Math.hypot(o.x, o.y)).toBeGreaterThanOrEqual(5 + o.radius);
    }
  });

  it("has no obstacles at density 0", () => {
    expect(collect({ ...CONFIG, density: 0 })).toHaveLength(0);
  });
});

describe("obstacle collision", () => {
  const field = createObstacleField({ ...CONFIG, density: 1 });
  const obstacle = field.getCellObstacle(3, 3)!;

  it("leaves a circle that touches nothing alone", () => {
    const empty = createObstacleField({ ...CONFIG, density: 0 });
    const position = { x: 3, y: 4 };
    expect(empty.resolve(position, 0.3)).toBe(false);
    expect(position).toEqual({ x: 3, y: 4 });
  });

  it("pushes an overlapping circle out to the edge", () => {
    const position = { x: obstacle.x + 0.1, y: obstacle.y };
    expect(field.resolve(position, 0.3)).toBe(true);
    expect(position.x).toBeCloseTo(obstacle.x + obstacle.radius + 0.3);
    expect(position.y).toBeCloseTo(obstacle.y);
  });

  it("gets a circle out even from the exact centre", () => {
    const position = { x: obstacle.x, y: obstacle.y };
    field.resolve(position, 0.3);
    expect(
      Math.hypot(position.x - obstacle.x, position.y - obstacle.y),
    ).toBeCloseTo(obstacle.radius + 0.3);
  });

  it("lets a walker get around an obstacle that is straight in its way", () => {
    const reach = obstacle.radius + 0.3;
    const position = { x: obstacle.x - reach - 1, y: obstacle.y };
    const target = { x: obstacle.x + reach + 1, y: obstacle.y };
    const speed = 2;
    const delta = 1 / 60;

    const detour = createDetour();
    let steps = 0;
    while (Math.hypot(target.x - position.x, target.y - position.y) > 0.1) {
      const dx = target.x - position.x;
      const dy = target.y - position.y;
      const length = Math.hypot(dx, dy);
      position.x += (dx / length) * speed * delta;
      position.y += (dy / length) * speed * delta;
      field.walkAround(position, 0.3, target, speed * delta, detour);
      expect(
        Math.hypot(position.x - obstacle.x, position.y - obstacle.y),
      ).toBeGreaterThanOrEqual(reach - 0.02);
      if (++steps > 2000) throw new Error("walker is stuck");
    }
    expect(steps).toBeLessThan(600);
  });
});

describe("obstacle formations", () => {
  const WALL: ObstacleFieldConfig = {
    ...CONFIG,
    density: 1,
    clearRadius: 0,
    formationChance: 1,
    formations: [
      {
        weight: 1,
        parts: [-2, -1, 0, 1, 2].map((i) => ({
          kindIndex: 0,
          dx: i * 1.2,
          dy: 0,
        })),
      },
    ],
  };

  it("places the whole group around the centre of its cell", () => {
    const field = createObstacleField(WALL);
    const group = field.getCellObstacles(2, 3);
    expect(group).toHaveLength(5);
    expect(group.map((o) => o.x)).toEqual([17.6, 18.8, 20, 21.2, 22.4]);
    expect(group.every((o) => o.y === 28)).toBe(true);
  });

  it("mixes single props and formations by formationChance", () => {
    const field = createObstacleField({ ...WALL, formationChance: 0.5 });
    let groups = 0;
    const cells = 40 * 40;
    for (let cellX = 0; cellX < 40; cellX++) {
      for (let cellY = 0; cellY < 40; cellY++) {
        if (field.getCellObstacles(cellX, cellY).length > 1) groups++;
      }
    }
    expect(groups / cells).toBeGreaterThan(0.42);
    expect(groups / cells).toBeLessThan(0.58);
  });

  it("is a wall: a walker cannot pass between the props of a group", () => {
    const field = createObstacleField(WALL);
    // Walk straight up at the gap between two props of the row at y = 28.
    const walker = { x: 19.4, y: 25 };
    for (let step = 0; step < 200; step++) {
      walker.y += 0.05;
      field.resolve(walker, 0.3);
    }
    expect(walker.y).toBeLessThan(28);
  });
});

describe("walking around the real formations", () => {
  it("gets past a row of planters while the player paces behind it", () => {
    const field = createObstacleField({
      ...TEL_AVIV_OBSTACLES,
      cellSize: 40,
      density: 1,
      clearRadius: 0,
      formationChance: 1,
      formations: [OBSTACLE_FORMATIONS[0]!],
    });
    // In the dent between two planters, the player swaying below.
    const position = { x: 19.05, y: 21.5 };
    const detour = createDetour();
    for (let i = 0; i < 1500; i++) {
      const target = { x: 19.05 + Math.sin(i / 20), y: 16 };
      const dx = target.x - position.x;
      const dy = target.y - position.y;
      const length = Math.hypot(dx, dy);
      if (length < 1) break;
      position.x += (dx / length) * STEP;
      position.y += (dy / length) * STEP;
      field.walkAround(position, 0.3, target, STEP, detour);
    }
    expect(position.y).toBeLessThan(18);
  });

  const STEP = 1.5 / 60;

  /** Steps a walker needs to reach the target, or Infinity when it is stuck. */
  const walk = (
    field: ReturnType<typeof createObstacleField>,
    start: { x: number; y: number },
    target: { x: number; y: number },
  ) => {
    const position = { ...start };
    field.resolve(position, 0.3);
    const detour = createDetour();
    for (let steps = 0; steps < 3000; steps++) {
      const dx = target.x - position.x;
      const dy = target.y - position.y;
      const length = Math.hypot(dx, dy);
      if (length < 0.5) return steps;
      position.x += (dx / length) * STEP;
      position.y += (dy / length) * STEP;
      field.walkAround(position, 0.3, target, STEP, detour);
    }
    return Infinity;
  };

  it.each(OBSTACLE_FORMATIONS.map((formation, index) => [index, formation]))(
    "nobody gets stuck on formation %i, from any side",
    (_index, formation) => {
      const field = createObstacleField({
        ...TEL_AVIV_OBSTACLES,
        cellSize: 40,
        density: 1,
        clearRadius: 0,
        formationChance: 1,
        formations: [formation],
      });
      const centre = { x: 20, y: 20 };
      const stuck: string[] = [];
      const check = (
        from: { x: number; y: number },
        to: { x: number; y: number },
      ) => {
        const target = { ...to };
        field.resolve(target, 0.3);
        if (walk(field, from, target) === Infinity) {
          stuck.push(JSON.stringify({ from, to }));
        }
      };
      for (let degrees = 0; degrees < 360; degrees += 10) {
        const angle = (degrees * Math.PI) / 180;
        const out = { x: Math.cos(angle), y: Math.sin(angle) };
        const near = { x: centre.x + out.x * 7, y: centre.y + out.y * 7 };
        const far = { x: centre.x - out.x * 7, y: centre.y - out.y * 7 };
        check(near, far);
        // From the middle of the group, such as inside the benches.
        check({ x: centre.x + 0.1, y: centre.y + 0.1 }, far);
        check({ x: centre.x - 0.1, y: centre.y - 0.1 }, far);
      }
      expect(stuck).toEqual([]);
    },
  );
});
