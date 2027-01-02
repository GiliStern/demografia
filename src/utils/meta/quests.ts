import {
  FeatureId,
  QUESTS,
  STARTING_UNLOCKS,
  type Quest,
  type QuestCondition,
} from "@/data/config/unlocks";
import { WEAPONS } from "@/data/config/weaponsConfig";
import type { CharacterId, PassiveId, WeaponId } from "@/types";
import type { LifetimeStats } from "./lifetimeStats";

/** A weapon and the form it evolves into: kills with either count for it. */
const withEvolvedForm = (weaponId: WeaponId): WeaponId[] => {
  const evolved = WEAPONS[weaponId]?.evolution?.evolvesTo;
  return evolved ? [weaponId, evolved] : [weaponId];
};

const countKills = (
  stats: LifetimeStats,
  condition: Extract<QuestCondition, { type: "kills" }>,
): number => {
  const { enemyId, weaponId, characterId } = condition;
  if (weaponId && enemyId) {
    return withEvolvedForm(weaponId).reduce(
      (sum, id) => sum + (stats.killsByWeaponAndEnemy[`${id}:${enemyId}`] ?? 0),
      0,
    );
  }
  if (weaponId) {
    return withEvolvedForm(weaponId).reduce(
      (sum, id) => sum + (stats.killsByWeapon[id] ?? 0),
      0,
    );
  }
  if (enemyId) return stats.killsByEnemy[enemyId] ?? 0;
  if (characterId) return stats.killsByCharacter[characterId] ?? 0;
  return stats.kills;
};

/** How far along a quest is, as [current, target]. */
export const getQuestProgress = (
  condition: QuestCondition,
  stats: LifetimeStats,
): [number, number] => {
  switch (condition.type) {
    case "kills":
      return [countKills(stats, condition), condition.count];
    case "bestTime":
      return [
        condition.characterId
          ? (stats.bestTimeByCharacter[condition.characterId] ?? 0)
          : stats.bestTime,
        condition.seconds,
      ];
    case "bestLevel":
      return [
        condition.characterId
          ? (stats.bestLevelByCharacter[condition.characterId] ?? 0)
          : stats.bestLevel,
        condition.level,
      ];
    case "counter":
      return [stats[condition.counter], condition.count];
    case "weaponLevel":
      return [stats.weaponLevels[condition.weaponId] ?? 0, condition.level];
    case "pickups":
      return [stats.pickups[condition.pickupId] ?? 0, condition.count];
    case "relic":
      return [stats.relics.includes(condition.relicId) ? 1 : 0, 1];
  }
};

export const isQuestDone = (quest: Quest, stats: LifetimeStats): boolean => {
  const [current, target] = getQuestProgress(quest.condition, stats);
  return current >= target;
};

/** Quests that the statistics now satisfy and that were not done before. */
export const findNewlyCompletedQuests = (
  stats: LifetimeStats,
  completed: readonly string[],
  quests: readonly Quest[] = QUESTS,
): Quest[] =>
  quests.filter(
    (quest) => !completed.includes(quest.id) && isQuestDone(quest, stats),
  );

export interface UnlockState {
  characters: ReadonlySet<CharacterId>;
  weapons: ReadonlySet<WeaponId>;
  passives: ReadonlySet<PassiveId>;
  features: ReadonlySet<FeatureId>;
}

/** What the player may use: the starting set plus every quest reward. */
export const getUnlockState = (
  completed: readonly string[],
  quests: readonly Quest[] = QUESTS,
): UnlockState => {
  const characters = new Set<CharacterId>(STARTING_UNLOCKS.characters);
  const weapons = new Set<WeaponId>(STARTING_UNLOCKS.weapons);
  const passives = new Set<PassiveId>(STARTING_UNLOCKS.passives);
  const features = new Set<FeatureId>();

  for (const quest of quests) {
    const reward = quest.reward;
    if (!reward || !completed.includes(quest.id)) continue;
    if (reward.kind === "character") characters.add(reward.id);
    else if (reward.kind === "weapon") weapons.add(reward.id);
    else if (reward.kind === "passive") passives.add(reward.id);
    else features.add(reward.id);
  }

  return { characters, weapons, passives, features };
};

export const getQuest = (id: string): Quest | undefined =>
  QUESTS.find((quest) => quest.id === id);
