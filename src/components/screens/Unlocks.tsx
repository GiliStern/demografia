import { useEffect, useState } from "react";
import { styled } from "@linaria/react";
import { ArrowRight } from "lucide-react";
import { icons } from "@/assets/assetPaths";
import { UI_STRINGS } from "@/data/config/ui";
import { QUESTS } from "@/data/config/unlocks";
import { useProgressStore } from "@/store/progressStore";
import { getRewardView } from "@/utils/meta/rewardView";
import { Button } from "../ui/Button";
import { CodexCard, CodexGrid } from "../ui/Codex";
import { CoinCounter } from "../ui/CoinCounter";
import { Screen } from "../ui/Screen";

interface UnlocksProps {
  onBack: () => void;
}

const Reward = styled.span`
  color: var(--c-gold);
  font-size: var(--fs-xs);
  font-weight: 700;
`;

/**
 * The secret quests. A finished quest shows what was done and what it opened;
 * the rest stay "???" so the player finds them by playing.
 */
export const Unlocks = ({ onBack }: UnlocksProps) => {
  const completed = useProgressStore((state) => state.completedQuests);
  const coins = useProgressStore((state) => state.coins);
  const markQuestsSeen = useProgressStore((state) => state.markQuestsSeen);
  // The quests finished since the last visit stay marked while the screen is open.
  const [fresh] = useState(() => useProgressStore.getState().unseenQuests);

  useEffect(markQuestsSeen, [markQuestsSeen]);

  const done = QUESTS.filter((quest) => completed.includes(quest.id));
  // The finished ones first, so a new achievement is never below the fold.
  const ordered = [
    ...done,
    ...QUESTS.filter((quest) => !completed.includes(quest.id)),
  ];

  return (
    <Screen
      title={`${UI_STRINGS.unlocks.title} ${done.length}/${QUESTS.length}`}
      subtitle={UI_STRINGS.unlocks.subtitle}
      corner={<CoinCounter amount={coins} />}
      footer={
        <Button onClick={onBack}>
          <ArrowRight aria-hidden /> {UI_STRINGS.common.back}
          </Button>
      }
    >
      <CodexGrid>
        {ordered.map((quest) => {
          if (!completed.includes(quest.id)) {
            return (
              <CodexCard
                key={quest.id}
                iconUrl={icons.lock}
                name={UI_STRINGS.unlocks.secret}
                detail={UI_STRINGS.unlocks.secret_hint}
                locked
              />
            );
          }
          const reward = quest.reward && getRewardView(quest.reward);
          return (
            <CodexCard
              key={quest.id}
              iconUrl={reward?.iconUrl ?? icons.coin}
              name={quest.name_he}
              detail={quest.description_he}
              highlight={fresh.includes(quest.id)}
            >
              <Reward>
                {reward && `${UI_STRINGS.unlocks.opens}: ${reward.name} · `}
                {quest.gold} {UI_STRINGS.chest.gold_suffix}
              </Reward>
            </CodexCard>
          );
        })}
      </CodexGrid>
    </Screen>
  );
};
