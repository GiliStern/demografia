import { useEffect, useState } from "react";
import { styled } from "@linaria/react";
import { Trophy } from "lucide-react";
import { UI_STRINGS } from "@/data/config/ui";
import { getCharacter } from "@/data/config/charactersNormalized";
import { fetchTopScores, type LeaderboardEntry } from "@/services/leaderboard";
import { formatTime } from "@/utils/format/time";
import type { CharacterId } from "@/types";
import { Panel } from "./Panel";

const Box = styled(Panel)`
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: calc(var(--px) * 2);
  font-size: var(--fs-sm);
`;

const Heading = styled.div`
  color: var(--c-gold);
  font-size: var(--fs-md);
  font-weight: 800;
  text-align: center;
`;

const Note = styled.div`
  color: var(--c-muted);
  text-align: center;
`;

const Rows = styled.ol`
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: auto 1fr auto auto;
  gap: calc(var(--px) * 2) calc(var(--px) * 4);
  align-items: baseline;
`;

const Row = styled.li`
  display: contents;

  &[data-won="true"] > :nth-child(2) {
    color: var(--c-gold);
  }
`;

const Rank = styled.span`
  color: var(--c-muted);
  direction: ltr;
`;

const Name = styled.span`
  font-weight: 800;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  svg {
    width: 0.9em;
    height: 0.9em;
    vertical-align: -0.1em;
  }
`;

const Character = styled.span`
  color: var(--c-muted);
  font-weight: 400;
`;

const Cell = styled.span`
  direction: ltr;
  text-align: end;
`;

type Status = "loading" | "ready" | "error";

interface LeaderboardTableProps {
  /** Change it to load the table again, e.g. after sending a score. */
  refreshKey?: unknown;
}

/** The global top scores, loaded when it appears. */
export const LeaderboardTable = ({ refreshKey }: LeaderboardTableProps) => {
  const [status, setStatus] = useState<Status>("loading");
  const [scores, setScores] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    fetchTopScores()
      .then((rows) => {
        if (cancelled) return;
        setScores(rows);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  return (
    <Box>
      <Heading>{UI_STRINGS.leaderboard.title}</Heading>
      {status === "loading" && <Note>{UI_STRINGS.leaderboard.loading}</Note>}
      {status === "error" && <Note>{UI_STRINGS.leaderboard.error}</Note>}
      {status === "ready" && scores.length === 0 && (
        <Note>{UI_STRINGS.leaderboard.empty}</Note>
      )}
      {status === "ready" && scores.length > 0 && (
        <Rows>
          {scores.map((score, index) => (
            // Scores carry no id and may repeat, so the rank is the key.
            <Row key={index} data-won={score.won}>
              <Rank>{index + 1}.</Rank>
              <Name>
                {score.won && (
                  <Trophy aria-label={UI_STRINGS.leaderboard.won} />
                )}{" "}
                {score.playerName}{" "}
                <Character>
                  {getCharacter(score.characterId as CharacterId)?.nameHe ??
                    ""}
                </Character>
              </Name>
              <Cell>
                {score.kills} {UI_STRINGS.game_over.kills}
              </Cell>
              <Cell>{formatTime(score.timeSeconds)}</Cell>
            </Row>
          ))}
        </Rows>
      )}
    </Box>
  );
};
