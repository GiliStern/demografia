import { AnimationType } from "@/types";

export interface Vec2 {
  x: number;
  y: number;
}

/**
 * Where the player is after `delta` seconds of holding `input`.
 * Diagonal input is normalised, so moving diagonally is not faster.
 */
export const stepPlayerPosition = (
  position: Vec2,
  input: Vec2,
  moveSpeed: number,
  delta: number,
): Vec2 => {
  const length = Math.hypot(input.x, input.y);
  if (length === 0) return position;
  const distance = moveSpeed * delta;
  return {
    x: position.x + (input.x / length) * distance,
    y: position.y + (input.y / length) * distance,
  };
};

/**
 * The direction weapons aim in: the last horizontal side the player faced,
 * plus up or down while that key is held.
 */
export const getAimDirection = (input: Vec2, isFacingLeft: boolean): Vec2 => ({
  x: input.x !== 0 ? Math.sign(input.x) : isFacingLeft ? -1 : 1,
  y: input.y !== 0 ? Math.sign(input.y) : 0,
});

export const getAnimationState = ({
  isMoving,
  isLookingUp,
}: {
  isMoving: boolean;
  isLookingUp: boolean;
}): AnimationType => {
  if (isMoving) {
    return isLookingUp ? AnimationType.RunUp : AnimationType.Run;
  }
  return isLookingUp ? AnimationType.IdleUp : AnimationType.Idle;
};
