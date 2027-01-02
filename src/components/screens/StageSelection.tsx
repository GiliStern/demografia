import { styled } from "@linaria/react";
import { ArrowRight } from "lucide-react";
import { STAGES } from "@/data/config/stages";
import { UI_STRINGS } from "@/data/config/ui";
import type { WaveId } from "@/data/config/waves";
import { formatTime } from "@/utils/format/time";
import { useProgressStore } from "@/store/progressStore";
import { Button } from "../ui/Button";
import { Screen } from "../ui/Screen";

interface StageSelectionProps {
  onSelectStage: (stageId: WaveId) => void;
  onBack: () => void;
}

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: calc(var(--px) * 5);
  width: min(760px, 100%);
  padding: var(--px);
  box-sizing: border-box;
`;

const Card = styled.button`
  display: flex;
  flex-direction: column;
  gap: calc(var(--px) * 2);
  padding: calc(var(--px) * 3);
  border: 0;
  background: var(--c-panel);
  box-shadow: var(--frame-raised);
  text-align: start;
  cursor: pointer;
  touch-action: manipulation;

  &:hover:not(:disabled),
  &:focus-visible {
    background: var(--c-panel-hi);
    outline: var(--px) solid var(--c-gold);
    outline-offset: var(--px);
  }

  &:disabled {
    cursor: default;
    background: var(--c-panel-lo);
    color: var(--c-muted);
  }
`;

const Picture = styled.div`
  height: 120px;
  background: var(--c-inset) center / cover;
  box-shadow: var(--frame-sunken);
  margin: var(--px);
  image-rendering: pixelated;
`;

const Name = styled.span`
  color: var(--c-gold);
  font-size: var(--fs-md);
  font-weight: 800;
  line-height: 1;
`;

const Detail = styled.span`
  color: var(--c-muted);
  font-size: var(--fs-xs);
`;

/** Where the run takes place. A stage that is not built yet cannot be picked. */
export const StageSelection = ({ onSelectStage, onBack }: StageSelectionProps) => {
  const bestTime = useProgressStore((state) => state.stats.bestTime);

  return (
    <Screen
      title={UI_STRINGS.stage_select.title}
      footer={
        <Button onClick={onBack}>
          <ArrowRight aria-hidden /> {UI_STRINGS.common.back}
        </Button>
      }
    >
      <Grid>
        {STAGES.map((stage) => {
          const waveId = stage.waveId;
          return (
            <Card
              key={stage.id}
              type="button"
              disabled={!waveId}
              onClick={() => waveId && onSelectStage(waveId)}
            >
              <Picture
                style={
                  stage.imageUrl
                    ? { backgroundImage: `url(${stage.imageUrl})` }
                    : undefined
                }
              />
              <Name>{stage.name_he}</Name>
              <Detail>
                {waveId ? stage.description_he : UI_STRINGS.stage_select.coming_soon}
              </Detail>
              {waveId && bestTime > 0 && (
                <Detail>
                  {UI_STRINGS.game_over.highscore_table}: {formatTime(bestTime)}
                </Detail>
              )}
            </Card>
          );
        })}
      </Grid>
    </Screen>
  );
};
