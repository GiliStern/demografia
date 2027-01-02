import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { sprites } from "@/assets/assetPaths";
import { useSessionStore } from "@/store/sessionStore";
import { getGameplayContext } from "@/simulation/gameplayContext";
import { getXpOrbManager } from "@/simulation/xpOrbManager";
import {
  InstancedSprite,
  type InstanceData,
  type InstancedSpriteHandle,
} from "./InstancedSprite";

const ORB_SPRITE_FRAME_SIZE = 36;
const ORB_SCALE = 0.6;
const ORB_ATTRACTED_SCALE = 0.8;
/** Orbs drawn at once. Only on-screen orbs are drawn, so this is a safety cap. */
const MAX_VISIBLE_ORBS = 1000;
/** World units past the screen edge at which an orb is still drawn. */
const CULL_MARGIN = 1;
/** Orbs draw over the other sprites, which all share z = 0. */
const ORB_RENDER_ORDER = 1;

/**
 * XpOrbsManager - Runs the XP orb simulation and draws every visible orb in a
 * single instanced mesh. Orbs have no React components or physics bodies.
 */
export const XpOrbsManager = () => {
  const isPaused = useSessionStore((state) => state.isPaused);
  const isRunning = useSessionStore((state) => state.isRunning);

  const manager = getXpOrbManager();
  const spriteRef = useRef<InstancedSpriteHandle>(null);
  const instancesRef = useRef<InstanceData[] | undefined>([]);
  // Instance objects are reused across frames; only the array length changes.
  const instancePoolRef = useRef<InstanceData[]>([]);

  useFrame((_state, delta) => {
    const ctx = getGameplayContext();
    if (isRunning && !isPaused) {
      manager.tick(delta, ctx.getXpOrbTickContext());
    }

    // Rebuilt even while paused or stopped, so a reset clears the mesh.
    const playerPosition = ctx.getPlayerPosition();
    const viewportBounds = ctx.getViewportBounds();
    const maxDx = viewportBounds
      ? viewportBounds.halfWidth + CULL_MARGIN
      : Infinity;
    const maxDy = viewportBounds
      ? viewportBounds.halfHeight + CULL_MARGIN
      : Infinity;

    const pool = instancePoolRef.current;
    const instances = instancesRef.current ?? [];
    let count = 0;
    manager.forEachOrb((orb) => {
      if (count >= MAX_VISIBLE_ORBS) return;
      if (
        Math.abs(orb.position.x - playerPosition.x) > maxDx ||
        Math.abs(orb.position.y - playerPosition.y) > maxDy
      ) {
        return;
      }
      const instance = (pool[count] ??= {
        position: [0, 0, 0],
        scale: ORB_SCALE,
        spriteIndex: 0,
      });
      instance.position[0] = orb.position.x;
      instance.position[1] = orb.position.y;
      instance.scale = orb.isAttracted ? ORB_ATTRACTED_SCALE : ORB_SCALE;
      instances[count] = instance;
      count++;
    });
    instances.length = count;
    instancesRef.current = instances;
    spriteRef.current?.syncMesh();
  });

  return (
    <InstancedSprite
      ref={spriteRef}
      textureUrl={sprites.xp}
      instancesRef={instancesRef}
      spriteFrameSize={ORB_SPRITE_FRAME_SIZE}
      maxInstances={MAX_VISIBLE_ORBS}
      renderOrder={ORB_RENDER_ORDER}
    />
  );
};
