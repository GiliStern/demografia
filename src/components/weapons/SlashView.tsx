import { useRef } from "react";
import * as THREE from "three";
import { getWeapon } from "@/data/config/weaponsNormalized";
import { usePauseAwareFrame } from "@/hooks/game/usePauseAwareFrame";
import { getGameplayContext } from "@/simulation/gameplayContext";
import { getWeaponManager } from "@/simulation/weapons/weaponManager";
import {
  SLASH_BASE_HEIGHT,
  SLASH_BASE_LENGTH,
  SLASH_ROW_STEP,
  SLASH_VISUAL_DURATION,
  getSlashPose,
} from "@/utils/weapons/meleeSlash";
import { useWeaponTexture } from "./useWeaponTexture";
import type { WeaponViewProps } from "./WeaponViews";

// Drawn just above the characters.
const SLASH_Z = 0.5;
/** Most swings that can be on screen at once (both sides, stacked rows). */
const MAX_VISIBLE_SLASHES = 8;
const SLOTS = Array.from({ length: MAX_VISIBLE_SLASHES }, (_, index) => index);

/**
 * Draws the swings of a melee weapon. The sprite points right and is pinned to
 * the player by its left edge, mirrored for the left side, and swung down
 * while it fades out. A fixed pool of meshes is reused, so nothing re-renders.
 */
export const SlashView = ({ weaponId }: WeaponViewProps) => {
  const spriteConfig = getWeapon(weaponId)?.spriteConfig;
  const { texture, aspect } = useWeaponTexture(spriteConfig?.textureUrl ?? "");
  const groups = useRef<(THREE.Group | null)[]>([]);
  const spriteScale = spriteConfig?.scale ?? 1;

  usePauseAwareFrame(() => {
    const system = getWeaponManager().getSystem(weaponId, "melee_slash");
    const player = getGameplayContext().getPlayerPosition();

    groups.current.forEach((group, slot) => {
      if (!group) return;
      const slash = system?.slashes[slot];
      group.visible = Boolean(slash);
      if (!slash || !system) return;

      const pose = getSlashPose(
        (system.time - slash.startedAt) / SLASH_VISUAL_DURATION,
      );
      const length = SLASH_BASE_LENGTH * slash.area * spriteScale;
      const rowOffset =
        slash.row * SLASH_BASE_HEIGHT * slash.area * SLASH_ROW_STEP;

      group.position.set(player.x, player.y + rowOffset, SLASH_Z);
      group.rotation.z = slash.side * pose.rotation;
      group.scale.set(slash.side * pose.scale, pose.scale, 1);

      const mesh = group.children[0] as THREE.Mesh;
      mesh.position.x = length / 2;
      mesh.scale.set(length, length / aspect, 1);
      (mesh.material as THREE.MeshBasicMaterial).opacity = pose.opacity;
    });
  });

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
          <mesh>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial
              map={texture}
              transparent
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}
    </>
  );
};
