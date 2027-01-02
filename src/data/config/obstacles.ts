import { sprites } from "@/assets/assetPaths";
import type {
  ObstacleFieldConfig,
  ObstacleFormation,
  ObstacleKind,
} from "@/simulation/obstacles";

export interface ObstacleKindConfig extends ObstacleKind {
  id: string;
  nameHe: string;
  /** Frame in the obstacle atlas. */
  spriteIndex: number;
  /** Drawn size of the atlas frame, in world units. */
  scale: number;
}

/**
 * The props drawn in the atlas stand on the bottom edge of their frame. The
 * solid circle sits at the foot of the prop, so the player can walk "behind"
 * the top of a tree but not through its trunk.
 */
export const OBSTACLE_KINDS: readonly ObstacleKindConfig[] = [
  { id: "ficus", nameHe: "עץ פיקוס", spriteIndex: 0, scale: 5, radius: 0.5, weight: 5 },
  { id: "bench", nameHe: "ספסל", spriteIndex: 2, scale: 3, radius: 0.9, weight: 3 },
  { id: "planter", nameHe: "אדנית בטון", spriteIndex: 3, scale: 2.6, radius: 0.9, weight: 3 },
];

export const OBSTACLE_SPRITE = {
  textureUrl: sprites.obstacles,
  spriteFrameSize: 96,
} as const;

const kindIndex = (id: string): number =>
  OBSTACLE_KINDS.findIndex((kind) => kind.id === id);

/** `count` props of one kind in a straight line through the cell centre. */
const line = (
  id: string,
  count: number,
  spacing: number,
  vertical = false,
): ObstacleFormation["parts"] =>
  Array.from({ length: count }, (_, i) => {
    const offset = (i - (count - 1) / 2) * spacing;
    return {
      kindIndex: kindIndex(id),
      dx: vertical ? 0 : offset,
      dy: vertical ? offset : 0,
    };
  });

/**
 * Groups that block the way. The props of a group stand closer together than
 * a walker is wide (see WALKER_RADIUS), so the only way past is around.
 */
export const OBSTACLE_FORMATIONS: readonly ObstacleFormation[] = [
  // A short row of concrete planters, across the street or along it.
  { weight: 1, parts: line("planter", 3, 1.9) },
  { weight: 1, parts: line("planter", 3, 1.9, true) },
];

/** Few and far between, as in Mad Forest: an open map to run around in. */
export const TEL_AVIV_OBSTACLES: ObstacleFieldConfig = {
  cellSize: 10,
  density: 0.15,
  clearRadius: 6,
  seed: 1909,
  kinds: OBSTACLE_KINDS,
  formationChance: 0.2,
  formations: OBSTACLE_FORMATIONS,
};

/** How far above the solid circle's centre the sprite's centre is drawn. */
export const getObstacleSpriteLift = (kind: ObstacleKindConfig): number =>
  kind.scale / 2 - kind.radius * 0.5;

/** Collision radius of the player against obstacles. */
export const WALKER_RADIUS = 0.3;
