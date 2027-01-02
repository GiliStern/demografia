import { Canvas, useThree } from "@react-three/fiber";
import { OrthographicCamera } from "@react-three/drei";
import { Suspense, useLayoutEffect } from "react";
import { styled } from "@linaria/react";

import { Player } from "./Player";
import { WeaponViews } from "./weapons/WeaponViews";
import { WaveManager } from "./WaveManager";
import { BatchedEnemyRenderer } from "./BatchedEnemyRenderer";
import { InfiniteBackground } from "./InfiniteBackground";
import { DeathParticles } from "./DeathParticles";
import { EnemyShotsView } from "./EnemyShotsView";
import { ChestOverlay } from "./screens/ChestOverlay";
import { LevelUpOverlay } from "./screens/LevelUpOverlay";
import { GameLoop } from "./GameLoop";
import { XpOrbsManager } from "./XpOrbsManager";
import { FloorPickupsManager } from "./FloorPickupsManager";
import { BatchedProjectileRenderer } from "./BatchedProjectileRenderer";
import { MetersManager } from "./MetersManager";
import { ObstaclesView } from "./ObstaclesView";
import { HazardsView } from "./HazardsView";
import { FloatingDamageNumbers } from "./FloatingDamageNumbers";
import { getCameraZoom } from "../utils/rendering/cameraZoom";
import { capClockDelta } from "../utils/app/frameTime";

const CanvasContainer = styled.div`
  width: 100%;
  height: 100%;
  position: relative;

  &[data-interactive="false"] {
    pointer-events: none;
  }
`;

/** The game camera; its zoom follows the canvas size (zoomed out on a phone). */
const GameCamera = () => {
  const size = useThree((state) => state.size);
  const camera = useThree((state) => state.camera);
  const zoom = getCameraZoom(size);

  useLayoutEffect(() => {
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
  }, [camera, zoom]);

  return (
    <OrthographicCamera
      makeDefault
      position={[0, 0, 10]}
      zoom={zoom}
      near={0.1}
      far={1000}
    />
  );
};

interface GameCanvasProps {
  /** False while a menu is on top, so the canvas ignores pointer input. */
  interactive: boolean;
}

export const GameCanvas = ({ interactive }: GameCanvasProps) => {
  return (
    <CanvasContainer data-interactive={interactive}>
      <Canvas
        shadows={false}
        dpr={1}
        frameloop="always"
        gl={{ antialias: false }}
        onCreated={({ clock }) => capClockDelta(clock)}
      >
        <color attach="background" args={["#111"]} />
        <Suspense fallback={null}>
          <GameLoop />
          <GameCamera />
          <ambientLight intensity={0.5} />
          <directionalLight position={[10, 10, 5]} intensity={1} />

          <InfiniteBackground />
          <HazardsView />
          <ObstaclesView />
          <Player />
          <WeaponViews />
          <WaveManager />
          <XpOrbsManager />
          <FloorPickupsManager />
          {/* Order matters: projectiles first (damage), then enemies (movement + death), then meters */}
          <BatchedProjectileRenderer />
          <BatchedEnemyRenderer />
          <MetersManager />
          <EnemyShotsView />
          <DeathParticles />
          <FloatingDamageNumbers />
        </Suspense>
      </Canvas>
      <LevelUpOverlay />
      <ChestOverlay />
    </CanvasContainer>
  );
};
