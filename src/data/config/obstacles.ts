import { sprites } from "@/assets/assetPaths";
import type { ObstacleFieldConfig, ObstacleKind } from "@/simulation/obstacles";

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

export const TEL_AVIV_OBSTACLES: ObstacleFieldConfig = {
  cellSize: 10,
  density: 0.4,
  clearRadius: 6,
  seed: 1909,
  kinds: OBSTACLE_KINDS,
};

/** How far above the solid circle's centre the sprite's centre is drawn. */
export const getObstacleSpriteLift = (kind: ObstacleKindConfig): number =>
  kind.scale / 2 - kind.radius * 0.5;

/** Collision radius of things that walk around obstacles. */
export const WALKER_RADIUS = 0.3;
