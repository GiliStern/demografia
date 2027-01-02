import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import { useGameStore } from "@/store/gameStore";
import { usePlayerStore } from "@/store/playerStore";
import { useSessionStore } from "@/store/sessionStore";
import { useMovementInput } from "../controls/useMovementInput";
import { useSpriteAnimation } from "../rendering/useSpriteAnimation";
import {
  getAimDirection,
  getAnimationState,
  stepPlayerPosition,
} from "@/utils/player/playerMovement";
import { getViewportBounds } from "@/utils/rendering/viewportBounds";
import { VIEWPORT_CONFIG } from "@/data/config/viewportConfig";
import { WALKER_RADIUS } from "@/data/config/obstacles";
import { getObstacleField } from "@/simulation/obstacleField";
import { AnimationCategory, AnimationVariant } from "@/types";

import { tickShake } from "@/simulation/screenShake";

const CAMERA_Z = 10;

/**
 * Moves the player from the movement input, keeps the camera on them and
 * picks the sprite frame. The position lives in the player store, so a new
 * run starts wherever the store was reset to.
 */
export function usePlayerBehavior() {
  const groupRef = useRef<THREE.Group>(null);
  const controls = useMovementInput();

  const [isFacingLeft, setFacingLeft] = useState(false);
  const [isMoving, setIsMoving] = useState(false);
  const [isLookingUp, setIsLookingUp] = useState(false);

  useFrame((state, delta) => {
    const playerStore = usePlayerStore.getState();
    const { isRunning, isPaused } = useSessionStore.getState();
    let position = playerStore.playerPosition;

    if (isRunning && !isPaused) {
      const input = controls.current;
      const movingNow = input.x !== 0 || input.y !== 0;
      if (movingNow !== isMoving) setIsMoving(movingNow);
      if (input.y > 0 && !isLookingUp) setIsLookingUp(true);
      if (input.y < 0 && isLookingUp) setIsLookingUp(false);

      if (movingNow) {
        const facingLeft = input.x < 0 || (input.x === 0 && isFacingLeft);
        if (facingLeft !== isFacingLeft) setFacingLeft(facingLeft);
        playerStore.setPlayerDirection(getAimDirection(input, facingLeft));

        position = stepPlayerPosition(
          position,
          input,
          playerStore.getEffectivePlayerStats().moveSpeed,
          delta,
        );
        getObstacleField().resolve(position, WALKER_RADIUS);
        playerStore.setPlayerPosition(position);
      }
    }

    groupRef.current?.position.set(position.x, position.y, 0);
    const shake = tickShake(delta);
    state.camera.position.set(
      position.x + shake.x,
      position.y + shake.y,
      CAMERA_Z,
    );

    useGameStore
      .getState()
      .updateViewportBounds(
        getViewportBounds(
          state.camera,
          VIEWPORT_CONFIG.CAMERA_ZOOM,
          state.size,
        ),
      );
  });

  const frameIndex = useSpriteAnimation({
    category: AnimationCategory.Characters,
    variant: AnimationVariant.Default,
    currentAnimation: getAnimationState({ isMoving, isLookingUp }),
  });

  return { groupRef, isFacingLeft, frameIndex };
}
