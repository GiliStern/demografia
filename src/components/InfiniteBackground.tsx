import { useEffect, useMemo, useRef } from "react";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";

import { getPlayerPositionSnapshot } from "@/store/gameStoreAccess";
import { usePauseAwareFrame } from "../hooks/game/usePauseAwareFrame";
import { bg } from "@/assets/assetPaths";
import {
  GROUND_TILE_FRAGMENT_SHADER,
  GROUND_TILE_VERTEX_SHADER,
  TEL_AVIV_GROUND,
} from "../utils/rendering/groundTiles";

const BG_PLANE_SIZE = 80;

/**
 * Endless ground made of a small set of interchangeable tiles. Each world cell
 * picks its tile from a hash of the cell coordinates, so the layout is random
 * but stable: walking back to a place shows the same ground again.
 */
export const InfiniteBackground = () => {
  const atlas = useTexture(bg.telAvivGroundAtlas);
  const meshRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    atlas.minFilter = THREE.NearestFilter;
    atlas.magFilter = THREE.NearestFilter;
    atlas.generateMipmaps = false;
    atlas.colorSpace = THREE.SRGBColorSpace;
    atlas.needsUpdate = true;
  }, [atlas]);

  const uniforms = useMemo(
    () => ({
      uAtlas: { value: atlas },
      uTileCount: { value: TEL_AVIV_GROUND.tileCount },
      uTileSize: { value: TEL_AVIV_GROUND.tileWorldSize },
      uTilePixels: { value: TEL_AVIV_GROUND.tilePixels },
      uPlainWeight: { value: TEL_AVIV_GROUND.plainWeight },
    }),
    [atlas],
  );

  usePauseAwareFrame(() => {
    // Keep the plane centered on the player; the shader works in world space.
    const playerPosition = getPlayerPositionSnapshot();
    meshRef.current?.position.set(playerPosition.x, playerPosition.y, -2);
  });

  return (
    <mesh ref={meshRef} position={[0, 0, -2]}>
      <planeGeometry args={[BG_PLANE_SIZE, BG_PLANE_SIZE]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={GROUND_TILE_VERTEX_SHADER}
        fragmentShader={GROUND_TILE_FRAGMENT_SHADER}
      />
    </mesh>
  );
};
