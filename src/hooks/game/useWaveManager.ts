import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useSessionStore } from "@/store/sessionStore";
import { createStageDirector } from "@/simulation/stageDirector";

/** Runs the stage's timeline (see stageDirector) while the game is played. */
export function useWaveManager(): void {
  const directorRef = useRef(createStageDirector());
  const prevRunningRef = useRef(false);

  const isPaused = useSessionStore((state) => state.isPaused);
  const isRunning = useSessionStore((state) => state.isRunning);

  useEffect(() => {
    if (isRunning && !prevRunningRef.current) directorRef.current.reset();
    prevRunningRef.current = isRunning;
  }, [isRunning]);

  useFrame((_, delta) => {
    if (isPaused || !isRunning) return;
    directorRef.current.tick(delta);
  });
}
