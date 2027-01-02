import { beforeEach, describe, expect, it } from "vitest";
import { PermanentUpgradeId } from "@/data/config/permanentUpgrades";
import { REVIVAL } from "@/data/config/levelUpActions";
import { STAGES } from "@/data/config/stages";
import { MAX_WEAPON_SLOTS } from "@/data/config/weaponsConfig";
import { resetEnemyManager } from "@/simulation/enemyManager";
import { runStats } from "@/simulation/runStats";
import { resetXpOrbManager } from "@/simulation/xpOrbManager";
import {
  CharacterId,
  EnemyId,
  FloorPickupId,
  ItemKind,
  PassiveId,
  WeaponId,
} from "@/types";
import { getUnlockState } from "@/utils/meta/quests";
import { collectUpgradeChoices, useGameStore } from "./gameStore";
import { usePlayerStore } from "./playerStore";
import { useProgressStore } from "./progressStore";
import { useSessionStore } from "./sessionStore";
import { useWeaponsStore } from "./weaponsStore";

const reset = () => {
  resetEnemyManager();
  resetXpOrbManager();
  useSessionStore.getState().resetToMainMenu();
  useGameStore.setState(useGameStore.getInitialState(), true);
  usePlayerStore.setState(usePlayerStore.getInitialState(), true);
  useSessionStore.setState(useSessionStore.getInitialState(), true);
  useWeaponsStore.setState(useWeaponsStore.getInitialState(), true);
  useProgressStore.setState(useProgressStore.getInitialState(), true);
};

const newItems = (choices: ReturnType<typeof collectUpgradeChoices>) =>
  choices.filter((choice) => choice.isNew);

describe("locked items", () => {
  beforeEach(reset);

  it("offers a new player only the starting weapons and passives", () => {
    useSessionStore.getState().startGame(CharacterId.Srulik);
    const start = getUnlockState([]);
    const offered = newItems(
      collectUpgradeChoices(useWeaponsStore.getState(), start),
    );

    expect(offered.length).toBeGreaterThan(0);
    for (const choice of offered) {
      if (choice.kind === ItemKind.Weapon) {
        expect(start.weapons.has(choice.weaponId), choice.weaponId).toBe(true);
      } else {
        expect(start.passives.has(choice.passiveId), choice.passiveId).toBe(
          true,
        );
      }
    }
    const ids = offered.map((choice) =>
      choice.kind === ItemKind.Weapon ? choice.weaponId : choice.passiveId,
    );
    expect(ids).not.toContain(WeaponId.Amba);
    expect(ids).not.toContain(PassiveId.Crown);
  });

  it("offers an unlocked weapon from the next run on", () => {
    useProgressStore.setState({ completedQuests: ["amba"] });
    useSessionStore.getState().startGame(CharacterId.Srulik);
    const offered = newItems(
      collectUpgradeChoices(
        useWeaponsStore.getState(),
        getUnlockState(useProgressStore.getState().completedQuests),
      ),
    );
    expect(
      offered.some(
        (choice) =>
          choice.kind === ItemKind.Weapon && choice.weaponId === WeaponId.Amba,
      ),
    ).toBe(true);
  });

  it("still lets a character level up a starting weapon that is locked", () => {
    useSessionStore.getState().startGame(CharacterId.Nahorai);
    const choices = collectUpgradeChoices(
      useWeaponsStore.getState(),
      getUnlockState([]),
    );
    expect(
      choices.some(
        (choice) =>
          choice.kind === ItemKind.Weapon &&
          choice.weaponId === WeaponId.Crowbar &&
          !choice.isNew,
      ),
    ).toBe(true);
  });
});

describe("weapon slots", () => {
  beforeEach(reset);

  it("stops offering new weapons once six are held", () => {
    const weapons = [
      WeaponId.Sabra,
      WeaponId.KeterChairs,
      WeaponId.Kaparot,
      WeaponId.Pitas,
      WeaponId.StarOfDavid,
      WeaponId.Crowbar,
    ];
    expect(weapons).toHaveLength(MAX_WEAPON_SLOTS);
    useWeaponsStore.getState().resetWeapons(weapons);

    const choices = collectUpgradeChoices(useWeaponsStore.getState());
    const newWeapons = choices.filter(
      (choice) => choice.kind === ItemKind.Weapon && choice.isNew,
    );
    expect(newWeapons).toEqual([]);
    // The held ones can still be levelled up.
    expect(
      choices.some((choice) => choice.kind === ItemKind.Weapon && !choice.isNew),
    ).toBe(true);
  });

  it("offers a seventh weapon while a slot is free", () => {
    useWeaponsStore
      .getState()
      .resetWeapons([WeaponId.Sabra, WeaponId.KeterChairs]);
    const choices = collectUpgradeChoices(useWeaponsStore.getState());
    expect(
      choices.some((choice) => choice.kind === ItemKind.Weapon && choice.isNew),
    ).toBe(true);
  });
});

describe("recording a run", () => {
  beforeEach(reset);

  it("saves the run and finishes its quests when the player dies", () => {
    useSessionStore.getState().startGame(CharacterId.Srulik);
    for (let kill = 0; kill < 200; kill++) {
      runStats.recordKill(EnemyId.Hipster, WeaponId.KeterChairs);
    }
    useSessionStore.getState().endGame();

    const progress = useProgressStore.getState();
    expect(progress.stats.runs).toBe(1);
    expect(progress.stats.deaths).toBe(1);
    expect(progress.completedQuests).toContain("shimi");
    expect(useSessionStore.getState().newQuests).toContain("shimi");
    expect(progress.unseenQuests).toContain("shimi");
    // The quest's gold is paid straight into the purse.
    expect(progress.coins).toBe(300);
  });

  it("saves a run only once, also when another is started right after", () => {
    useSessionStore.getState().startGame(CharacterId.Srulik);
    useSessionStore.getState().endGame();
    useSessionStore.getState().startGame(CharacterId.Srulik);
    expect(useProgressStore.getState().stats.runs).toBe(1);
  });

  it("saves what was done in a run left from the pause menu", () => {
    useSessionStore.getState().startGame(CharacterId.Srulik);
    runStats.recordKill(EnemyId.StreetCats, WeaponId.Sabra);
    useSessionStore.getState().resetToMainMenu();

    const { stats } = useProgressStore.getState();
    expect(stats.runs).toBe(1);
    expect(stats.deaths).toBe(0);
    expect(stats.kills).toBe(1);
  });

  it("notes the starting weapon and passive in the collection", () => {
    useSessionStore.getState().startGame(CharacterId.Srulik);
    useSessionStore.getState().endGame();
    expect(useProgressStore.getState().stats.discovered).toEqual(
      expect.arrayContaining(["weapon:sabra", "passive:privilege"]),
    );
  });
});

describe("stage relics", () => {
  beforeEach(reset);

  const relicPickups = () =>
    Array.from(useGameStore.getState().floorPickupsMap.values()).filter(
      (pickup) =>
        pickup.pickupId === FloorPickupId.StickerAlbum ||
        pickup.pickupId === FloorPickupId.MitzvahTank,
    );

  it("places every relic of the stage at the start of a run", () => {
    useSessionStore.getState().startGame(CharacterId.Srulik);
    expect(relicPickups()).toHaveLength(STAGES[0]!.relics.length);
  });

  it("opens Mendel when the mitzvah tank is reached, and never places it again", () => {
    useSessionStore.getState().startGame(CharacterId.Srulik);
    useSessionStore.getState().collectPickup(FloorPickupId.MitzvahTank);
    expect(useSessionStore.getState().notice).toContain("טנק המצוות");
    useSessionStore.getState().endGame();

    expect(useProgressStore.getState().completedQuests).toContain("mendel");
    expect(
      getUnlockState(
        useProgressStore.getState().completedQuests,
      ).characters.has(CharacterId.Mendel),
    ).toBe(true);

    useSessionStore.getState().startGame(CharacterId.Srulik);
    expect(
      relicPickups().map((pickup) => pickup.pickupId),
    ).toEqual([FloorPickupId.StickerAlbum]);
  });
});

describe("revival", () => {
  beforeEach(reset);

  it("ends the run at zero health without a revival", () => {
    useSessionStore.getState().startGame(CharacterId.Srulik);
    usePlayerStore.getState().takeDamage(9999);
    expect(useSessionStore.getState().isGameOver).toBe(true);
  });

  it("gets the player up once with half the health and a moment of safety", () => {
    useProgressStore.setState({
      upgradeRanks: { [PermanentUpgradeId.Revival]: 1 },
    });
    useSessionStore.getState().startGame(CharacterId.Srulik);
    expect(useSessionStore.getState().revivalsLeft).toBe(1);
    const maxHealth = usePlayerStore.getState().getEffectivePlayerStats()
      .maxHealth;

    usePlayerStore.getState().takeDamage(9999);
    expect(useSessionStore.getState().isGameOver).toBe(false);
    expect(useSessionStore.getState().revivalsLeft).toBe(0);
    expect(usePlayerStore.getState().currentHealth).toBe(
      maxHealth * REVIVAL.healthShare,
    );

    // Nothing hurts right after getting up...
    usePlayerStore.getState().takeDamage(9999);
    expect(useSessionStore.getState().isGameOver).toBe(false);

    // ...and the second death is final.
    useSessionStore.setState({
      runTimer: REVIVAL.invulnerableSeconds + 1,
    });
    usePlayerStore.getState().takeDamage(9999);
    expect(useSessionStore.getState().isGameOver).toBe(true);
  });
});

describe("character growth in a run", () => {
  beforeEach(reset);

  it("raises Srulik's might when he reaches level 10", () => {
    useSessionStore.getState().startGame(CharacterId.Srulik);
    const before = usePlayerStore.getState().getEffectivePlayerStats().might;
    useSessionStore.setState({ level: 10 });
    const after = usePlayerStore.getState().getEffectivePlayerStats().might;
    expect(after).toBeCloseTo(before * 1.1);
  });
});
