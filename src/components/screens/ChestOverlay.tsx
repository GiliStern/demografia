import { useEffect, useState } from "react";
import { styled } from "@linaria/react";
import { useSessionStore, type ChestReward } from "@/store/sessionStore";
import { UI_STRINGS } from "@/data/config/ui";
import { CHEST_TIERS } from "@/data/config/chests";
import { playSfx } from "@/utils/assets/audioManager";
import { floorPickupSprites, sfx } from "@/assets/assetPaths";
import { Button } from "../ui/Button";
import { IconSlot } from "../ui/IconSlot";
import { Screen } from "../ui/Screen";
import { describeUpgradeChoice } from "./upgradeChoiceView";

/** How long the closed chest shakes before it opens. */
const SHAKE_MS = 900;

const Stage = styled.div`
  --tier: var(--c-gold-lo);
  --tier-hi: var(--c-gold-hi);

  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(var(--px) * 3);
  width: min(620px, 100%);

  &[data-tier="wood"] {
    --tier: #8a5a2b;
    --tier-hi: #d9a066;
  }

  &[data-tier="silver"] {
    --tier: #7d8aa3;
    --tier-hi: #e6ecf5;
  }

  &[data-tier="gold"] {
    --tier: var(--c-gold);
    --tier-hi: var(--c-gold-hi);
  }
`;

const TierName = styled.div`
  padding: var(--px) calc(var(--px) * 4);
  background: var(--tier);
  box-shadow: 0 0 0 var(--px) var(--c-ink);
  color: var(--c-ink);
  font-size: var(--fs-md);
  font-weight: 800;
  line-height: 1.2;
`;

const Chest = styled.img`
  width: 96px;
  height: 96px;
  image-rendering: pixelated;

  /* The sprite is a golden chest; the other tiers are tinted from it. */
  [data-tier="wood"] & {
    filter: sepia(1) saturate(1.6) hue-rotate(-18deg) brightness(0.8);
  }

  [data-tier="silver"] & {
    filter: grayscale(1) brightness(1.25);
  }

  &[data-state="closed"] {
    animation: chest-shake 0.15s steps(2) infinite;
  }

  &[data-state="open"] {
    animation: chest-pop 0.3s steps(3) 1;
  }

  @keyframes chest-shake {
    0% {
      transform: translateX(calc(var(--px) * -1)) rotate(-4deg);
    }
    100% {
      transform: translateX(var(--px)) rotate(4deg);
    }
  }

  @keyframes chest-pop {
    0% {
      transform: scale(1.5);
    }
    100% {
      transform: scale(1);
    }
  }
`;

const Gold = styled.div`
  color: var(--c-gold);
  font-size: var(--fs-md);
  font-weight: 800;
  text-shadow: var(--text-shadow);
`;

const Counter = styled.div`
  color: var(--c-text);
  font-size: var(--fs-md);
  font-weight: 800;
  line-height: 1;
`;

const Gifts = styled.div`
  display: flex;
  flex-direction: column;
  gap: calc(var(--px) * 3);
  width: 100%;
`;

const Gift = styled.button`
  display: flex;
  align-items: center;
  gap: calc(var(--px) * 4);
  padding: calc(var(--px) * 2) calc(var(--px) * 3);
  border: 0;
  background: var(--c-panel);
  box-shadow:
    var(--frame-raised),
    0 0 0 calc(var(--px) * 2) var(--tier);
  text-align: start;
  cursor: pointer;
  touch-action: manipulation;
  animation: gift-in 0.25s steps(3) 1;

  &:hover,
  &:focus-visible {
    background: var(--c-panel-hi);
    outline: var(--px) solid var(--tier-hi);
    outline-offset: calc(var(--px) * 2);
  }

  &:active {
    transform: translateY(var(--px));
  }

  @keyframes gift-in {
    0% {
      transform: scale(0.6);
      background: var(--tier-hi);
    }
    100% {
      transform: scale(1);
    }
  }
`;

const GiftText = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--px);
`;

const GiftName = styled.span`
  font-size: var(--fs-md);
  font-weight: 800;
  line-height: 1;
`;

const GiftDetail = styled.span`
  color: var(--c-muted);
  font-size: var(--fs-sm);
`;

const Tag = styled.span`
  flex-shrink: 0;
  padding: var(--px) calc(var(--px) * 2);
  background: var(--tier-hi);
  color: var(--c-ink);
  font-size: var(--fs-sm);
  font-weight: 800;
  line-height: 1;
`;

const Empty = styled.p`
  margin: 0;
  color: var(--c-muted);
`;

const ChestReveal = ({ reward }: { reward: ChestReward }) => {
  const closeChest = useSessionStore((state) => state.closeChest);
  const pickChestGift = useSessionStore((state) => state.pickChestGift);
  const [isOpen, setIsOpen] = useState(false);
  const pickNumber = reward.picksTotal - reward.picksLeft + 1;

  useEffect(() => {
    playSfx(sfx.levelUp);
    const timer = setTimeout(() => setIsOpen(true), SHAKE_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Screen
      overlay
      title={UI_STRINGS.chest.title}
      subtitle={UI_STRINGS.chest.banner}
      focusKey={isOpen ? reward.choices : null}
    >
      <Stage data-tier={reward.tier}>
        <TierName>{CHEST_TIERS[reward.tier].nameHe}</TierName>
        <Chest
          src={floorPickupSprites.chest}
          alt=""
          data-state={isOpen ? "open" : "closed"}
        />
        {!isOpen && (
          <Button onClick={() => setIsOpen(true)}>
            {UI_STRINGS.chest.open_now}
          </Button>
        )}
        {isOpen && (
          <Gold>
            <span dir="ltr">+{reward.gold}</span>{" "}
            {UI_STRINGS.chest.gold_suffix}
          </Gold>
        )}
        {isOpen && reward.picksTotal === 0 && (
          <>
            <Empty>{UI_STRINGS.chest.only_gold}</Empty>
            <Button tone="primary" onClick={closeChest}>
              {UI_STRINGS.chest.collect}
            </Button>
          </>
        )}
        {isOpen && reward.picksTotal > 0 && (
          <>
            <Counter>
              {UI_STRINGS.chest.choose_gift}
              {reward.picksTotal > 1 &&
                ` ${pickNumber} ${UI_STRINGS.chest.gift_of} ${reward.picksTotal}`}
            </Counter>
            {/* Keyed by the pick, so each new set of gifts pops in. */}
            <Gifts key={pickNumber}>
              {reward.choices.map((choice) => {
                const view = describeUpgradeChoice(choice);
                if (!view) return null;
                return (
                  <Gift
                    key={view.key}
                    type="button"
                    onClick={() => {
                      playSfx(sfx.menuClick);
                      pickChestGift(choice);
                    }}
                  >
                    <IconSlot src={view.iconUrl} size={56} />
                    <GiftText>
                      <GiftName>{view.name}</GiftName>
                      {view.detail && <GiftDetail>{view.detail}</GiftDetail>}
                    </GiftText>
                    <Tag>{view.tag}</Tag>
                  </Gift>
                );
              })}
            </Gifts>
          </>
        )}
      </Stage>
    </Screen>
  );
};

/** The chest screen: the chest shakes, opens, and offers its gifts. */
export const ChestOverlay = () => {
  const reward = useSessionStore((state) => state.chestReward);
  if (!reward) return null;
  return <ChestReveal reward={reward} />;
};
