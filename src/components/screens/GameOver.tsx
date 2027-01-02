import { styled } from "@linaria/react";
import { useSessionStore } from "@/store/sessionStore";
import { useProgressStore } from "@/store/progressStore";
import { UI_STRINGS } from "@/data/config/ui";
import { formatTime } from "@/utils/format/time";
import { Fragment, useState } from "react";
import { icons } from "@/assets/assetPaths";
import { WEAPONS } from "@/data/config/weaponsConfig";
import { runStats } from "@/simulation/runStats";
import type { WeaponId } from "@/types";
import { getQuest } from "@/utils/meta/quests";
import { getRewardView } from "@/utils/meta/rewardView";
import { SpriteFrame } from "../ui/SpriteFrame";
import { Button } from "../ui/Button";
import { LeaderboardTable } from "../ui/LeaderboardTable";
import { ScoreSubmitForm } from "../ui/ScoreSubmitForm";
import { Panel, Title } from "../ui/Panel";
import { Screen } from "../ui/Screen";

const Layout = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(var(--px) * 5);
  width: min(560px, 100%);
`;

const NewRecord = styled.div`
  padding: var(--px) calc(var(--px) * 4);
  background: var(--c-gold);
  color: var(--c-ink);
  box-shadow: 0 0 0 var(--px) var(--c-ink);
  font-size: var(--fs-md);
  font-weight: 800;
  animation: record-blink 0.8s steps(2) infinite;

  @keyframes record-blink {
    50% {
      background: var(--c-text);
    }
  }
`;

const Table = styled(Panel)`
  width: 100%;
  display: grid;
  grid-template-columns: 1fr auto;
  gap: calc(var(--px) * 2) calc(var(--px) * 6);
  font-size: var(--fs-md);
`;

const TableHeading = styled.div`
  grid-column: 1 / -1;
  color: var(--c-gold);
  font-weight: 800;
  text-align: center;
`;

const Label = styled.span`
  color: var(--c-muted);
`;

const Value = styled.span`
  font-weight: 800;
  direction: ltr;
  text-align: end;
`;

const Unlocked = styled(Panel)`
  width: 100%;
  display: flex;
  align-items: center;
  gap: calc(var(--px) * 3);
  padding: calc(var(--px) * 3);
  outline: var(--px) solid var(--c-gold);
  outline-offset: var(--px);
`;

const UnlockedText = styled.div`
  display: flex;
  flex-direction: column;
  gap: var(--px);
  font-size: var(--fs-xs);

  strong {
    color: var(--c-gold);
    font-size: var(--fs-sm);
  }
`;

const Buttons = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: calc(var(--px) * 5);
`;

export const GameOver = () => {
  const runTimer = useSessionStore((state) => state.runTimer);
  const gold = useSessionStore((state) => state.gold);
  const killCount = useSessionStore((state) => state.killCount);
  const gameWon = useSessionStore((state) => state.gameWon);
  const newHighScore = useSessionStore((state) => state.newHighScore);
  const characterId = useSessionStore((state) => state.selectedCharacterId);
  const startGame = useSessionStore((state) => state.startGame);
  const resetToMainMenu = useSessionStore((state) => state.resetToMainMenu);
  const highScores = useProgressStore((state) => state.highScores);
  const level = useSessionStore((state) => state.level);
  const [sentCount, setSentCount] = useState(0);
  const newQuests = useSessionStore((state) => state.newQuests);
  const stageId = useSessionStore((state) => state.stageId);
  // The tally of the run that just ended; it is replaced when the next starts.
  const [weaponRows] = useState(() => {
    const run = runStats.get();
    return Object.entries(run.damageByWeapon)
      .map(([id, damage]) => ({
        id,
        name: WEAPONS[id as WeaponId]?.name_he ?? id,
        damage: Math.round(damage),
        kills: run.killsByWeapon[id] ?? 0,
      }))
      .sort((a, b) => b.damage - a.damage);
  });

  return (
    <Screen overlay focusKey="game-over">
      <Layout>
        <Title data-tone={gameWon ? "gold" : "danger"}>
          {gameWon
            ? UI_STRINGS.game_over.you_won
            : UI_STRINGS.game_over.you_lost}
        </Title>

        {newHighScore && (
          <NewRecord>{UI_STRINGS.game_over.new_highscore}</NewRecord>
        )}

        {newQuests.map((id) => {
          const quest = getQuest(id);
          if (!quest) return null;
          const reward = quest.reward && getRewardView(quest.reward);
          return (
            <Unlocked key={id} role="status">
              <SpriteFrame src={reward?.iconUrl ?? icons.coin} size={56} />
              <UnlockedText>
                <span>{UI_STRINGS.unlocks.new_banner}</span>
                <strong>{quest.name_he}</strong>
                <span>{quest.description_he}</span>
                <span>
                  {reward && `${UI_STRINGS.unlocks.opens}: ${reward.name} · `}
                  {quest.gold} {UI_STRINGS.chest.gold_suffix}
                </span>
              </UnlockedText>
            </Unlocked>
          );
        })}

        <Table>
          <Label>{UI_STRINGS.common.time}</Label>
          <Value>{formatTime(runTimer)}</Value>
          <Label>{UI_STRINGS.game_over.kills}</Label>
          <Value>{killCount}</Value>
          <Label>{UI_STRINGS.common.gold}</Label>
          <Value>{gold}</Value>
        </Table>

        <Buttons>
          <Button
            tone="primary"
            size="lg"
            onClick={() => startGame(characterId, stageId)}
          >
            {UI_STRINGS.common.restart}
          </Button>
          <Button size="lg" onClick={resetToMainMenu}>
            {UI_STRINGS.common.main_menu}
          </Button>
        </Buttons>

        {weaponRows.length > 0 && (
          <Table>
            <TableHeading>{UI_STRINGS.game_over.weapons}</TableHeading>
            {weaponRows.map((row) => (
              <Fragment key={row.id}>
                <Label>{row.name}</Label>
                <span>
                  {UI_STRINGS.game_over.damage} {row.damage} ·{" "}
                  {UI_STRINGS.game_over.kills} {row.kills}
                </span>
              </Fragment>
            ))}
          </Table>
        )}

        <ScoreSubmitForm
          run={{
            characterId,
            stage: stageId,
            timeSeconds: runTimer,
            kills: killCount,
            level,
            won: gameWon,
          }}
          onSent={() => setSentCount((count) => count + 1)}
        />
        <LeaderboardTable refreshKey={sentCount} />

        {highScores.length > 0 && (
          <Table>
            <TableHeading>{UI_STRINGS.game_over.highscore_table}</TableHeading>
            {highScores.map((entry, index) => (
              // Scores have no id and may repeat, so the rank is the key.
              <Row key={index} rank={index + 1} entry={entry} />
            ))}
          </Table>
        )}
      </Layout>
    </Screen>
  );
};

interface RowProps {
  rank: number;
  entry: { time: number; killCount: number; gold: number };
}

const Row = ({ rank, entry }: RowProps) => (
  <>
    <Label>
      {rank}. {formatTime(entry.time)}
    </Label>
    <Value>
      {entry.killCount} {UI_STRINGS.game_over.kills}
    </Value>
  </>
);
