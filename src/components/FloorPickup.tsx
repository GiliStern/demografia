import { memo } from "react";
import { Sprite } from "./Sprite";
import { FLOOR_PICKUPS } from "@/data/config/floorPickups";
import { useFloorPickupBehavior } from "@/hooks/entities/useFloorPickupBehavior";
import { placeholders } from "@/assets/assetPaths";
import type { FloorPickupInstance } from "@/types";

export interface FloorPickupProps {
  instance: FloorPickupInstance;
}

const DEFAULT_SPRITE = {
  textureUrl: placeholders.sprite,
  index: 0,
  scale: 0.6,
  spriteFrameSize: 64,
} as const;

const FloorPickupComponent = ({ instance }: FloorPickupProps) => {
  const { groupRef } = useFloorPickupBehavior(instance);
  const spriteConfig =
    FLOOR_PICKUPS[instance.pickupId]?.sprite_config ?? DEFAULT_SPRITE;

  return (
    <group
      ref={groupRef}
      position={[instance.position.x, instance.position.y, 0]}
    >
      <Sprite
        textureUrl={spriteConfig.textureUrl}
        index={spriteConfig.index}
        scale={spriteConfig.scale}
        spriteFrameSize={spriteConfig.spriteFrameSize ?? 64}
      />
    </group>
  );
};

export const FloorPickup = memo(FloorPickupComponent);
