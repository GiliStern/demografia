import { ArrowRight } from "lucide-react";
import { ENEMIES } from "@/data/config/enemies";
import { UI_STRINGS } from "@/data/config/ui";
import { useProgressStore } from "@/store/progressStore";
import { Button } from "../ui/Button";
import { CodexCard, CodexGrid } from "../ui/Codex";
import { SpritePortrait } from "../ui/SpritePortrait";
import { Screen } from "../ui/Screen";

interface BestiaryProps {
  onBack: () => void;
}

const ENEMY_LIST = Object.values(ENEMIES);

/** The sticker album: every enemy beaten at least once, with its numbers. */
export const Bestiary = ({ onBack }: BestiaryProps) => {
  const kills = useProgressStore((state) => state.stats.killsByEnemy);
  const seen = ENEMY_LIST.filter((enemy) => (kills[enemy.id] ?? 0) > 0).length;
  const strings = UI_STRINGS.bestiary;

  return (
    <Screen
      title={`${strings.title} ${seen}/${ENEMY_LIST.length}`}
      subtitle={strings.subtitle}
      footer={
        <Button onClick={onBack}>
          <ArrowRight aria-hidden /> {UI_STRINGS.common.back}
        </Button>
      }
    >
      <CodexGrid>
        {ENEMY_LIST.map((enemy) => {
          const count = kills[enemy.id] ?? 0;
          const portrait = (
            <SpritePortrait
              src={enemy.sprite_config.textureUrl}
              frameSize={enemy.sprite_config.spriteFrameSize ?? 200}
              locked={count === 0}
            />
          );
          if (count === 0) {
            return (
              <CodexCard
                key={enemy.id}
                portrait={portrait}
                name={UI_STRINGS.unlocks.secret}
                detail={UI_STRINGS.unlocks.secret_hint}
                locked
              />
            );
          }
          const { hp, damage, speed, xpDrop } = enemy.stats;
          return (
            <CodexCard
              key={enemy.id}
              portrait={portrait}
              name={enemy.name_he}
              detail={`${strings.kills}: ${count}`}
            >
              <span>
                {strings.hp} {hp} · {strings.damage} {damage} · {strings.speed}{" "}
                {speed} · {strings.xp} {xpDrop}
              </span>
            </CodexCard>
          );
        })}
      </CodexGrid>
    </Screen>
  );
};
