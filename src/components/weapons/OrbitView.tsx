import { useRef, useState } from "react";
import type * as THREE from "three";
import { getWeapon } from "@/data/config/weaponsNormalized";
import { usePauseAwareFrame } from "@/hooks/game/usePauseAwareFrame";
import { getWeaponManager } from "@/simulation/weapons/weaponManager";
import { getSpinningSpriteIndex } from "@/utils/entities/enemyAnimation";
import { Sprite } from "../Sprite";
import type { WeaponViewProps } from "./WeaponViews";

/** Most orbiters a weapon can have at max level with amount bonuses. */
const MAX_ORBITERS = 12;
const SLOTS = Array.from({ length: MAX_ORBITERS }, (_, index) => index);

/**
 * Draws the orbiters of an orbital weapon where the simulation says they are.
 * React only re-renders when the spin animation moves to its next frame.
 */
export const OrbitView = ({ weaponId }: WeaponViewProps) => {
  const weapon = getWeapon(weaponId);
  const groups = useRef<(THREE.Group | null)[]>([]);
  const [frame, setFrame] = useState(0);

  const spriteConfig = weapon?.spriteConfig;
  const spins =
    Boolean(weapon?.shouldSpin) && (spriteConfig?.spriteFrameCount ?? 0) >= 2;

  usePauseAwareFrame((state) => {
    const orbiters =
      getWeaponManager().getSystem(weaponId, "orbital")?.orbiters ?? [];

    groups.current.forEach((group, slot) => {
      if (!group) return;
      const orbiter = orbiters[slot];
      group.visible = Boolean(orbiter);
      if (orbiter) group.position.set(orbiter.x, orbiter.y, 0);
    });

    if (spins) {
      const next = getSpinningSpriteIndex(state.clock.getElapsedTime());
      if (next !== frame) setFrame(next);
    }
  });

  if (!spriteConfig) return null;

  return (
    <>
      {SLOTS.map((slot) => (
        <group
          key={slot}
          ref={(group) => {
            groups.current[slot] = group;
          }}
          visible={false}
        >
          <Sprite
            textureUrl={spriteConfig.textureUrl}
            index={spins ? frame : spriteConfig.index}
            scale={spriteConfig.scale}
            {...(spriteConfig.spriteFrameSize
              ? { spriteFrameSize: spriteConfig.spriteFrameSize }
              : {})}
          />
        </group>
      ))}
    </>
  );
};
