/**
 * Obstacle field
 *
 * Solid props (trees, bins, benches…) scattered over the endless map. Nothing
 * is stored: the world is cut into square cells and a hash of the cell
 * coordinates decides whether the cell holds an obstacle, which one and where.
 * Walking back to a place therefore finds the same obstacles again.
 *
 * A cell holds either one prop or a formation: a fixed group of props placed
 * close enough together that nothing can walk between them (a row of
 * planters, benches in a U). Formations are what really block the way.
 *
 * Obstacles only block movement (player and enemies). Projectiles fly over.
 */

export interface ObstacleKind {
  /** Radius of the solid circle at the base of the prop, in world units. */
  radius: number;
  /** Relative chance of this kind being picked. */
  weight: number;
}

export interface ObstacleFormation {
  /** Relative chance of this formation being picked. */
  weight: number;
  /** Props of the group; dx/dy are offsets from the centre of the cell. */
  parts: readonly { kindIndex: number; dx: number; dy: number }[];
}

export interface ObstacleFieldConfig {
  /** Side of a world cell; each cell holds one prop or one formation. */
  cellSize: number;
  /** Chance (0–1) that a cell holds an obstacle. */
  density: number;
  /** No obstacles closer than this to the world origin, where runs start. */
  clearRadius: number;
  seed: number;
  kinds: readonly ObstacleKind[];
  /** Share (0–1) of the occupied cells that hold a formation. */
  formationChance?: number;
  /** Every part must fit inside a cell around its centre. */
  formations?: readonly ObstacleFormation[];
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
  /** The first obstacle of a cell, if it has any. */
  getCellObstacle(cellX: number, cellY: number): Obstacle | null;
  /** Every obstacle of a cell: none, a single prop, or a formation. */
  getCellObstacles(cellX: number, cellY: number): readonly Obstacle[];
  /** Visits every obstacle whose cell touches the rectangle. */
  forEachInRect(
    minX: number,
    minY: number,
    maxX: number,
    maxY: number,
    visit: (obstacle: Obstacle) => void,
  ): void;
  /**
   * Pushes a circle out of any obstacle it overlaps, in place. Returns true
   * when something was in the way.
   */
  resolve(position: Point, radius: number): boolean;
  /**
   * The same for a walker that is heading somewhere, which also leads it
   * around what blocks it. The walker picks the shorter way around the whole
   * group and keeps to that side until it is past: deciding again at every
   * prop traps it in the dent between two of them.
   */
  walkAround(
    position: Point,
    radius: number,
    toward: Point,
    step: number,
    detour: Detour,
  ): void;
}

/** A walker's way around an obstacle; lives with the walker. */
export interface Detour {
  /** Which way round: 1 or -1, or 0 when nothing is in the way. */
  turn: number;
  /** Distance walked since the obstacle was last touched. */
  freeDistance: number;
}

export const createDetour = (): Detour => ({ turn: 0, freeDistance: 0 });

/** A walker on a detour still follows an obstacle this close to it. */
const DETOUR_SKIN = 0.1;
/** After walking this far without touching anything the detour is over. */
const DETOUR_END_DISTANCE = 0.5;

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

/** Moves a circle that overlaps the obstacle to its edge. */
const pushOut = (
  position: Point,
  obstacle: Obstacle,
  radius: number,
): boolean => {
  const dx = position.x - obstacle.x;
  const dy = position.y - obstacle.y;
  const reach = obstacle.radius + radius;
  const distanceSq = dx * dx + dy * dy;
  if (distanceSq >= reach * reach) return false;
  const distance = Math.sqrt(distanceSq);
  // Dead centre has no way out; pick one.
  position.x = obstacle.x + (distance > 1e-6 ? dx / distance : 1) * reach;
  position.y = obstacle.y + (distance > 1e-6 ? dy / distance : 0) * reach;
  return true;
};

export const createObstacleField = (
  config: ObstacleFieldConfig,
): ObstacleField => {
  const { cellSize, density, clearRadius, seed, kinds } = config;
  const totalWeight = kinds.reduce((sum, kind) => sum + kind.weight, 0);
  const formations = config.formations ?? [];
  const formationChance = formations.length ? (config.formationChance ?? 0) : 0;
  const formationWeight = formations.reduce((sum, f) => sum + f.weight, 0);
  const cache = new Map<number, readonly Obstacle[]>();
  const NONE: readonly Obstacle[] = [];

  const pickKind = (roll: number): number => {
    let remaining = roll * totalWeight;
    for (let index = 0; index < kinds.length; index++) {
      remaining -= kinds[index]?.weight ?? 0;
      if (remaining < 0) return index;
    }
    return kinds.length - 1;
  };

  const buildFormation = (cellX: number, cellY: number): Obstacle[] => {
    let remaining = hashCell(cellX, cellY, seed, 5) * formationWeight;
    let formation = formations[formations.length - 1];
    for (const candidate of formations) {
      remaining -= candidate.weight;
      if (remaining < 0) {
        formation = candidate;
        break;
      }
    }
    const centreX = (cellX + 0.5) * cellSize;
    const centreY = (cellY + 0.5) * cellSize;
    const obstacles: Obstacle[] = [];
    for (const part of formation?.parts ?? []) {
      const radius = kinds[part.kindIndex]?.radius ?? 0;
      const x = centreX + part.dx;
      const y = centreY + part.dy;
      if (Math.hypot(x, y) < clearRadius + radius) continue;
      obstacles.push({ kindIndex: part.kindIndex, x, y, radius });
    }
    return obstacles;
  };

  const buildCell = (cellX: number, cellY: number): readonly Obstacle[] => {
    if (totalWeight <= 0 || hashCell(cellX, cellY, seed, 0) >= density) {
      return NONE;
    }
    if (hashCell(cellX, cellY, seed, 4) < formationChance) {
      return buildFormation(cellX, cellY);
    }
    const kindIndex = pickKind(hashCell(cellX, cellY, seed, 1));
    const radius = kinds[kindIndex]?.radius ?? 0;
    // Keep the whole circle inside its cell, so a lookup never needs to
    // search neighbouring cells for an obstacle that sticks out of them.
    const room = Math.max(0, cellSize - radius * 2);
    const x = cellX * cellSize + radius + hashCell(cellX, cellY, seed, 2) * room;
    const y = cellY * cellSize + radius + hashCell(cellX, cellY, seed, 3) * room;
    if (Math.hypot(x, y) < clearRadius + radius) return NONE;
    return [{ kindIndex, x, y, radius }];
  };

  const getCellObstacles = (
    cellX: number,
    cellY: number,
  ): readonly Obstacle[] => {
    const key =
      (cellX + CELL_KEY_OFFSET) * CELL_KEY_SPAN + (cellY + CELL_KEY_OFFSET);
    const cached = cache.get(key);
    if (cached !== undefined) return cached;
    if (cache.size >= MAX_CACHED_CELLS) cache.clear();
    const obstacles = buildCell(cellX, cellY);
    cache.set(key, obstacles);
    return obstacles;
  };

  const getCellObstacle = (cellX: number, cellY: number): Obstacle | null =>
    getCellObstacles(cellX, cellY)[0] ?? null;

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
        for (const obstacle of getCellObstacles(cellX, cellY)) visit(obstacle);
      }
    }
  };

  const resolve: ObstacleField["resolve"] = (position, radius) => {
    let blocked = false;
    forEachInRect(
      position.x - radius,
      position.y - radius,
      position.x + radius,
      position.y + radius,
      (obstacle) => {
        if (pushOut(position, obstacle, radius)) blocked = true;
      },
    );
    return blocked;
  };

  /** 1 or -1: the shorter way around the group that holds `obstacle`. */
  const pickTurn = (position: Point, obstacle: Obstacle, toward: Point) => {
    const group = getCellObstacles(
      Math.floor(obstacle.x / cellSize),
      Math.floor(obstacle.y / cellSize),
    );
    const dx = toward.x - position.x;
    const dy = toward.y - position.y;
    const length = Math.hypot(dx, dy) || 1;
    let left = 0;
    let right = 0;
    for (const part of group) {
      // How far the part sticks out to the left of the line to the target.
      const offset =
        (-dy * (part.x - position.x) + dx * (part.y - position.y)) / length;
      left = Math.max(left, offset + part.radius);
      right = Math.max(right, part.radius - offset);
    }
    // Passing on the left of an obstacle is going clockwise around it.
    return left <= right ? -1 : 1;
  };

  const walkAround: ObstacleField["walkAround"] = (
    position,
    radius,
    toward,
    step,
    detour,
  ) => {
    const reach = radius + DETOUR_SKIN;
    const length =
      Math.hypot(toward.x - position.x, toward.y - position.y) || 1;
    // The step towards the target the walker has just taken.
    const walkX = ((toward.x - position.x) / length) * step;
    const walkY = ((toward.y - position.y) / length) * step;
    let touched = false;
    // A standing walker is only pushed out of what it was knocked into.
    if (step <= 0) {
      resolve(position, radius);
      return;
    }
    forEachInRect(
      position.x - reach,
      position.y - reach,
      position.x + reach,
      position.y + reach,
      (obstacle) => {
        const skin = detour.turn === 0 ? 0 : DETOUR_SKIN;
        const gap =
          Math.hypot(position.x - obstacle.x, position.y - obstacle.y) -
          obstacle.radius -
          radius;
        if (gap >= skin) return;
        touched = true;
        if (detour.turn === 0) detour.turn = pickTurn(position, obstacle, toward);
        pushOut(position, obstacle, radius);
        // Along the edge, the chosen way round, at exactly walking speed: the
        // step just taken may have been partly with it or against it.
        const dx = position.x - obstacle.x;
        const dy = position.y - obstacle.y;
        const distance = Math.hypot(dx, dy) || 1;
        const alongX = (-dy / distance) * detour.turn;
        const alongY = (dx / distance) * detour.turn;
        const slide = step - (walkX * alongX + walkY * alongY);
        position.x += alongX * slide;
        position.y += alongY * slide;
      },
    );
    if (touched) {
      detour.freeDistance = 0;
      return;
    }
    if (detour.turn === 0) return;
    detour.freeDistance += step;
    if (detour.freeDistance >= DETOUR_END_DISTANCE) detour.turn = 0;
  };

  return { getCellObstacle, getCellObstacles, forEachInRect, resolve, walkAround };
};
