export interface CompassReading {
  /** Where the arrow sits: -1..1 from the screen centre on each axis. */
  x: number;
  y: number;
  /** Rotation of the arrow in degrees, clockwise, 0 pointing right. */
  angle: number;
  /** Distance to the target in world units. */
  distance: number;
}

/** Closer than this the target is on screen and needs no arrow. */
export const COMPASS_HIDE_DISTANCE = 7;

/**
 * Points from the player to a far-away target: an arrow on an ellipse around
 * the screen centre. World y grows upwards, screen y downwards. Null when the
 * target is close enough to be seen.
 */
export const readCompass = (
  player: { x: number; y: number },
  target: { x: number; y: number },
  hideDistance = COMPASS_HIDE_DISTANCE,
): CompassReading | null => {
  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const distance = Math.hypot(dx, dy);
  if (distance < hideDistance) return null;

  return {
    x: dx / distance,
    y: -dy / distance,
    angle: (Math.atan2(-dy, dx) * 180) / Math.PI,
    distance,
  };
};

export interface ScreenInset {
  x: number;
  top: number;
  bottom: number;
}

/**
 * Where a compass marker sits, in px from the screen centre: on the edge of
 * the screen in the target's direction, kept `inset` px inside it.
 */
export const placeOnScreenEdge = (
  reading: Pick<CompassReading, "x" | "y">,
  width: number,
  height: number,
  inset: ScreenInset,
): { x: number; y: number } => {
  const halfWidth = Math.max(1, width / 2 - inset.x);
  const roomY = Math.max(1, height / 2 - (reading.y < 0 ? inset.top : inset.bottom));
  const scale = Math.min(
    halfWidth / Math.max(Math.abs(reading.x), 1e-6),
    roomY / Math.max(Math.abs(reading.y), 1e-6),
  );
  return { x: reading.x * scale, y: reading.y * scale };
};
