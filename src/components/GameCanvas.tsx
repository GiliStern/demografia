import { Canvas } from "@react-three/fiber";
import { OrthographicCamera } from "@react-three/drei";
import { Physics } from "@react-three/rapier";
import { Suspense } from "react";
import { styled } from "@linaria/react";

import { Player } from "./Player";
import { ActiveWeapons } from "./weapons/ActiveWeapons";
import { WaveManager } from "./WaveManager";
import { BatchedEnemyRenderer } from "./BatchedEnemyRenderer";
import { InfiniteBackground } from "./InfiniteBackground";
import { LevelUpOverlay } from "./screens/LevelUpOverlay";
import { GameLoop } from "./GameLoop";
import { XpOrbsManager } from "./XpOrbsManager";
import { FloorPickupsManager } from "./FloorPickupsManager";
import { BatchedProjectileRenderer } from "./BatchedProjectileRenderer";
import { MetersManager } from "./MetersManager";
import { FloatingDamageNumbers } from "./FloatingDamageNumbers";
import { VIEWPORT_CONFIG } from "../data/config/viewportConfig";
import { useSessionStore } from "@/store/sessionStore";

const CanvasContainer = styled.div`
  width: 100vw;
  height: 100vh;
  position: relative;

  &[data-interactive="false"] {
    pointer-events: none;
  }
`;

interface GameCanvasProps {
  /** False while a menu is on top, so the canvas ignores pointer input. */
  interactive: boolean;
}

export const GameCanvas = ({ interactive }: GameCanvasProps) => {
  const isPaused = useSessionStore((state) => state.isPaused);
  const isRunning = useSessionStore((state) => state.isRunning);
  const physicsPaused = !isRunning || isPaused;

  return (
    <CanvasContainer data-interactive={interactive}>
      <Canvas
        shadows={false}
        dpr={1}
        frameloop="always"
        gl={{ antialias: false }}
      >
        <color attach="background" args={["#111"]} />
        <Suspense fallback={null}>
          <GameLoop />
          <OrthographicCamera
            makeDefault
            position={[0, 0, 10]}
            zoom={VIEWPORT_CONFIG.CAMERA_ZOOM}
            near={0.1}
            far={1000}
          />
          <ambientLight intensity={0.5} />
          <directionalLight position={[10, 10, 5]} intensity={1} />

          <InfiniteBackground />
          <Physics gravity={[0, 0, 0]} paused={physicsPaused}>
            <Player />
            <ActiveWeapons />
            <WaveManager />
            <XpOrbsManager />
            <FloorPickupsManager />
          </Physics>
          {/* Batched rendering outside physics - run projectiles first (damage), then enemies (movement + death), then meters */}
          <BatchedProjectileRenderer />
          <BatchedEnemyRenderer />
          <MetersManager />
          <FloatingDamageNumbers />
        </Suspense>
      </Canvas>
      <LevelUpOverlay />
    </CanvasContainer>
  );
};
