import { Fragment } from "react";
import { ArrowRight } from "lucide-react";
import { FLOOR_PICKUPS } from "@/data/config/floorPickups";
import { PASSIVES } from "@/data/config/passives";
import { UI_STRINGS } from "@/data/config/ui";
import { WEAPONS } from "@/data/config/weaponsConfig";
import { useProgressStore } from "@/store/progressStore";
import type { SpriteConfig } from "@/types";
import { passiveKey, pickupKey, weaponKey } from "@/utils/meta/lifetimeStats";
import { Button } from "../ui/Button";
import { CodexCard, CodexGrid, CodexHeading } from "../ui/Codex";
import { Screen } from "../ui/Screen";

interface CollectionProps {
  onBack: () => void;
}

interface Entry {
  key: string;
  name: string;
  description: string;
  sprite: SpriteConfig | undefined;
}

const SECTIONS: { title: string; entries: Entry[] }[] = [
  {
    title: UI_STRINGS.collection.weapons,
    entries: Object.values(WEAPONS).map((weapon) => ({
      key: weaponKey(weapon.id),
      name: weapon.name_he,
      description: weapon.description_he,
      sprite: weapon.sprite_config,
    })),
  },
  {
    title: UI_STRINGS.collection.passives,
    entries: Object.values(PASSIVES).map((passive) => ({
      key: passiveKey(passive.id),
      name: passive.name_he,
      description: passive.description_he,
      sprite: passive.sprite_config,
    })),
  },
  {
    title: UI_STRINGS.collection.pickups,
    entries: Object.values(FLOOR_PICKUPS).map((pickup) => ({
      key: pickupKey(pickup.id),
      name: pickup.name_he,
      description: pickup.description_he,
      sprite: pickup.sprite_config,
    })),
  },
];

const TOTAL = SECTIONS.reduce((sum, section) => sum + section.entries.length, 0);

/** Every weapon, passive item and pickup, revealed once it has been held. */
export const Collection = ({ onBack }: CollectionProps) => {
  const discovered = useProgressStore((state) => state.stats.discovered);
  const found = SECTIONS.reduce(
    (sum, section) =>
      sum + section.entries.filter((e) => discovered.includes(e.key)).length,
    0,
  );

  return (
    <Screen
      title={`${UI_STRINGS.collection.title} ${found}/${TOTAL}`}
      subtitle={UI_STRINGS.collection.subtitle}
      footer={
        <Button onClick={onBack}>
          <ArrowRight aria-hidden /> {UI_STRINGS.common.back}
        </Button>
      }
    >
      {SECTIONS.map((section) => (
        <Fragment key={section.title}>
          <CodexHeading>{section.title}</CodexHeading>
          <CodexGrid>
            {section.entries.map((entry) => {
              const isFound = discovered.includes(entry.key);
              return (
                <CodexCard
                  key={entry.key}
                  iconUrl={entry.sprite?.iconUrl ?? entry.sprite?.textureUrl}
                  name={isFound ? entry.name : UI_STRINGS.unlocks.secret}
                  detail={
                    isFound ? entry.description : UI_STRINGS.unlocks.secret_hint
                  }
                  locked={!isFound}
                />
              );
            })}
          </CodexGrid>
        </Fragment>
      ))}
    </Screen>
  );
};
