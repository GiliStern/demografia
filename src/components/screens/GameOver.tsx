import { styled } from "@linaria/react";
import { useSessionStore } from "@/store/sessionStore";
import { useProgressStore } from "@/store/progressStore";
import { UI_STRINGS } from "@/data/config/ui";
import { formatTime } from "@/utils/format/time";
import { useState } from "react";
import { WaveId } from "@/data/config/waves";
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
            onClick={() => startGame(characterId)}
          >
            {UI_STRINGS.common.restart}
          </Button>
          <Button size="lg" onClick={resetToMainMenu}>
            {UI_STRINGS.common.main_menu}
          </Button>
        </Buttons>

        <ScoreSubmitForm
          run={{
            characterId,
            stage: WaveId.TelAviv,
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
