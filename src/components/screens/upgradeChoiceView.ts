import { ItemKind, type UpgradeOption } from "@/types";
import { UI_STRINGS } from "@/data/config/ui";
import { getWeapon } from "@/data/config/weaponsNormalized";
import { getPassive } from "@/data/config/passivesNormalized";

export type UpgradeChoiceTone = "new" | "upgrade" | "evolution";

export interface UpgradeChoiceView {
  key: string;
  name: string;
  iconUrl: string | undefined;
  /** Short coloured tag: "חדש!", "רמה 3", "התפתחות!". */
  tag: string;
  tone: UpgradeChoiceTone;
  /** What picking it does. */
  detail: string;
}

const levelTag = (level: number) => `${UI_STRINGS.common.level} ${level}`;

/** Turns a level-up choice into the plain text the level-up card shows. */
export const describeUpgradeChoice = (
  choice: UpgradeOption,
): UpgradeChoiceView | null => {
  const nextLevel = choice.currentLevel + 1;

  if (choice.kind === ItemKind.Weapon) {
    const weapon = getWeapon(choice.weaponId);
    if (!weapon) return null;
    const base = { name: weapon.name_he, iconUrl: weapon.spriteConfig.iconUrl };

    if (choice.evolvesFrom) {
      const replaced = getWeapon(choice.evolvesFrom)?.name_he ?? "";
      return {
        ...base,
        key: `${choice.weaponId}-evolution`,
        tag: UI_STRINGS.level_up.weapon_evolve_prefix,
        tone: "evolution",
        detail: `${UI_STRINGS.level_up.weapon_evolve_replaces} ${replaced}`,
      };
    }
    if (choice.isNew) {
      return {
        ...base,
        key: `${choice.weaponId}-new`,
        tag: UI_STRINGS.level_up.new_tag,
        tone: "new",
        detail: weapon.description_he ?? "",
      };
    }
    return {
      ...base,
      key: `${choice.weaponId}-upgrade`,
      tag: levelTag(nextLevel),
      tone: "upgrade",
      detail:
        weapon.levels?.find((entry) => entry.level === nextLevel)
          ?.description ?? "",
    };
  }

  const passive = getPassive(choice.passiveId);
  if (!passive) return null;
  const levelText =
    passive.levels.find((entry) => entry.level === nextLevel)?.description ??
    "";
  return {
    key: `${choice.passiveId}-${choice.isNew ? "new" : "upgrade"}`,
    name: passive.name_he,
    iconUrl: passive.spriteConfig.iconUrl,
    tag: choice.isNew ? UI_STRINGS.level_up.new_tag : levelTag(nextLevel),
    tone: choice.isNew ? "new" : "upgrade",
    detail: choice.isNew
      ? [passive.description_he, levelText].filter(Boolean).join(" ")
      : levelText,
  };
};
