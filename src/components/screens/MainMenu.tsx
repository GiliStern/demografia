import { styled } from "@linaria/react";
import { useState, useSyncExternalStore } from "react";
import { Download, Lock, RefreshCw } from "lucide-react";
import { useProgressStore } from "@/store/progressStore";
import { UI_STRINGS } from "@/data/config/ui";
import { FeatureId } from "@/data/config/unlocks";
import { getUnlockState } from "@/utils/meta/quests";
import { banners } from "@/assets/assetPaths";
import { forceReload } from "@/utils/app/freshBuild";
import {
  promptInstall,
  readInstallMode,
  subscribeInstall,
} from "@/utils/app/installApp";
import { Button } from "../ui/Button";
import { CoinCounter } from "../ui/CoinCounter";
import { Screen } from "../ui/Screen";

interface MainMenuProps {
  onPlay: () => void;
  onOpenShop: () => void;
  onOpenLeaderboard: () => void;
  onOpenUnlocks: () => void;
  onOpenCollection: () => void;
  onOpenBestiary: () => void;
  onOpenOptions: () => void;
}

const Banner = styled.div`
  position: relative;
  width: min(720px, 100%);
  box-shadow: var(--frame-sunken);
  container-type: inline-size;

  img {
    display: block;
    width: 100%;
    height: auto;
    image-rendering: auto;
  }
`;

/* The title is type, not part of the picture, so it stays sharp at any size. */
const BannerTitle = styled.h1`
  position: absolute;
  inset: 0 0 auto 0;
  margin: 0;
  padding: 1cqw 0 7cqw;
  text-align: center;
  font-size: 19cqw;
  font-weight: 900;
  line-height: 0.9;
  letter-spacing: 0.02em;
  color: var(--c-gold);
  -webkit-text-stroke: 0.5cqw #1a0f3a;
  paint-order: stroke fill;
  text-shadow:
    0 0.9cqw 0 var(--c-gold-lo),
    0 1.6cqw 0 #1a0f3a,
    0 0 5cqw rgba(255, 90, 220, 0.75);
  background: linear-gradient(rgba(13, 11, 26, 0.85), rgba(13, 11, 26, 0));
  pointer-events: none;
`;

const BannerSubtitle = styled.div`
  position: absolute;
  inset: auto 0 0 0;
  padding: 5cqw 0 1cqw;
  text-align: center;
  direction: ltr;
  font-size: 4.4cqw;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #7ff2ff;
  text-shadow: 0 0.4cqw 0 #1a0f3a;
  background: linear-gradient(rgba(13, 11, 26, 0), rgba(13, 11, 26, 0.9));
  pointer-events: none;
`;

const InstallHint = styled.p`
  margin: 0;
  color: var(--c-muted);
  font-size: var(--fs-xs);
  text-align: center;
`;

const Column = styled.div`
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: calc(var(--px) * 5);
  width: min(360px, 100%);
`;

/* The secondary screens sit two to a row so the menu fits a phone. */
const Secondary = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: calc(var(--px) * 4);

  button {
    padding-inline: calc(var(--px) * 2);
    font-size: var(--fs-sm);
  }
`;

const Badge = styled.span`
  padding: 0 calc(var(--px) * 1.5);
  background: var(--c-red);
  color: var(--c-text);
  font-size: var(--fs-xs);
  font-weight: 800;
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

/** The title screen. */
export const MainMenu = ({
  onPlay,
  onOpenShop,
  onOpenLeaderboard,
  onOpenUnlocks,
  onOpenCollection,
  onOpenBestiary,
  onOpenOptions,
}: MainMenuProps) => {
  const coins = useProgressStore((state) => state.coins);
  const unseenQuests = useProgressStore((state) => state.unseenQuests.length);
  const hasBestiary = useProgressStore((state) =>
    getUnlockState(state.completedQuests).features.has(FeatureId.Bestiary),
  );
  const installMode = useSyncExternalStore(
    subscribeInstall,
    readInstallMode,
    () => "none" as const,
  );
  const [showIosHint, setShowIosHint] = useState(false);

  return (
    <Screen corner={<CoinCounter amount={coins} />} focusKey="main">
      <Banner>
        <img src={banners.main} alt="" />
        <BannerTitle>{UI_STRINGS.menu.title}</BannerTitle>
        <BannerSubtitle>{UI_STRINGS.menu.subtitle}</BannerSubtitle>
      </Banner>
      <Column>
        <Button tone="primary" size="lg" onClick={onPlay}>
          {UI_STRINGS.menu.play}
        </Button>
        <Secondary>
          <Button onClick={onOpenShop}>{UI_STRINGS.shop.short_title}</Button>
          <Button onClick={onOpenUnlocks}>
            {UI_STRINGS.menu.unlocks}
            {unseenQuests > 0 && <Badge>{unseenQuests}</Badge>}
          </Button>
          <Button onClick={onOpenCollection}>
            {UI_STRINGS.menu.collection}
          </Button>
          {/* The bestiary is a find: until then the button keeps its secret. */}
          <Button
            onClick={onOpenBestiary}
            disabled={!hasBestiary}
            aria-label={
              hasBestiary ? UI_STRINGS.menu.bestiary : UI_STRINGS.common.locked
            }
          >
            {hasBestiary ? (
              UI_STRINGS.bestiary.short_title
            ) : (
              <>
                <Lock size={16} aria-hidden /> {UI_STRINGS.unlocks.secret}
              </>
            )}
          </Button>
          <Button onClick={onOpenLeaderboard}>
            {UI_STRINGS.leaderboard.menu_button}
          </Button>
          <Button onClick={onOpenOptions}>{UI_STRINGS.menu.options}</Button>
        </Secondary>
        {installMode !== "none" && (
          <Button
            onClick={() =>
              installMode === "prompt"
                ? void promptInstall()
                : setShowIosHint((shown) => !shown)
            }
          >
            <Download size={18} aria-hidden /> {UI_STRINGS.menu.install}
          </Button>
        )}
        {installMode === "ios" && showIosHint && (
          <InstallHint role="status">{UI_STRINGS.menu.install_ios}</InstallHint>
        )}
      </Column>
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
