import { useMemo, useRef } from "react";
import type * as THREE from "three";
import { usePauseAwareFrame } from "@/hooks/game/usePauseAwareFrame";
import { getGameplayContext } from "@/simulation/gameplayContext";
import { getWeaponManager } from "@/simulation/weapons/weaponManager";
import { getAuraPulse } from "@/utils/weapons/aura";
import type { WeaponViewProps } from "./WeaponViews";

// Above the ground (-2), below the characters (0).
const AURA_Z = -1;

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Soft orange-yellow disc: faint in the middle, a brighter rim at the hit radius.
const fragmentShader = /* glsl */ `
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    if (d > 1.0) discard;
    vec3 inner = vec3(1.0, 0.86, 0.25);
    vec3 outer = vec3(1.0, 0.55, 0.05);
    float fill = mix(0.12, 0.3, d * d);
    float rim = smoothstep(0.86, 0.96, d) * 0.3;
    float edge = 1.0 - smoothstep(0.96, 1.0, d);
    gl_FragColor = vec4(mix(inner, outer, d), (fill + rim) * edge * uOpacity);
  }
`;

/** The circle of stench around the player, drawn at the aura's hit radius. */
export const AuraView = ({ weaponId }: WeaponViewProps) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const timeRef = useRef(0);
  const uniforms = useMemo(() => ({ uOpacity: { value: 1 } }), []);

  usePauseAwareFrame((_, delta) => {
    const mesh = meshRef.current;
    const radius = getWeaponManager().getSystem(weaponId, "aura")?.radius ?? 0;
    if (!mesh) return;
    mesh.visible = radius > 0;
    if (radius <= 0) return;

    timeRef.current += delta;
    const player = getGameplayContext().getPlayerPosition();
    mesh.position.set(player.x, player.y, AURA_Z);
    mesh.scale.set(radius * 2, radius * 2, 1);
    uniforms.uOpacity.value = getAuraPulse(timeRef.current).opacity;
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
