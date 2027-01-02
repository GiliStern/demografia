import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Object3D, type InstancedMesh } from "three";
import { getEnemyShotManager } from "@/simulation/enemyShotManager";

/** Shots drawn at once; the ranged enemies fire far fewer. */
const POOL_SIZE = 96;
// Over the enemies, so a shot is never hidden behind the crowd.
const SHOT_Z = 0.6;
const SHOT_COLOR = "#ff4d8d";
const CORE_COLOR = "#ffffff";

/**
 * Draws the enemies' shots: a pink diamond with a white core, pulsing a
 * little so it reads as a threat against the busy street.
 */
export const EnemyShotsView = () => {
  const outerRef = useRef<InstancedMesh>(null);
  const coreRef = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);

  useFrame(({ clock }) => {
    const outer = outerRef.current;
    const core = coreRef.current;
    if (!outer || !core) return;
    const shots = getEnemyShotManager().getShots();
    const count = Math.min(shots.length, POOL_SIZE);
    const pulse = 1 + Math.sin(clock.elapsedTime * 14) * 0.12;
    for (let i = 0; i < count; i++) {
      const shot = shots[i];
      if (!shot) continue;
      dummy.rotation.set(0, 0, Math.PI / 4);
      dummy.position.set(shot.x, shot.y, SHOT_Z);
      dummy.scale.setScalar(shot.radius * 2 * pulse);
      dummy.updateMatrix();
      outer.setMatrixAt(i, dummy.matrix);
      dummy.position.z = SHOT_Z + 0.01;
      dummy.scale.setScalar(shot.radius * 0.9);
      dummy.updateMatrix();
      core.setMatrixAt(i, dummy.matrix);
    }
    outer.count = count;
    core.count = count;
    outer.instanceMatrix.needsUpdate = true;
    core.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <instancedMesh
        ref={outerRef}
        args={[undefined, undefined, POOL_SIZE]}
        frustumCulled={false}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color={SHOT_COLOR} toneMapped={false} />
      </instancedMesh>
      <instancedMesh
        ref={coreRef}
        args={[undefined, undefined, POOL_SIZE]}
        frustumCulled={false}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color={CORE_COLOR} toneMapped={false} />
      </instancedMesh>
    </>
  );
};
