import { useRef, useEffect, useMemo, useCallback } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import type {
  UseInstancedSpriteParams,
  UseInstancedSpriteReturn,
  InstanceData,
} from "@/types/hooks/rendering";

// Re-export for convenience
export type { InstanceData };

// Scratch matrix shared by all instanced sprites (the update is synchronous).
const scratchMatrix = new THREE.Matrix4();

function updateMeshFromInstances(
  mesh: THREE.InstancedMesh,
  instances: InstanceData[],
  maxInstances: number,
  spriteIndicesAttr: THREE.InstancedBufferAttribute,
  flipXValuesAttr: THREE.InstancedBufferAttribute,
  flashValuesAttr: THREE.InstancedBufferAttribute,
  outlineValuesAttr: THREE.InstancedBufferAttribute,
  opacityValuesAttr: THREE.InstancedBufferAttribute,
): void {
  const count = Math.min(instances.length, maxInstances);
  const matrix = scratchMatrix;

  for (let i = 0; i < count; i++) {
    const instance = instances[i];
    if (!instance) continue;

    // Translation * uniform XY scale, written directly (no temporaries).
    const s = instance.scale;
    matrix.set(
      s, 0, 0, instance.position[0],
      0, s, 0, instance.position[1],
      0, 0, 1, instance.position[2],
      0, 0, 0, 1,
    );
    mesh.setMatrixAt(i, matrix);

    spriteIndicesAttr.setX(i, instance.spriteIndex);
    flipXValuesAttr.setX(i, instance.flipX ? 1.0 : 0.0);
    flashValuesAttr.setX(i, instance.flash ?? 0);
    outlineValuesAttr.setX(i, instance.outline ?? 0);
    opacityValuesAttr.setX(i, instance.opacity ?? 1);
  }

  // Slots past `count` are not drawn (mesh.count below), so they need no reset.

  mesh.instanceMatrix.needsUpdate = true;
  spriteIndicesAttr.needsUpdate = true;
  flipXValuesAttr.needsUpdate = true;
  flashValuesAttr.needsUpdate = true;
  outlineValuesAttr.needsUpdate = true;
  opacityValuesAttr.needsUpdate = true;
  mesh.count = count;
  mesh.frustumCulled = false;
}

/**
 * Custom hook for GPU-instanced sprite rendering with per-instance sprite animation.
 * When instancesRef is provided, updates the mesh in useFrame (no React rerenders).
 * When instances is provided, updates via useEffect (triggers rerenders when instances change).
 */
export function useInstancedSprite({
  textureUrl,
  spriteFrameSize,
  instances,
  instancesRef,
  maxInstances,
}: UseInstancedSpriteParams): UseInstancedSpriteReturn {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const texture = useTexture(textureUrl);

  // Configure texture once (shared across all instances)
  useEffect(() => {
    texture.minFilter = THREE.NearestFilter;
    texture.magFilter = THREE.NearestFilter;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
  }, [texture]);

  // Calculate sprite sheet dimensions
  const { cols, rows } = useMemo(() => {
    if (!texture.image) return { cols: 1, rows: 1 };
    const image = texture.image as HTMLImageElement;
    const c = Math.max(1, Math.floor(image.width / spriteFrameSize));
    const r = Math.max(1, Math.floor(image.height / spriteFrameSize));
    return {
      cols: c,
      rows: r,
    };
  }, [texture, spriteFrameSize]);

  // Custom shader material for per-instance UV offsets
  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        map: { value: texture },
        cols: { value: cols },
        rows: { value: rows },
      },
      vertexShader: `
        attribute float spriteIndex;
        attribute float flipX;
        attribute float flash;
        attribute float outline;
        attribute float opacity;

        uniform float cols;

        // Position inside the sprite's own frame (0-1) and the frame's cell.
        varying vec2 vLocalUv;
        varying vec2 vFrame;
        varying float vFlipX;
        varying float vFlash;
        varying float vOutline;
        varying float vOpacity;

        void main() {
          vLocalUv = uv;
          vOpacity = opacity;
          vFrame = vec2(mod(spriteIndex, cols), floor(spriteIndex / cols));
          vFlipX = flipX;
          vFlash = flash;
          vOutline = outline;

          vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform sampler2D map;
        uniform float cols;
        uniform float rows;

        varying vec2 vLocalUv;
        varying vec2 vFrame;
        varying float vFlipX;
        varying float vFlash;
        varying float vOutline;
        varying float vOpacity;

        const vec3 OUTLINE_COLOR = vec3(0.16, 0.5, 1.0);
        const vec3 ELITE_OUTLINE_COLOR = vec3(0.9, 0.16, 0.2);
        // Outline thickness as a fraction of the frame.
        const float OUTLINE_WIDTH = 0.022;

        // Texel of this sprite's frame; transparent outside the frame, so a
        // neighbouring frame of the sheet never bleeds in.
        vec4 frameTexel(vec2 local) {
          if (local.x < 0.0 || local.x > 1.0 || local.y < 0.0 || local.y > 1.0) {
            return vec4(0.0);
          }
          if (vFlipX > 0.5) local.x = 1.0 - local.x;
          vec2 uv = vec2(
            (vFrame.x + local.x) / cols,
            1.0 - (vFrame.y + 1.0 - local.y) / rows
          );
          return texture2D(map, uv);
        }

        void main() {
          vec4 texColor = frameTexel(vLocalUv);

          if (texColor.a < 0.05) {
            if (vOutline < 0.5) discard;
            // An empty pixel right next to the sprite becomes the outline.
            float near = 0.0;
            for (int i = 0; i < 8; i++) {
              float angle = float(i) * 0.7853982;
              vec2 offset = vec2(cos(angle), sin(angle)) * OUTLINE_WIDTH;
              near = max(near, frameTexel(vLocalUv + offset).a);
            }
            if (near < 0.5) discard;
            // 1: a miniboss (blue). 2: an elite (red).
            gl_FragColor = vec4(
              vOutline > 1.5 ? ELITE_OUTLINE_COLOR : OUTLINE_COLOR,
              1.0
            );
          } else {
            // Blend toward white for hit flash
            texColor.rgb = mix(texColor.rgb, vec3(1.0), clamp(vFlash, 0.0, 1.0));
            gl_FragColor = texColor;
          }
          gl_FragColor.a *= vOpacity;
          #include <colorspace_fragment>
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
    });
  }, [texture, cols, rows]);

  // Persistent attributes to avoid re-creating them every frame
  const spriteIndicesAttr = useMemo(
    () => new THREE.InstancedBufferAttribute(new Float32Array(maxInstances), 1),
    [maxInstances],
  );
  const flipXValuesAttr = useMemo(
    () => new THREE.InstancedBufferAttribute(new Float32Array(maxInstances), 1),
    [maxInstances],
  );
  const flashValuesAttr = useMemo(
    () => new THREE.InstancedBufferAttribute(new Float32Array(maxInstances), 1),
    [maxInstances],
  );
  const outlineValuesAttr = useMemo(
    () => new THREE.InstancedBufferAttribute(new Float32Array(maxInstances), 1),
    [maxInstances],
  );
  const opacityValuesAttr = useMemo(
    () => new THREE.InstancedBufferAttribute(new Float32Array(maxInstances), 1),
    [maxInstances],
  );

  // Initialize attributes on geometry once
  useEffect(() => {
    if (!meshRef.current) return;
    const geometry = meshRef.current.geometry;
    geometry.setAttribute("spriteIndex", spriteIndicesAttr);
    geometry.setAttribute("flipX", flipXValuesAttr);
    geometry.setAttribute("flash", flashValuesAttr);
    geometry.setAttribute("outline", outlineValuesAttr);
    geometry.setAttribute("opacity", opacityValuesAttr);
  }, [
    spriteIndicesAttr,
    flipXValuesAttr,
    flashValuesAttr,
    outlineValuesAttr,
    opacityValuesAttr,
  ]);

  const syncMeshNow = useCallback(() => {
    if (!instancesRef || !meshRef.current) return;
    const inst = instancesRef.current;
    if (!inst) return;
    updateMeshFromInstances(
      meshRef.current,
      inst,
      maxInstances,
      spriteIndicesAttr,
      flipXValuesAttr,
      flashValuesAttr,
      outlineValuesAttr,
      opacityValuesAttr,
    );
  }, [
    instancesRef,
    maxInstances,
    spriteIndicesAttr,
    flipXValuesAttr,
    flashValuesAttr,
    outlineValuesAttr,
    opacityValuesAttr,
  ]);

  // When instancesRef: update mesh in useFrame (no React rerenders)
  useFrame(() => {
    syncMeshNow();
  });

  // When instances (no instancesRef): update mesh in useEffect
  useEffect(() => {
    if (instancesRef || !instances || !meshRef.current) return;
    updateMeshFromInstances(
      meshRef.current,
      instances,
      maxInstances,
      spriteIndicesAttr,
      flipXValuesAttr,
      flashValuesAttr,
      outlineValuesAttr,
      opacityValuesAttr,
    );
  }, [
    instancesRef,
    instances,
    maxInstances,
    textureUrl,
    spriteIndicesAttr,
    flipXValuesAttr,
    flashValuesAttr,
    outlineValuesAttr,
    opacityValuesAttr,
  ]);

  return {
    meshRef,
    material,
    syncMeshNow,
  };
}
