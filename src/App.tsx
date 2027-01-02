import { useEffect, useState } from "react";
import { styled } from "@linaria/react";
import { GameCanvas } from "./components/GameCanvas";
import { InGameHUD } from "./components/hud/InGameHUD";
import { MainMenu } from "./components/screens/MainMenu";
import { GameOver } from "./components/screens/GameOver";
import { CharacterSelection } from "./components/screens/CharacterSelection";
import { UpgradeShop } from "./components/screens/UpgradeShop";
import { Leaderboard } from "./components/screens/Leaderboard";
import { Unlocks } from "./components/screens/Unlocks";
import { Collection } from "./components/screens/Collection";
import { Bestiary } from "./components/screens/Bestiary";
import { Options } from "./components/screens/Options";
import { StageSelection } from "./components/screens/StageSelection";
import { PauseMenu } from "./components/screens/PauseMenu";
import { FlashWarning } from "./components/screens/FlashWarning";
import { useSettingsStore } from "@/store/settingsStore";
import type { WaveId } from "@/data/config/waves";
import { TouchJoystick } from "./components/TouchJoystick";
import { useSessionStore } from "@/store/sessionStore";
import { useMobileDetection } from "./hooks/utils/useMobileDetection";
import { useUnifiedControls } from "./hooks/controls/useUnifiedControls";
import { MovementInputProvider } from "./hooks/controls/MovementInputProvider";
import { PauseReason, CharacterId } from "./types";
import { music } from "./assets/assetPaths";
import { playMusic } from "./utils/assets/audioManager";
import "./styles/GlobalStyles";

const AppContainer = styled.div`
  position: relative;
  /* The root is sized to the visible screen (100dvh). 100vh is taller than
     that on a phone whose address bar is showing, and cut the edges off. */
  width: 100%;
  height: 100%;
`;

type MenuScreen =
  | "main"
  | "characters"
  | "stage"
  | "shop"
  | "leaderboard"
  | "unlocks"
  | "collection"
  | "bestiary"
  | "options";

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

  const [characterId, setCharacterId] = useState(CharacterId.Srulik);
  const flashWarningSeen = useSettingsStore((state) => state.flashWarningSeen);

  const handleSelectCharacter = (id: CharacterId) => {
    setCharacterId(id);
    setMenuScreen("stage");
  };

  const handleSelectStage = (stageId: WaveId) => {
    setMenuScreen("main");
    startGame(characterId, stageId);
  };

  const backToMain = () => setMenuScreen("main");

  // The title theme plays on every screen outside a run.
  useEffect(() => {
    if (isRunning) return;
    playMusic(music.menuBg, true, useSettingsStore.getState().musicMuted);
  }, [isRunning, isGameOver]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;

      if (showMenu && !isManualPause && menuScreen !== "main") {
        setMenuScreen(menuScreen === "stage" ? "characters" : "main");
        return;
      }
      if (isRunning && !isGameOver) togglePause();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isRunning, isGameOver, togglePause, showMenu, menuScreen, isManualPause]);

  return (
    <MovementInputProvider inputRef={movementInput.inputRef}>
      <AppContainer>
        <GameCanvas interactive={isPlaying} />
        {isPlaying && <InGameHUD />}
        {isPlaying && isMobile && (
          <TouchJoystick isVisible touchInput={movementInput.touchInput} />
        )}
        {isManualPause && <PauseMenu />}
        {showMenu && !isManualPause && !flashWarningSeen && <FlashWarning />}
        {showMenu && !isManualPause && flashWarningSeen && (
          <>
            {menuScreen === "main" && (
              <MainMenu
                onPlay={() => setMenuScreen("characters")}
                onOpenShop={() => setMenuScreen("shop")}
                onOpenLeaderboard={() => setMenuScreen("leaderboard")}
                onOpenUnlocks={() => setMenuScreen("unlocks")}
                onOpenCollection={() => setMenuScreen("collection")}
                onOpenBestiary={() => setMenuScreen("bestiary")}
                onOpenOptions={() => setMenuScreen("options")}
              />
            )}
            {menuScreen === "characters" && (
              <CharacterSelection
                onSelectCharacter={handleSelectCharacter}
                onBack={backToMain}
              />
            )}
            {menuScreen === "stage" && (
              <StageSelection
                onSelectStage={handleSelectStage}
                onBack={() => setMenuScreen("characters")}
              />
            )}
            {menuScreen === "shop" && <UpgradeShop onBack={backToMain} />}
            {menuScreen === "leaderboard" && <Leaderboard onBack={backToMain} />}
            {menuScreen === "unlocks" && <Unlocks onBack={backToMain} />}
            {menuScreen === "collection" && <Collection onBack={backToMain} />}
            {menuScreen === "bestiary" && <Bestiary onBack={backToMain} />}
            {menuScreen === "options" && <Options onBack={backToMain} />}
          </>
        )}
        {isGameOver && <GameOver />}
      </AppContainer>
    </MovementInputProvider>
  );
};

export default App;
