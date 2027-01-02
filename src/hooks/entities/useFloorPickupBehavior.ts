import { useRef } from "react";
import type * as THREE from "three";
import { usePlayerStore } from "@/store/playerStore";
import { useSessionStore } from "@/store/sessionStore";
import { useFloorPickupsStore } from "@/store/gameStore";
import { usePauseAwareFrame } from "@/hooks/game/usePauseAwareFrame";
import type { FloorPickupInstance } from "@/types";
import { FLOOR_PICKUPS } from "@/data/config/floorPickups";

const PICKUP_RANGE = 2.5; // Distance at which pickup starts moving toward player
const MAGNET_PULSE_RANGE = 9999; // Range when Magnet floor pickup is active
const ATTRACTION_SPEED = 10; // Speed at which pickup moves toward player
const COLLECT_DISTANCE = 0.3; // Distance at which pickup is collected

/**
 * Floor pickup behavior: drifts to the player once in range (like XP orbs),
 * snaps back to where it dropped when out of range, and is collected on touch.
 */
export function useFloorPickupBehavior(instance: FloorPickupInstance) {
  const groupRef = useRef<THREE.Group>(null);
  const collectedRef = useRef(false);
  const positionRef = useRef({ ...instance.position });

  usePauseAwareFrame((_state, delta) => {
    if (collectedRef.current) return;

    const player = usePlayerStore.getState();
    const session = useSessionStore.getState();
    const position = positionRef.current;
    const dx = player.playerPosition.x - position.x;
    const dy = player.playerPosition.y - position.y;
    const distance = Math.hypot(dx, dy);

    if (distance < COLLECT_DISTANCE) {
      collectedRef.current = true;
      session.collectPickup(instance.pickupId, instance.payload ?? undefined);
      useFloorPickupsStore.getState().removeFloorPickup(instance.id);
      return;
    }

    const isRelic = FLOOR_PICKUPS[instance.pickupId]?.isRelic === true;
    const attractionRange =
      !isRelic && session.runTimer < session.magnetPulseEndTime
        ? MAGNET_PULSE_RANGE
        : PICKUP_RANGE * player.getEffectivePlayerStats().magnet;

    if (distance < attractionRange) {
      const step = Math.min(ATTRACTION_SPEED * delta, distance);
      position.x += (dx / distance) * step;
      position.y += (dy / distance) * step;
    } else {
      position.x = instance.position.x;
      position.y = instance.position.y;
    }
    groupRef.current?.position.set(position.x, position.y, 0);
  });

  return { groupRef };
}
