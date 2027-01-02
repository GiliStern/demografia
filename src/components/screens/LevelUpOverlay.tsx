import { useEffect, useState } from "react";
import { styled } from "@linaria/react";
import { useSessionStore } from "@/store/sessionStore";
import { canBanish } from "@/store/gameStore";
import { PauseReason } from "@/types";
import { UI_STRINGS } from "@/data/config/ui";
import { playSfx } from "@/utils/assets/audioManager";
import { floorPickupSprites, sfx } from "@/assets/assetPaths";
import { FLOOR_PICKUPS } from "@/data/config/floorPickups";
import { FloorPickupId } from "@/types";
import { IconSlot } from "../ui/IconSlot";
import { Screen } from "../ui/Screen";
import { Button } from "../ui/Button";
import { describeUpgradeChoice } from "./upgradeChoiceView";

const Choices = styled.div`
  display: flex;
  flex-direction: column;
  gap: calc(var(--px) * 4);
  width: min(620px, 100%);
`;

const Choice = styled.button`
  display: flex;
  align-items: center;
  gap: calc(var(--px) * 4);
  padding: calc(var(--px) * 3);
  border: 0;
  background: var(--c-panel);
  box-shadow: var(--frame-raised);
  text-align: start;
  cursor: pointer;
  touch-action: manipulation;

  &:hover,
  &:focus-visible {
    background: var(--c-panel-hi);
    outline: var(--px) solid var(--c-gold);
    outline-offset: var(--px);
  }

  &:active {
    transform: translateY(var(--px));
  }

  &:disabled {
    opacity: 0.4;
    cursor: default;
  }

  /* Picking what to banish: the cards turn red. */
  &[data-banish="true"]:not(:disabled) {
    box-shadow:
      var(--frame-raised),
      0 0 0 calc(var(--px) * 2) var(--c-red);
  }

  /* A chest gift is framed in gold. */
  &[data-chest="true"] {
    box-shadow:
      var(--frame-raised),
      0 0 0 calc(var(--px) * 2) var(--c-gold);
  }
`;

const Text = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--px);
`;

const Name = styled.span`
  font-size: var(--fs-md);
  font-weight: 800;
  line-height: 1;
`;

const Detail = styled.span`
  color: var(--c-muted);
  font-size: var(--fs-sm);
`;

const Tag = styled.span`
  flex-shrink: 0;
  padding: var(--px) calc(var(--px) * 2);
  background: var(--c-blue);
  color: var(--c-ink);
  font-size: var(--fs-sm);
  font-weight: 800;
  line-height: 1;

  &[data-tone="new"] {
    background: var(--c-green);
  }

  &[data-tone="evolution"] {
    background: var(--c-gold);
    animation: evolution-blink 0.6s steps(2) infinite;
  }

  @keyframes evolution-blink {
    50% {
      background: var(--c-text);
    }
  }
`;

/** Shown only for a chest, so it never reads as a plain level-up. */
const ChestBanner = styled.div`
  display: flex;
  align-items: center;
  gap: calc(var(--px) * 4);
  width: min(620px, 100%);
  box-sizing: border-box;
  padding: calc(var(--px) * 3) calc(var(--px) * 4);
  background: var(--c-gold-lo);
  box-shadow:
    inset var(--px) var(--px) 0 var(--c-gold-hi),
    inset calc(var(--px) * -1) calc(var(--px) * -1) 0 var(--c-ink),
    0 0 0 var(--px) var(--c-ink);
  color: var(--c-ink);

  img {
    width: 72px;
    height: 72px;
    image-rendering: pixelated;
    animation: chest-bounce 0.6s steps(2) infinite;
  }

  @keyframes chest-bounce {
    50% {
      transform: translateY(calc(var(--px) * -2));
    }
  }
`;

const BannerText = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--px);
  color: var(--c-gold-hi);
  font-size: var(--fs-md);
  font-weight: 800;
  line-height: 1.1;
  text-shadow: var(--text-shadow);
`;

const BannerGold = styled.span`
  color: var(--c-text);
  font-size: var(--fs-sm);
`;

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: calc(var(--px) * 3);
  width: min(620px, 100%);
`;

const Empty = styled.p`
  margin: 0;
  color: var(--c-muted);
`;

export const LevelUpOverlay = () => {
  const isOpen = useSessionStore(
    (state) => state.pauseReason === PauseReason.LevelUp,
  );
  const upgradeChoices = useSessionStore((state) => state.upgradeChoices);
  const fromChest = useSessionStore((state) => state.upgradeFromChest);
  const applyUpgrade = useSessionStore((state) => state.applyUpgrade);
  const rerollUpgrades = useSessionStore((state) => state.rerollUpgrades);
  const skipUpgrade = useSessionStore((state) => state.skipUpgrade);
  const banishUpgrade = useSessionStore((state) => state.banishUpgrade);
  const rerollsLeft = useSessionStore((state) => state.rerollsLeft);
  const skipsLeft = useSessionStore((state) => state.skipsLeft);
  const banishesLeft = useSessionStore((state) => state.banishesLeft);
  const [isBanishing, setIsBanishing] = useState(false);

  // A new set of choices always starts in the normal picking mode.
  useEffect(() => {
    setIsBanishing(false);
  }, [upgradeChoices]);

  useEffect(() => {
    if (isOpen) playSfx(sfx.levelUp);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <Screen
      overlay
      title={fromChest ? UI_STRINGS.chest.title : UI_STRINGS.level_up.title}
      subtitle={
        fromChest
          ? UI_STRINGS.chest.choose_one
          : isBanishing
            ? UI_STRINGS.level_up.banish_pick
            : UI_STRINGS.level_up.choose_one
      }
      focusKey={upgradeChoices}
    >
      {fromChest && (
        <ChestBanner>
          <img src={floorPickupSprites.chest} alt="" />
          <BannerText>
            {UI_STRINGS.chest.banner}
            <BannerGold>
              +{FLOOR_PICKUPS[FloorPickupId.Chest]?.goldAmount ?? 0}{" "}
              {UI_STRINGS.chest.gold_suffix}
            </BannerGold>
          </BannerText>
        </ChestBanner>
      )}
      {upgradeChoices.length === 0 && (
        <Empty>{UI_STRINGS.level_up.no_upgrades}</Empty>
      )}
      <Choices>
        {upgradeChoices.map((choice) => {
          const view = describeUpgradeChoice(choice);
          if (!view) return null;
          return (
            <Choice
              key={view.key}
              type="button"
              onClick={() =>
                isBanishing ? banishUpgrade(choice) : applyUpgrade(choice)
              }
              disabled={isBanishing && !canBanish(choice)}
              data-banish={isBanishing}
              data-chest={fromChest}
            >
              <IconSlot src={view.iconUrl} size={64} />
              <Text>
                <Name>{view.name}</Name>
                {view.detail && <Detail>{view.detail}</Detail>}
              </Text>
              <Tag data-tone={fromChest ? "evolution" : view.tone}>
                {fromChest && view.tone !== "evolution"
                  ? UI_STRINGS.chest.gift_tag
                  : view.tag}
              </Tag>
            </Choice>
          );
        })}
      </Choices>
      {!fromChest && upgradeChoices.length > 0 && (
        <Actions>
          <Button
            type="button"
            onClick={rerollUpgrades}
            disabled={rerollsLeft <= 0 || isBanishing}
          >
            {UI_STRINGS.level_up.reroll} ({rerollsLeft})
          </Button>
          <Button
            type="button"
            onClick={skipUpgrade}
            disabled={skipsLeft <= 0 || isBanishing}
          >
            {UI_STRINGS.level_up.skip} ({skipsLeft})
          </Button>
          <Button
            type="button"
            tone={isBanishing ? "danger" : "secondary"}
            onClick={() => setIsBanishing((value) => !value)}
            disabled={banishesLeft <= 0}
          >
            {isBanishing
              ? UI_STRINGS.level_up.banish_cancel
              : `${UI_STRINGS.level_up.banish} (${banishesLeft})`}
          </Button>
        </Actions>
      )}
    </Screen>
  );
};
