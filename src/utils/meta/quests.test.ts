import { describe, expect, it } from "vitest";
import { CHARACTERS } from "@/data/config/characters";
import { PASSIVES } from "@/data/config/passives";
import {
  FeatureId,
  QUESTS,
  RelicId,
  STARTING_UNLOCKS,
} from "@/data/config/unlocks";
import { WEAPONS } from "@/data/config/weaponsConfig";
import { CharacterId, EnemyId, PassiveId, WeaponId } from "@/types";
import {
  createEmptyLifetimeStats,
  createEmptyRunStats,
  mergeRunIntoStats,
  type RunStats,
} from "./lifetimeStats";
import {
  findNewlyCompletedQuests,
  getQuest,
  getUnlockState,
  isQuestDone,
} from "./quests";

const run = (overrides: Partial<RunStats> = {}): RunStats => ({
  ...createEmptyRunStats(CharacterId.Srulik),
  ...overrides,
});

const statsAfter = (...runs: RunStats[]) =>
  runs.reduce(mergeRunIntoStats, createEmptyLifetimeStats());

describe("lifetime statistics", () => {
  it("adds counts up and keeps the best of each record", () => {
    const stats = statsAfter(
      run({ seconds: 90, level: 4, kills: 30, killsByEnemy: { cat: 30 } }),
      run({ seconds: 60, level: 6, kills: 20, killsByEnemy: { cat: 5 }, won: true }),
    );
    expect(stats.runs).toBe(2);
    expect(stats.wins).toBe(1);
    expect(stats.deaths).toBe(1);
    expect(stats.kills).toBe(50);
    expect(stats.killsByEnemy.cat).toBe(35);
    expect(stats.bestTime).toBe(90);
    expect(stats.bestLevel).toBe(6);
    expect(stats.killsByCharacter[CharacterId.Srulik]).toBe(50);
  });

  it("does not count a run left from the pause menu as a death", () => {
    expect(statsAfter(run({ abandoned: true })).deaths).toBe(0);
  });

  it("lists a discovered item once however often it is held", () => {
    const stats = statsAfter(
      run({ discovered: ["weapon:sabra"] }),
      run({ discovered: ["weapon:sabra", "passive:gat"] }),
    );
    expect(stats.discovered).toEqual(["weapon:sabra", "passive:gat"]);
  });
});

describe("secret quests", () => {
  it("has unique ids and only rewards things that are locked at first", () => {
    const ids = QUESTS.map((quest) => quest.id);
    expect(new Set(ids).size).toBe(ids.length);

    const start = getUnlockState([]);
    for (const quest of QUESTS) {
      const reward = quest.reward;
      if (!reward) continue;
      if (reward.kind === "character") {
        expect(start.characters.has(reward.id), quest.id).toBe(false);
      } else if (reward.kind === "weapon") {
        expect(start.weapons.has(reward.id), quest.id).toBe(false);
      } else if (reward.kind === "passive") {
        expect(start.passives.has(reward.id), quest.id).toBe(false);
      }
    }
  });

  it("opens every character, base weapon and passive once all are done", () => {
    const all = getUnlockState(QUESTS.map((quest) => quest.id));
    for (const id of Object.keys(CHARACTERS)) {
      expect(all.characters.has(id as CharacterId), id).toBe(true);
    }
    for (const id of Object.keys(PASSIVES)) {
      expect(all.passives.has(id as PassiveId), id).toBe(true);
    }
    // Evolved weapons are made in a run, not unlocked.
    const evolved = Object.values(WEAPONS).flatMap((weapon) =>
      weapon.evolution ? [weapon.evolution.evolvesTo] : [],
    );
    for (const id of Object.keys(WEAPONS) as WeaponId[]) {
      if (evolved.includes(id)) continue;
      expect(all.weapons.has(id), id).toBe(true);
    }
    expect(all.features.has(FeatureId.Bestiary)).toBe(true);
  });

  it("lets the first character reach the first unlocks with the starting set", () => {
    // Shimi needs keter chairs: they must be on offer before he is opened.
    expect(STARTING_UNLOCKS.weapons).toContain(WeaponId.KeterChairs);
    expect(STARTING_UNLOCKS.characters).toEqual([CharacterId.Srulik]);
  });

  it("opens Shimi after 200 hipsters fall to keter chairs, over several runs", () => {
    const shimi = getQuest("shimi")!;
    const key = `${WeaponId.KeterChairs}:${EnemyId.Hipster}`;
    const oneRun = run({ killsByWeaponAndEnemy: { [key]: 120 } });

    expect(isQuestDone(shimi, statsAfter(oneRun))).toBe(false);
    expect(isQuestDone(shimi, statsAfter(oneRun, oneRun))).toBe(true);
  });

  it("does not count hipsters killed with another weapon", () => {
    const key = `${WeaponId.Sabra}:${EnemyId.Hipster}`;
    const stats = statsAfter(run({ killsByWeaponAndEnemy: { [key]: 500 } }));
    expect(isQuestDone(getQuest("shimi")!, stats)).toBe(false);
  });

  it("counts kills with a weapon's evolved form for that weapon", () => {
    const evolved = WEAPONS[WeaponId.Pitas].evolution!.evolvesTo;
    const stats = statsAfter(
      run({ killsByWeapon: { [WeaponId.Pitas]: 100, [evolved]: 200 } }),
    );
    expect(isQuestDone(getQuest("king_of_pitas")!, stats)).toBe(true);
  });

  it("opens amba only for kills made as Shimi", () => {
    const amba = getQuest("amba")!;
    expect(isQuestDone(amba, statsAfter(run({ kills: 5000 })))).toBe(false);
    expect(
      isQuestDone(
        amba,
        statsAfter({ ...run({ kills: 1000 }), characterId: CharacterId.Shimi }),
      ),
    ).toBe(true);
  });

  it("finishes a relic quest when the relic is found", () => {
    const stats = statsAfter(run({ relics: [RelicId.MitzvahTank] }));
    expect(isQuestDone(getQuest("mendel")!, stats)).toBe(true);
    expect(isQuestDone(getQuest("bestiary")!, stats)).toBe(false);
  });

  it("reports a quest as new only once", () => {
    const stats = statsAfter(run({ level: 10 }));
    const first = findNewlyCompletedQuests(stats, []);
    expect(first.map((quest) => quest.id)).toContain("wassach");
    const again = findNewlyCompletedQuests(
      stats,
      first.map((quest) => quest.id),
    );
    expect(again).toEqual([]);
  });
});
