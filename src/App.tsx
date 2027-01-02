import { useEffect, useState } from "react";
import { styled } from "@linaria/react";
import { GameCanvas } from "./components/GameCanvas";
import { InGameHUD } from "./components/hud/InGameHUD";
import { MainMenu } from "./components/screens/MainMenu";
import { GameOver } from "./components/screens/GameOver";
import { CharacterSelection } from "./components/screens/CharacterSelection";
import { UpgradeShop } from "./components/screens/UpgradeShop";
import { Leaderboard } from "./components/screens/Leaderboard";
import { TouchJoystick } from "./components/TouchJoystick";
import { useSessionStore } from "@/store/sessionStore";
import { useMobileDetection } from "./hooks/utils/useMobileDetection";
import { useUnifiedControls } from "./hooks/controls/useUnifiedControls";
import { MovementInputProvider } from "./hooks/controls/MovementInputProvider";
import { PauseReason, CharacterId } from "./types";
import "./styles/GlobalStyles";

const AppContainer = styled.div`
  position: relative;
  /* The root is sized to the visible screen (100dvh). 100vh is taller than
     that on a phone whose address bar is showing, and cut the edges off. */
  width: 100%;
  height: 100%;
`;

type MenuScreen = "main" | "characters" | "shop" | "leaderboard";

const App = () => {
  const isRunning = useSessionStore((state) => state.isRunning);
  const isGameOver = useSessionStore((state) => state.isGameOver);
  const isPaused = useSessionStore((state) => state.isPaused);
  const pauseReason = useSessionStore((state) => state.pauseReason);
  const togglePause = useSessionStore((state) => state.togglePause);
  const startGame = useSessionStore((state) => state.startGame);

  const [menuScreen, setMenuScreen] = useState<MenuScreen>("main");
  const isMobile = useMobileDetection();

  const isPlaying = isRunning && !isPaused && !isGameOver;
  const isManualPause =
    isRunning && isPaused && pauseReason === PauseReason.Manual;
  // The menus sit on top of the game whenever no run is being played.
  const showMenu = !isGameOver && (!isRunning || isManualPause);

  const movementInput = useUnifiedControls(isPlaying);

  const handleSelectCharacter = (characterId: CharacterId) => {
    setMenuScreen("main");
    startGame(characterId);
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;

      if (showMenu && menuScreen !== "main") {
        setMenuScreen("main");
        return;
      }
      if (isRunning && !isGameOver) togglePause();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isRunning, isGameOver, togglePause, showMenu, menuScreen]);

  return (
    <MovementInputProvider inputRef={movementInput.inputRef}>
      <AppContainer>
        <GameCanvas interactive={isPlaying} />
        {isPlaying && <InGameHUD />}
        {isPlaying && isMobile && (
          <TouchJoystick isVisible touchInput={movementInput.touchInput} />
        )}
        {showMenu && menuScreen === "main" && (
          <MainMenu
            onPlay={() => setMenuScreen("characters")}
            onOpenShop={() => setMenuScreen("shop")}
            onOpenLeaderboard={() => setMenuScreen("leaderboard")}
          />
        )}
        {showMenu && menuScreen === "characters" && (
          <CharacterSelection
            onSelectCharacter={handleSelectCharacter}
            onBack={() => setMenuScreen("main")}
          />
        )}
        {showMenu && menuScreen === "shop" && (
          <UpgradeShop onBack={() => setMenuScreen("main")} />
        )}
        {showMenu && menuScreen === "leaderboard" && (
          <Leaderboard onBack={() => setMenuScreen("main")} />
        )}
        {isGameOver && <GameOver />}
      </AppContainer>
    </MovementInputProvider>
  );
};

export default App;
