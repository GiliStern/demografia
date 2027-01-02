import { styled } from "@linaria/react";
import { Music, RefreshCw, Volume2 } from "lucide-react";
import { useSessionStore } from "@/store/sessionStore";
import { useSettingsStore } from "@/store/settingsStore";
import { useProgressStore } from "@/store/progressStore";
import { UI_STRINGS } from "@/data/config/ui";
import { banners } from "@/assets/assetPaths";
import { forceReload } from "@/utils/app/freshBuild";
import { Button } from "../ui/Button";
import { CoinCounter } from "../ui/CoinCounter";
import { Panel, Title } from "../ui/Panel";
import { Screen } from "../ui/Screen";

interface MainMenuProps {
  onPlay: () => void;
  onOpenShop: () => void;
  onOpenLeaderboard: () => void;
}

const Banner = styled.img`
  width: min(720px, 100%);
  height: auto;
  box-shadow: var(--frame-sunken);
  image-rendering: auto;
`;

const Column = styled.div`
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: calc(var(--px) * 5);
  width: min(360px, 100%);
`;

const PausePanel = styled(Panel)`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(var(--px) * 6);
  padding: calc(var(--px) * 8);
`;

const SoundRow = styled.div`
  display: flex;
  justify-content: center;
  gap: calc(var(--px) * 4);

  /* A muted channel is shown struck through. */
  button[aria-pressed="true"] svg {
    opacity: 0.35;
  }
`;

/* The build id, and a tap on it loads the newest build past every cache. */
const Version = styled.button`
  position: absolute;
  display: flex;
  align-items: center;
  gap: calc(var(--px) * 1.5);
  padding: calc(var(--px) * 2);
  margin: calc(var(--px) * -2);
  border: 0;
  background: none;
  cursor: pointer;
  bottom: calc(var(--px) * 3 + env(safe-area-inset-bottom, 0px));
  left: calc(var(--px) * 3 + env(safe-area-inset-left, 0px));
  color: var(--c-muted);
  font-size: var(--fs-xs);
  direction: ltr;
`;

const SoundToggles = () => {
  const musicMuted = useSettingsStore((state) => state.musicMuted);
  const setMusicMuted = useSettingsStore((state) => state.setMusicMuted);
  const sfxMuted = useSettingsStore((state) => state.sfxMuted);
  const setSfxMuted = useSettingsStore((state) => state.setSfxMuted);

  return (
    <SoundRow>
      <Button
        size="sm"
        aria-pressed={musicMuted}
        aria-label={
          musicMuted
            ? UI_STRINGS.common.unmute_music
            : UI_STRINGS.common.mute_music
        }
        onClick={() => setMusicMuted(!musicMuted)}
      >
        <Music aria-hidden />
        {UI_STRINGS.common.music}
      </Button>
      <Button
        size="sm"
        aria-pressed={sfxMuted}
        aria-label={
          sfxMuted ? UI_STRINGS.common.unmute_sfx : UI_STRINGS.common.mute_sfx
        }
        onClick={() => setSfxMuted(!sfxMuted)}
      >
        <Volume2 aria-hidden />
        {UI_STRINGS.common.sfx}
      </Button>
    </SoundRow>
  );
};

/** The title screen, and the pause menu when a run is paused. */
export const MainMenu = ({
  onPlay,
  onOpenShop,
  onOpenLeaderboard,
}: MainMenuProps) => {
  const resumeGame = useSessionStore((state) => state.resumeGame);
  const resetToMainMenu = useSessionStore((state) => state.resetToMainMenu);
  const isPaused = useSessionStore(
    (state) => state.isRunning && state.isPaused,
  );
  const coins = useProgressStore((state) => state.coins);

  if (isPaused) {
    return (
      <Screen overlay focusKey="pause">
        <PausePanel>
          <Title data-size="md">{UI_STRINGS.common.paused}</Title>
          <Column>
            <Button tone="primary" size="lg" onClick={resumeGame}>
              {UI_STRINGS.common.resume}
            </Button>
            <Button onClick={resetToMainMenu}>
              {UI_STRINGS.common.main_menu}
            </Button>
          </Column>
          <SoundToggles />
        </PausePanel>
      </Screen>
    );
  }

  return (
    <Screen corner={<CoinCounter amount={coins} />} focusKey="main">
      <Banner src={banners.main} alt={UI_STRINGS.menu.title} />
      <Column>
        <Button tone="primary" size="lg" onClick={onPlay}>
          {UI_STRINGS.menu.play}
        </Button>
        <Button onClick={onOpenShop}>{UI_STRINGS.menu.meta_shop}</Button>
        <Button onClick={onOpenLeaderboard}>
          {UI_STRINGS.leaderboard.menu_button}
        </Button>
      </Column>
      <SoundToggles />
      <Version
        type="button"
        onClick={forceReload}
        aria-label={UI_STRINGS.menu.refresh}
        title={UI_STRINGS.menu.refresh}
      >
        <RefreshCw size={12} aria-hidden />
        {[APP_VERSION, APP_BUILD].filter(Boolean).join(" · ")}
      </Version>
    </Screen>
  );
};
