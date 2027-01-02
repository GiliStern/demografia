import { useMemo } from "react";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";

/** A weapon sprite as a crisp pixel-art texture, plus its width / height. */
export const useWeaponTexture = (textureUrl: string) => {
  const source = useTexture(textureUrl);

  return useMemo(() => {
    const texture = source.clone();
    texture.minFilter = THREE.NearestFilter;
    texture.magFilter = THREE.NearestFilter;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    const image = source.image as { width: number; height: number };
    return {
      texture,
      aspect: image.height > 0 ? image.width / image.height : 1,
    };
  }, [source]);
};
