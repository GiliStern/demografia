import { useMemo, useRef } from "react";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import type { WeaponComponentProps } from "@/types";
import {
  useMeleeSlashWeapon,
  type ActiveSlash,
} from "@/hooks/weapons/useMeleeSlashWeapon";
import { usePauseAwareFrame } from "@/hooks/game/usePauseAwareFrame";
import { getGameplayContext } from "@/simulation/gameplayContext";
import {
  SLASH_BASE_HEIGHT,
  SLASH_BASE_LENGTH,
  SLASH_ROW_STEP,
  SLASH_VISUAL_DURATION,
  getSlashPose,
} from "@/utils/weapons/meleeSlash";

// Drawn just above the characters.
const SLASH_Z = 0.5;

interface SlashVisualProps {
  slash: ActiveSlash;
  texture: THREE.Texture;
  /** Sprite width / height, read from the loaded image. */
  aspect: number;
  scale: number;
  onDone: (id: string) => void;
}

/**
 * One swing: the sprite (drawn pointing right) is pinned to the player by its
 * left edge, mirrored for the left side, and swung down while it fades out.
 */
const SlashVisual = ({
  slash,
  texture,
  aspect,
  scale,
  onDone,
}: SlashVisualProps) => {
  const groupRef = useRef<THREE.Group>(null);
  const materialRef = useRef<THREE.MeshBasicMaterial>(null);
  const ageRef = useRef(0);

  const length = SLASH_BASE_LENGTH * slash.area * scale;
  const rowOffset = slash.row * SLASH_BASE_HEIGHT * slash.area * SLASH_ROW_STEP;

  usePauseAwareFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const progress = ageRef.current / SLASH_VISUAL_DURATION;
    if (progress >= 1) {
      group.visible = false;
      onDone(slash.id);
      return;
    }
    ageRef.current += delta;

    const pose = getSlashPose(progress);
    const player = getGameplayContext().getPlayerPosition();
    group.position.set(player.x, player.y + rowOffset, SLASH_Z);
    group.rotation.z = slash.side * pose.rotation;
    group.scale.set(slash.side * pose.scale, pose.scale, 1);
    group.visible = true;
    if (materialRef.current) materialRef.current.opacity = pose.opacity;
  });

  return (
    <group ref={groupRef} visible={false}>
      <mesh position={[length / 2, 0, 0]} scale={[length, length / aspect, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          ref={materialRef}
          map={texture}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
};

/**
 * MeleeSlashWeapon - Whip-style slash next to the player.
 * Damage is applied in the hook; this only draws the short swing.
 */
export const MeleeSlashWeapon = ({ weaponId }: WeaponComponentProps) => {
  const { slashes, removeSlash, spriteConfig } = useMeleeSlashWeapon({
    weaponId,
  });
  const texture = useTexture(spriteConfig.textureUrl);

  const { slashTexture, aspect } = useMemo(() => {
    const cloned = texture.clone();
    cloned.minFilter = THREE.NearestFilter;
    cloned.magFilter = THREE.NearestFilter;
    cloned.colorSpace = THREE.SRGBColorSpace;
    cloned.needsUpdate = true;
    const image = texture.image as { width: number; height: number };
    return {
      slashTexture: cloned,
      aspect: image.height > 0 ? image.width / image.height : 1,
    };
  }, [texture]);

  return (
    <>
      {slashes.map((slash) => (
        <SlashVisual
          key={slash.id}
          slash={slash}
          texture={slashTexture}
          aspect={aspect}
          scale={spriteConfig.scale}
          onDone={removeSlash}
        />
      ))}
    </>
  );
};
