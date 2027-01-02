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
  { id: "bin", nameHe: "פח ירוק", spriteIndex: 1, scale: 2.6, radius: 0.6, weight: 4 },
  { id: "bench", nameHe: "ספסל", spriteIndex: 2, scale: 3, radius: 0.9, weight: 3 },
  { id: "planter", nameHe: "אדנית בטון", spriteIndex: 3, scale: 2.6, radius: 0.9, weight: 3 },
  { id: "kiosk", nameHe: "קיוסק", spriteIndex: 4, scale: 5, radius: 1.6, weight: 1 },
  { id: "barrier", nameHe: "מחסומי עבודות", spriteIndex: 5, scale: 3.2, radius: 1.1, weight: 2 },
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

const BENCH = kindIndex("bench");
const PLANTER = kindIndex("planter");

/**
 * Groups that block the way. The props of a group stand closer together than
 * a walker is wide (see WALKER_RADIUS), so the only way past is around.
 */
export const OBSTACLE_FORMATIONS: readonly ObstacleFormation[] = [
  // A long row of concrete planters across the street.
  { weight: 4, parts: line("planter", 5, 1.9) },
  // The same row, along the street.
  { weight: 3, parts: line("planter", 5, 1.9, true) },
  // Three benches in a ח: open at the bottom, a dead end inside.
  {
    weight: 4,
    parts: [
      { kindIndex: BENCH, dx: 0, dy: 2.1 },
      { kindIndex: BENCH, dx: -2, dy: 0.5 },
      { kindIndex: BENCH, dx: 2, dy: 0.5 },
    ],
  },
  // Roadworks: a fence of barriers.
  { weight: 3, parts: line("barrier", 4, 2.3) },
  // Bin day: a line of green bins.
  { weight: 2, parts: line("bin", 5, 1.4) },
  // An L-shaped corner of planters.
  {
    weight: 2,
    parts: [
      { kindIndex: PLANTER, dx: -3.6, dy: 3.6 },
      { kindIndex: PLANTER, dx: -1.7, dy: 3.6 },
      { kindIndex: PLANTER, dx: 0.2, dy: 3.6 },
      { kindIndex: PLANTER, dx: -3.6, dy: 1.7 },
      { kindIndex: PLANTER, dx: -3.6, dy: -0.2 },
    ],
  },
];

export const TEL_AVIV_OBSTACLES: ObstacleFieldConfig = {
  cellSize: 10,
  density: 0.4,
  clearRadius: 6,
  seed: 1909,
  kinds: OBSTACLE_KINDS,
  formationChance: 0.45,
  formations: OBSTACLE_FORMATIONS,
};

/** How far above the solid circle's centre the sprite's centre is drawn. */
export const getObstacleSpriteLift = (kind: ObstacleKindConfig): number =>
  kind.scale / 2 - kind.radius * 0.5;

/** Collision radius of things that walk around obstacles. */
export const WALKER_RADIUS = 0.3;
