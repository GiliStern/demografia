import { useMemo, useRef } from "react";
import type * as THREE from "three";
import { usePauseAwareFrame } from "@/hooks/game/usePauseAwareFrame";
import { getGameplayContext } from "@/simulation/gameplayContext";
import { getWeaponManager } from "@/simulation/weapons/weaponManager";
import { COLUMN_HALF_HEIGHT } from "@/utils/weapons/songColumn";
import type { WeaponViewProps } from "./WeaponViews";

// Above the ground (-2), below the characters (0).
const COLUMN_Z = -0.9;
/** The wave is drawn in blocks of this size, to sit with the pixel art. */
const PIXEL = 0.12;

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// A tall ellipse with sound waves running up and down from the singer.
const fragmentShader = /* glsl */ `
  uniform float uOpacity;
  uniform float uTime;
  uniform vec2 uSize;
  varying vec2 vUv;
  void main() {
    vec2 world = (vUv - 0.5) * uSize;
    world = (floor(world / ${PIXEL.toFixed(2)}) + 0.5) * ${PIXEL.toFixed(2)};
    vec2 p = world / (uSize * 0.5);
    float d = dot(p, p);
    if (d > 1.0) discard;
    float wave = fract(abs(world.y) * 0.55 + p.x * p.x * 0.5 - uTime * 2.5);
    float ring = step(0.68, wave);
    float rim = step(0.8, d);
    vec3 wine = vec3(0.78, 0.13, 0.36);
    vec3 pink = vec3(1.0, 0.66, 0.8);
    vec3 color = mix(wine, pink, max(ring, rim));
    float alpha = 0.16 + 0.4 * ring + 0.3 * rim;
    gl_FragColor = vec4(color, alpha * uOpacity);
  }
`;

/** The wave of the song, drawn exactly where it hits. */
export const ColumnView = ({ weaponId }: WeaponViewProps) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const uniforms = useMemo(
    () => ({
      uOpacity: { value: 1 },
      uTime: { value: 0 },
      uSize: { value: [1, 1] },
    }),
    [],
  );

  usePauseAwareFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const system = getWeaponManager().getSystem(weaponId, "column");
    const halfWidth = system?.halfWidth ?? 0;
    mesh.visible = halfWidth > 0;
    if (!system || halfWidth <= 0) return;

    const player = getGameplayContext().getPlayerPosition();
    mesh.position.set(player.x, player.y, COLUMN_Z);
    mesh.scale.set(halfWidth * 2, COLUMN_HALF_HEIGHT * 2, 1);
    uniforms.uTime.value += delta;
    uniforms.uSize.value = [halfWidth * 2, COLUMN_HALF_HEIGHT * 2];
    // Fades in the last fifth of the song.
    uniforms.uOpacity.value = Math.min(1, (1 - system.progress) * 5);
  });

  return (
    <mesh ref={meshRef} visible={false}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
};
