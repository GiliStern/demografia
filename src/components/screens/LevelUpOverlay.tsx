import { useEffect } from "react";
import { styled } from "@linaria/react";
import { useSessionStore } from "@/store/sessionStore";
import { PauseReason } from "@/types";
import { UI_STRINGS } from "@/data/config/ui";
import { playSfx } from "@/utils/assets/audioManager";
import { sfx } from "@/assets/assetPaths";
import { IconSlot } from "../ui/IconSlot";
import { Screen } from "../ui/Screen";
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

  useEffect(() => {
    if (isOpen) playSfx(sfx.levelUp);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <Screen
      overlay
      title={fromChest ? UI_STRINGS.chest.title : UI_STRINGS.level_up.title}
      subtitle={UI_STRINGS.level_up.choose_one}
      focusKey={upgradeChoices}
    >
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
              onClick={() => applyUpgrade(choice)}
            >
              <IconSlot src={view.iconUrl} size={64} />
              <Text>
                <Name>{view.name}</Name>
                {view.detail && <Detail>{view.detail}</Detail>}
              </Text>
              <Tag data-tone={view.tone}>{view.tag}</Tag>
            </Choice>
          );
        })}
      </Choices>
    </Screen>
  );
};
