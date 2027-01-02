import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, Object3D, type InstancedMesh } from "three";
import { useSessionStore } from "@/store/sessionStore";
import { getParticleManager, PARTICLES } from "@/simulation/particleManager";

// Above the enemies, under the damage numbers.
const PARTICLE_Z = 0.5;

/** Draws the death specks: one instanced square each, shrinking as it ages. */
export const DeathParticles = () => {
  const meshRef = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const color = useMemo(() => new Color(), []);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const manager = getParticleManager();
    const { isPaused, isRunning } = useSessionStore.getState();
    if (isRunning && !isPaused) manager.tick(Math.min(delta, 0.1));

    const particles = manager.getParticles();
    const count = Math.min(particles.length, PARTICLES.max);
    for (let i = 0; i < count; i++) {
      const particle = particles[i];
      if (!particle) continue;
      const left = 1 - particle.age / particle.life;
      dummy.position.set(particle.x, particle.y, PARTICLE_Z);
      dummy.scale.setScalar(particle.size * Math.max(0.2, left));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, color.set(particle.color));
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, PARTICLES.max]}
      frustumCulled={false}
    >
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
};
