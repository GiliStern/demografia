/**
 * Geometry of a Song of Mana style weapon: a tall ellipse centred on the
 * player. Pure math, so it can be unit tested in node.
 */
import type { Vec2 } from "./weaponMath";

/** Half the width of the column at area 1, in world units. */
export const COLUMN_BASE_HALF_WIDTH = 0.9;
/** Half its height. Area only makes it wider. */
export const COLUMN_HALF_HEIGHT = 6;
/** Seconds before one song can hit the same target again. */
export const COLUMN_HIT_INTERVAL = 1;

export const getColumnHalfWidth = (area: number): number =>
  COLUMN_BASE_HALF_WIDTH * area;

/** True when a circle (target centre + radius) reaches into the column. */
export const isInColumn = (
  center: Vec2,
  halfWidth: number,
  target: Vec2,
  targetRadius = 0,
): boolean => {
  const dx = (target.x - center.x) / (halfWidth + targetRadius);
  const dy = (target.y - center.y) / (COLUMN_HALF_HEIGHT + targetRadius);
  return dx * dx + dy * dy <= 1;
};
