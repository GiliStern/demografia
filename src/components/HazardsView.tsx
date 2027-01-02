import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group, Mesh, MeshBasicMaterial } from "three";
import { getHazardManager } from "@/simulation/hazardManager";

/** Hazards drawn at once; a barrage marks far fewer. */
const POOL_SIZE = 24;
// On the ground: above the tiles, under the characters.
const HAZARD_Z = -0.05;
const WARNING_COLOR = "#e5484d";
const BLAST_COLOR = "#ffc83d";

/**
 * Draws the marked spots of a barrage: a faint red disc the size of the
 * blast, a darker disc growing inside it as the time runs out, then a flash.
 */
export const HazardsView = () => {
  const groupRef = useRef<Group>(null);

  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;
    const hazards = getHazardManager().getHazards();
    for (let i = 0; i < POOL_SIZE; i++) {
      const slot = group.children[i] as Group | undefined;
      if (!slot) continue;
      const hazard = hazards[i];
      slot.visible = hazard !== undefined;
      if (!hazard) continue;

      slot.position.set(hazard.x, hazard.y, HAZARD_Z);
      const area = slot.children[0] as Mesh;
      const fill = slot.children[1] as Mesh;
      const areaMaterial = area.material as MeshBasicMaterial;
      const fillMaterial = fill.material as MeshBasicMaterial;
      area.scale.setScalar(hazard.radius);

      if (hazard.exploded) {
        areaMaterial.color.set(BLAST_COLOR);
        areaMaterial.opacity = 0.9;
        fill.visible = false;
      } else {
        const progress = Math.min(1, hazard.elapsed / hazard.delay);
        areaMaterial.color.set(WARNING_COLOR);
        areaMaterial.opacity = 0.25;
        fill.visible = true;
        fill.scale.setScalar(Math.max(0.001, hazard.radius * progress));
        fillMaterial.opacity = 0.55;
      }
    }
  });

  return (
    <group ref={groupRef}>
      {Array.from({ length: POOL_SIZE }, (_, i) => (
        <group key={i} visible={false}>
          <mesh>
            <circleGeometry args={[1, 24]} />
            <meshBasicMaterial
              color={WARNING_COLOR}
              transparent
              opacity={0.25}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0, 0.01]}>
            <circleGeometry args={[1, 24]} />
            <meshBasicMaterial
              color={WARNING_COLOR}
              transparent
              opacity={0.55}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
};
