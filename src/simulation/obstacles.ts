/**
 * Obstacle field
 *
 * Solid props (trees, bins, benches…) scattered over the endless map. Nothing
 * is stored: the world is cut into square cells and a hash of the cell
 * coordinates decides whether the cell holds an obstacle, which one and where.
 * Walking back to a place therefore finds the same obstacles again.
 *
 * Obstacles only block movement (player and enemies). Projectiles fly over.
 */

export interface ObstacleKind {
  /** Radius of the solid circle at the base of the prop, in world units. */
  radius: number;
  /** Relative chance of this kind being picked. */
  weight: number;
}

export interface ObstacleFieldConfig {
  /** Side of a world cell; each cell holds at most one obstacle. */
  cellSize: number;
  /** Chance (0–1) that a cell holds an obstacle. */
  density: number;
  /** No obstacles closer than this to the world origin, where runs start. */
  clearRadius: number;
  seed: number;
  kinds: readonly ObstacleKind[];
}

export interface Obstacle {
  kindIndex: number;
  /** Centre of the solid circle. */
  x: number;
  y: number;
  radius: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface ObstacleField {
  /** The obstacle of a cell, if it has one. */
  getCellObstacle(cellX: number, cellY: number): Obstacle | null;
  /** Visits every obstacle whose cell touches the rectangle. */
  forEachInRect(
    minX: number,
    minY: number,
    maxX: number,
    maxY: number,
    visit: (obstacle: Obstacle) => void,
  ): void;
  /**
   * Pushes a circle out of any obstacle it overlaps, in place. With `toward`,
   * a blocked circle also slides sideways by `slideStep` around the obstacle
   * in the direction that brings it closer to that point, so walkers heading
   * straight at an obstacle go around it instead of pressing against it.
   * Returns true when something was in the way.
   */
  resolve(
    position: Point,
    radius: number,
    toward?: Point,
    slideStep?: number,
  ): boolean;
}

const MAX_CACHED_CELLS = 4096;
const CELL_KEY_OFFSET = 1 << 15;
const CELL_KEY_SPAN = 1 << 16;

/** Integer hash of a cell and a salt, as a number in [0, 1). */
const hashCell = (
  cellX: number,
  cellY: number,
  seed: number,
  salt: number,
): number => {
  let h = Math.imul(cellX, 374761393) ^ Math.imul(cellY, 668265263);
  h = Math.imul(h ^ seed, 1274126177) ^ Math.imul(salt, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};

export const createObstacleField = (
  config: ObstacleFieldConfig,
): ObstacleField => {
  const { cellSize, density, clearRadius, seed, kinds } = config;
  const totalWeight = kinds.reduce((sum, kind) => sum + kind.weight, 0);
  const cache = new Map<number, Obstacle | null>();

  const pickKind = (roll: number): number => {
    let remaining = roll * totalWeight;
    for (let index = 0; index < kinds.length; index++) {
      remaining -= kinds[index]?.weight ?? 0;
      if (remaining < 0) return index;
    }
    return kinds.length - 1;
  };

  const buildCell = (cellX: number, cellY: number): Obstacle | null => {
    if (totalWeight <= 0 || hashCell(cellX, cellY, seed, 0) >= density) {
      return null;
    }
    const kindIndex = pickKind(hashCell(cellX, cellY, seed, 1));
    const radius = kinds[kindIndex]?.radius ?? 0;
    // Keep the whole circle inside its cell, so a lookup never needs to
    // search neighbouring cells for an obstacle that sticks out of them.
    const room = Math.max(0, cellSize - radius * 2);
    const x = cellX * cellSize + radius + hashCell(cellX, cellY, seed, 2) * room;
    const y = cellY * cellSize + radius + hashCell(cellX, cellY, seed, 3) * room;
    if (Math.hypot(x, y) < clearRadius + radius) return null;
    return { kindIndex, x, y, radius };
  };

  const getCellObstacle = (cellX: number, cellY: number): Obstacle | null => {
    const key =
      (cellX + CELL_KEY_OFFSET) * CELL_KEY_SPAN + (cellY + CELL_KEY_OFFSET);
    const cached = cache.get(key);
    if (cached !== undefined) return cached;
    if (cache.size >= MAX_CACHED_CELLS) cache.clear();
    const obstacle = buildCell(cellX, cellY);
    cache.set(key, obstacle);
    return obstacle;
  };

  const forEachInRect: ObstacleField["forEachInRect"] = (
    minX,
    minY,
    maxX,
    maxY,
    visit,
  ) => {
    const lastX = Math.floor(maxX / cellSize);
    const lastY = Math.floor(maxY / cellSize);
    for (let cellX = Math.floor(minX / cellSize); cellX <= lastX; cellX++) {
      for (let cellY = Math.floor(minY / cellSize); cellY <= lastY; cellY++) {
        const obstacle = getCellObstacle(cellX, cellY);
        if (obstacle) visit(obstacle);
      }
    }
  };

  const resolve: ObstacleField["resolve"] = (
    position,
    radius,
    toward,
    slideStep = 0,
  ) => {
    let blocked = false;
    const lastX = Math.floor((position.x + radius) / cellSize);
    const lastY = Math.floor((position.y + radius) / cellSize);
    const firstY = Math.floor((position.y - radius) / cellSize);
    for (
      let cellX = Math.floor((position.x - radius) / cellSize);
      cellX <= lastX;
      cellX++
    ) {
      for (let cellY = firstY; cellY <= lastY; cellY++) {
        const obstacle = getCellObstacle(cellX, cellY);
        if (!obstacle) continue;

        const dx = position.x - obstacle.x;
        const dy = position.y - obstacle.y;
        const reach = obstacle.radius + radius;
        const distanceSq = dx * dx + dy * dy;
        if (distanceSq >= reach * reach) continue;

        blocked = true;
        const distance = Math.sqrt(distanceSq);
        // Dead centre has no way out; pick one.
        const nx = distance > 1e-6 ? dx / distance : 1;
        const ny = distance > 1e-6 ? dy / distance : 0;
        position.x = obstacle.x + nx * reach;
        position.y = obstacle.y + ny * reach;

        if (toward && slideStep > 0) {
          // Tangent of the circle, turned to the side the target is on.
          const side =
            -ny * (toward.x - position.x) + nx * (toward.y - position.y);
          const turn = side >= 0 ? 1 : -1;
          position.x += -ny * turn * slideStep;
          position.y += nx * turn * slideStep;
        }
      }
    }
    return blocked;
  };

  return { getCellObstacle, forEachInRect, resolve };
};
