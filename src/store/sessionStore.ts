import { XP_CURVE } from "@/data/config/progression";
import { getNextLevelXp } from "@/utils/progression/xpCurve";
import { pickChestChoices, rollChestTier } from "@/utils/game/chest";
import { CHEST_TIERS, type ChestTier } from "@/data/config/chests";
import { create } from "zustand";
import { getCharacter } from "../data/config/charactersNormalized";
import { FLOOR_PICKUPS } from "../data/config/floorPickups";
import {
  CharacterId,
  PauseReason,
  type UpgradeOption,
  type FloorPickupPayload,
  FloorPickupId,
  ItemKind,
} from "../types";
import { useGameStore } from "./gameStore";
import { usePlayerStore } from "./playerStore";
import { useWeaponsStore } from "./weaponsStore";
import {
  resolveLevelProgression,
  buildUpgradeChoices,
  canBanish,
  getBanishKey,
} from "./gameStore";
import { getEnemyManager, resetEnemyManager } from "../simulation/enemyManager";
import { blowShofar, PICKUP_EFFECTS } from "../simulation/pickupEffects";
import { addShake, resetShake, SHAKE } from "../simulation/screenShake";
import { getParticleManager } from "../simulation/particleManager";
import { getEnemyShotManager } from "../simulation/enemyShotManager";
import { getBossSystem } from "../simulation/bossSystem";
import { getHazardManager } from "../simulation/hazardManager";
import { useBossStore } from "./bossStore";
import { resetMeterManager } from "../simulation/meterManager";
import { resetGameplayContext } from "../simulation/gameplayContext";
import { resetXpOrbManager } from "../simulation/xpOrbManager";
import { resetFloatingDamageManager } from "../simulation/floatingDamageManager";
import { resetWeaponManager } from "../simulation/weapons/weaponManager";
import { playMusic, playSfx, stopMusic } from "../utils/assets/audioManager";
import { music, sfx } from "../assets/assetPaths";
import { useSettingsStore } from "./settingsStore";
import { useProgressStore } from "./progressStore";
import { runStats } from "../simulation/runStats";
import { getUnlockState } from "../utils/meta/quests";
import { getLevelUpActions } from "../utils/player/permanentUpgrades";
import { REVIVAL } from "../data/config/levelUpActions";
import { WaveId } from "../data/config/waves";
import { getRelicByPickup, getStage } from "../data/config/stages";
import { generatePrefixedId } from "../utils/common/idGenerator";
import { UI_STRINGS } from "../data/config/ui";

const MAGNET_PULSE_DURATION = 3;

/** The chest on screen: its gold is already given, its gifts are picked. */
export interface ChestReward {
  tier: ChestTier;
  gold: number;
  /** How many gifts the chest holds, and how many are still to pick. */
  picksTotal: number;
  picksLeft: number;
  /** What the next gift is picked from; empty when nothing is left to give. */
  choices: UpgradeOption[];
}

export interface SessionState {
  isRunning: boolean;
  isPaused: boolean;
  pauseReason: PauseReason;
  isGameOver: boolean;
  gameWon: boolean;
  newHighScore: boolean;
  runTimer: number;
  level: number;
  xp: number;
  nextLevelXp: number;
  pendingLevelUps: number;
  gold: number;
  /** Fractional gold left over from Greed, carried to the next pickup. */
  goldRemainder: number;
  killCount: number;
  selectedCharacterId: CharacterId;
  upgradeChoices: UpgradeOption[];
  /** The chest being opened; null when none is. */
  chestReward: ChestReward | null;
  /** Level-up actions left for this run. */
  rerollsLeft: number;
  skipsLeft: number;
  banishesLeft: number;
  /** Items removed from this run's level-up offers (see getBanishKey). */
  banished: string[];
  /** When runTimer exceeds this, magnet pulse ends. 0 = no pulse. */
  magnetPulseEndTime: number;
  /** While runTimer is below this, the enemies are frozen. 0 = not frozen. */
  freezeEndTime: number;
  /** The stage being played. */
  stageId: WaveId;
  /** Revivals still unused in this run. */
  revivalsLeft: number;
  /** While runTimer is below this, the player takes no damage. */
  invulnerableUntil: number;
  /** A short message on screen (a relic found, a revival) and when it ends. */
  notice: string | null;
  noticeEndTime: number;
  /** Quests this run finished, shown on the results screen. */
  newQuests: string[];
}

const NOTICE_SECONDS = 4;

const INITIAL_SESSION_STATE: SessionState = {
  isRunning: false,
  isPaused: false,
  pauseReason: PauseReason.None,
  isGameOver: false,
  gameWon: false,
  newHighScore: false,
  runTimer: 0,
  level: 1,
  xp: 0,
  nextLevelXp: XP_CURVE.firstLevelXp,
  pendingLevelUps: 0,
  gold: 0,
  goldRemainder: 0,
  killCount: 0,
  selectedCharacterId: CharacterId.Srulik,
  upgradeChoices: [],
  chestReward: null,
  rerollsLeft: 0,
  skipsLeft: 0,
  banishesLeft: 0,
  banished: [],
  magnetPulseEndTime: 0,
  freezeEndTime: 0,
  stageId: WaveId.TelAviv,
  revivalsLeft: 0,
  invulnerableUntil: 0,
  notice: null,
  noticeEndTime: 0,
  newQuests: [],
};

export interface SessionActions {
  startGame: (characterId: CharacterId, stageId?: WaveId) => void;
  /** Spends a revival if one is left. Returns whether the player got up. */
  useRevival: () => boolean;
  showNotice: (text: string) => void;
  resetToMainMenu: () => void;
  addKill: () => void;
  pauseGame: () => void;
  resumeGame: () => void;
  togglePause: () => void;
  endGame: (options?: { won?: boolean }) => void;
  updateTimer: (delta: number) => void;
  addXp: (amount: number) => void;
  addGold: (amount: number) => void;
  levelUp: () => void;
  applyUpgrade: (choice: UpgradeOption) => void;
  /** Draws a fresh set of level-up choices. */
  rerollUpgrades: () => void;
  /** Takes nothing from this level-up. */
  skipUpgrade: () => void;
  /** Removes an item from this run's offers and draws again. */
  banishUpgrade: (choice: UpgradeOption) => void;
  resumeFromLevelUp: () => void;
  /** Takes one of the chest's offered gifts; the last one closes the chest. */
  pickChestGift: (choice: UpgradeOption) => void;
  /** Closes the chest screen and returns to the game. */
  closeChest: () => void;
  collectPickup: (pickupId: FloorPickupId, payload?: FloorPickupPayload) => void;
}

export type SessionStore = SessionState & SessionActions;

const drawChoices = (
  banished: readonly string[],
  level = useSessionStore.getState().level,
) =>
  buildUpgradeChoices(
    useWeaponsStore.getState(),
    banished,
    getUnlockState(useProgressStore.getState().completedQuests),
    level,
  );

/**
 * Folds the run into the saved statistics, once. Returns the ids of the
 * quests it finished.
 */
let runRecorded = true;
const recordRun = (outcome: "won" | "lost" | "quit"): string[] => {
  if (runRecorded) return [];
  runRecorded = true;
  const session = useSessionStore.getState();
  const finished = useProgressStore.getState().recordRun({
    ...runStats.get(),
    seconds: session.runTimer,
    level: session.level,
    gold: session.gold,
    won: outcome === "won",
    abandoned: outcome === "quit",
  });
  return finished.map((quest) => quest.id);
};

/** Puts the stage's relics that were never found where they wait. */
const placeRelics = (stageId: WaveId) => {
  const found = useProgressStore.getState().stats.relics;
  const gameStore = useGameStore.getState();
  for (const relic of getStage(stageId)?.relics ?? []) {
    if (found.includes(relic.relicId)) continue;
    gameStore.addFloorPickup({
      id: generatePrefixedId("relic"),
      position: { ...relic.position },
      pickupId: relic.pickupId,
    });
  }
};

const sameChoices = (a: UpgradeOption[], b: UpgradeOption[]) =>
  a.length === b.length &&
  a.every((choice) =>
    b.some((other) => getBanishKey(other) === getBanishKey(choice)),
  );

export const useSessionStore = create<SessionStore>()((set, get) => ({
  ...INITIAL_SESSION_STATE,

  startGame: (characterId, stageId = WaveId.TelAviv) => {
    const character = getCharacter(characterId);
    if (!character) return;

    // Starting over from the results screen is not a quit: that run is saved.
    recordRun("quit");
    runStats.reset(characterId);
    runStats.recordWeaponLevel(character.startingWeaponId, 1);
    runStats.recordPassive(character.passiveId);

    usePlayerStore.getState().resetPlayer(characterId);
    const gameStore = useGameStore.getState();
    const weaponsStore = useWeaponsStore.getState();
    weaponsStore.resetWeapons([character.startingWeaponId]);
    weaponsStore.addPassive(character.passiveId);
    resetEnemyManager();
    getBossSystem().clear();
    getHazardManager().clear();
    useBossStore.getState().setBoss(null, 0);
    resetMeterManager();
    resetGameplayContext();
    resetXpOrbManager();
    resetFloatingDamageManager();
    resetWeaponManager();
    resetShake();
    getParticleManager().clear();
    getEnemyShotManager().clear();
    gameStore.clearProjectiles();
    gameStore.resetFloorPickups();
    placeRelics(stageId);

    const musicMuted = useSettingsStore.getState().musicMuted;
    playMusic(music.tlvBg, true, musicMuted);

    const actions = getLevelUpActions(
      useProgressStore.getState().upgradeRanks,
    );
    set({
      ...INITIAL_SESSION_STATE,
      isRunning: true,
      pauseReason: PauseReason.None,
      selectedCharacterId: characterId,
      stageId,
      rerollsLeft: actions.rerolls,
      skipsLeft: actions.skips,
      banishesLeft: actions.banishes,
      revivalsLeft: Math.round(usePlayerStore.getState().playerStats.revivals),
    });
    runRecorded = false;
  },

  useRevival: () => {
    const state = get();
    if (state.revivalsLeft <= 0) return false;
    addShake(SHAKE.shofar);
    set({
      revivalsLeft: state.revivalsLeft - 1,
      invulnerableUntil: state.runTimer + REVIVAL.invulnerableSeconds,
    });
    get().showNotice(UI_STRINGS.hud.revived);
    return true;
  },

  showNotice: (text) =>
    set((state) => ({
      notice: text,
      noticeEndTime: state.runTimer + NOTICE_SECONDS,
    })),

  resetToMainMenu: () => {
    // Leaving a run from the pause menu still counts what was done in it.
    recordRun("quit");
    stopMusic();
    const gameStore = useGameStore.getState();
    resetEnemyManager();
    getBossSystem().clear();
    getHazardManager().clear();
    useBossStore.getState().setBoss(null, 0);
    resetMeterManager();
    resetGameplayContext();
    resetXpOrbManager();
    resetFloatingDamageManager();
    resetWeaponManager();
    resetShake();
    getParticleManager().clear();
    getEnemyShotManager().clear();
    gameStore.clearProjectiles();
    gameStore.resetFloorPickups();
    set({
      ...INITIAL_SESSION_STATE,
      isRunning: false,
      isGameOver: false,
      isPaused: false,
      pauseReason: PauseReason.None,
    });
  },

  addKill: () => set((state) => ({ killCount: state.killCount + 1 })),

  pauseGame: () =>
    set((state) =>
      state.isRunning
        ? { isPaused: true, pauseReason: PauseReason.Manual }
        : state,
    ),

  resumeGame: () =>
    set((state) =>
      state.isRunning
        ? { isPaused: false, pauseReason: PauseReason.None }
        : state,
    ),

  togglePause: () =>
    set((state) => {
      if (!state.isRunning || state.isGameOver) return state;
      const shouldPause = !state.isPaused;
      return {
        isPaused: shouldPause,
        pauseReason: shouldPause ? PauseReason.Manual : PauseReason.None,
      };
    }),

  endGame: (options) => {
    const won = options?.won ?? false;
    stopMusic();
    playSfx(sfx.applause);
    resetFloatingDamageManager();
    resetWeaponManager();
    const { runTimer, gold: runGold, killCount } = get();
    if (runGold > 0) {
      useProgressStore.getState().addCoins(runGold);
    }
    const newHighScore = useProgressStore
      .getState()
      .addHighScore({ time: runTimer, killCount, gold: runGold });
    const newQuests = recordRun(won ? "won" : "lost");
    set({
      newQuests,
      isRunning: false,
      isGameOver: true,
      gameWon: won,
      newHighScore,
      isPaused: false,
      pauseReason: PauseReason.None,
    });
  },

  updateTimer: (delta) => {
    const { isRunning, isPaused, runTimer } = get();
    if (isRunning && !isPaused) {
      set({ runTimer: runTimer + delta });
    }
  },

  addXp: (amount) => {
    const state = get();
    const { growth } = usePlayerStore.getState().getEffectivePlayerStats();
    const progression = resolveLevelProgression({
      level: state.level,
      xp: state.xp,
      nextLevelXp: state.nextLevelXp,
      gainedXp: amount * growth,
    });

    if (progression.levelsGained === 0) {
      set({ xp: progression.xp });
      return;
    }

    const upgradeChoices = drawChoices(state.banished, progression.level);
    if (upgradeChoices.length === 0) {
      set({
        level: progression.level,
        xp: progression.xp,
        nextLevelXp: progression.nextLevelXp,
        pendingLevelUps: 0,
      });
      return;
    }

    set({
      level: progression.level,
      xp: progression.xp,
      nextLevelXp: progression.nextLevelXp,
      pendingLevelUps: state.pendingLevelUps + progression.levelsGained - 1,
      isPaused: true,
      pauseReason: PauseReason.LevelUp,
      upgradeChoices,
    });
  },

  levelUp: () => {
    const state = get();
    const upgradeChoices = drawChoices(state.banished);
    const nextLevelXp = getNextLevelXp(state.nextLevelXp, state.level + 1);

    if (upgradeChoices.length === 0) {
      set({
        level: state.level + 1,
        xp: 0,
        nextLevelXp,
        pendingLevelUps: 0,
      });
      return;
    }

    set({
      level: state.level + 1,
      xp: 0,
      nextLevelXp,
      pendingLevelUps: state.pendingLevelUps,
      isPaused: true,
      pauseReason: PauseReason.LevelUp,
      upgradeChoices,
    });
  },

  addGold: (amount) => set((state) => ({ gold: state.gold + amount })),

  applyUpgrade: (choice) => {
    grantUpgrade(choice);
    advanceLevelUp();
  },

  pickChestGift: (choice) => {
    const reward = get().chestReward;
    if (!reward || reward.picksLeft <= 0 || !reward.choices.includes(choice)) {
      return;
    }
    grantUpgrade(choice);
    const picksLeft = reward.picksLeft - 1;
    const choices = picksLeft > 0 ? drawChestChoices(get().banished) : [];
    if (choices.length === 0) {
      get().closeChest();
      return;
    }
    set({ chestReward: { ...reward, picksLeft, choices } });
  },

  closeChest: () => {
    if (get().pauseReason !== PauseReason.Chest) return;
    set({
      isPaused: false,
      pauseReason: PauseReason.None,
      chestReward: null,
    });
  },

  rerollUpgrades: () => {
    const state = get();
    if (
      state.pauseReason !== PauseReason.LevelUp ||
      state.rerollsLeft <= 0
    ) {
      return;
    }
    // A few tries, so a reroll does not come back as the same three.
    let upgradeChoices = drawChoices(state.banished);
    for (
      let attempt = 0;
      attempt < 5 && sameChoices(upgradeChoices, state.upgradeChoices);
      attempt++
    ) {
      upgradeChoices = drawChoices(state.banished);
    }
    set({ upgradeChoices, rerollsLeft: state.rerollsLeft - 1 });
  },

  skipUpgrade: () => {
    const state = get();
    if (
      state.pauseReason !== PauseReason.LevelUp ||
      state.skipsLeft <= 0
    ) {
      return;
    }
    set({ skipsLeft: state.skipsLeft - 1 });
    advanceLevelUp();
  },

  banishUpgrade: (choice) => {
    const state = get();
    if (
      state.pauseReason !== PauseReason.LevelUp ||
      state.banishesLeft <= 0 ||
      !canBanish(choice)
    ) {
      return;
    }
    const banished = [...state.banished, getBanishKey(choice)];
    const upgradeChoices = drawChoices(banished);
    set({ banished, banishesLeft: state.banishesLeft - 1 });
    if (upgradeChoices.length === 0) {
      advanceLevelUp();
      return;
    }
    set({ upgradeChoices });
  },

  resumeFromLevelUp: () =>
    set({
      isPaused: false,
      pauseReason: PauseReason.None,
      pendingLevelUps: 0,
      upgradeChoices: [],
    }),

  collectPickup: (pickupId, payload) => {
    const pickup = FLOOR_PICKUPS[pickupId];
    if (!pickup) return;
    runStats.recordPickup(pickupId);

    const relic = getRelicByPickup(pickupId);
    if (relic) {
      runStats.recordRelic(relic.relicId);
      addShake(SHAKE.bigDeath);
      get().showNotice(`${UI_STRINGS.hud.found}: ${pickup.name_he}`);
      return;
    }

    const chestTier =
      pickupId === FloorPickupId.Chest
        ? rollChestTier(
            usePlayerStore.getState().getEffectivePlayerStats().luck,
            payload?.minChestTier,
          )
        : null;
    const goldBefore = get().gold;
    const goldAmount = chestTier
      ? CHEST_TIERS[chestTier].gold
      : (payload?.goldAmount ?? pickup.goldAmount ?? 0);
    if (goldAmount > 0) {
      const { greed } = usePlayerStore.getState().getEffectivePlayerStats();
      const total = goldAmount * greed + get().goldRemainder;
      // Epsilon keeps 10 * 1.1 from landing on 10.999…
      const whole = Math.floor(total + 1e-9);
      set({ goldRemainder: Math.max(0, total - whole) });
      get().addGold(whole);
    }

    if (pickup.healAmount) {
      usePlayerStore.getState().heal(pickup.healAmount);
    }

    if (chestTier) {
      runStats.recordChest();
      // One pick per gift. With nothing left to upgrade it is just the gold.
      const choices = drawChestChoices(get().banished);
      const picks = choices.length > 0 ? CHEST_TIERS[chestTier].rewards : 0;
      set({
        isPaused: true,
        pauseReason: PauseReason.Chest,
        chestReward: {
          tier: chestTier,
          gold: get().gold - goldBefore,
          picksTotal: picks,
          picksLeft: picks,
          choices,
        },
      });
    }

    if (pickupId === FloorPickupId.Shofar) {
      addShake(SHAKE.shofar);
      blowShofar(
        getEnemyManager(),
        usePlayerStore.getState().playerPosition,
        useGameStore.getState().viewportBounds,
      );
    }

    if (pickupId === FloorPickupId.RedLight) {
      set({ freezeEndTime: get().runTimer + PICKUP_EFFECTS.freezeSeconds });
    }

    if (pickupId === FloorPickupId.Magnet) {
      set({ magnetPulseEndTime: get().runTimer + MAGNET_PULSE_DURATION });
    }
  },
}));

/** Opens the next queued level-up, or returns to the game. */
function advanceLevelUp() {
  const state = useSessionStore.getState();
  if (state.pendingLevelUps > 0) {
    const upgradeChoices = drawChoices(state.banished);
    if (upgradeChoices.length > 0) {
      useSessionStore.setState({
        pendingLevelUps: state.pendingLevelUps - 1,
        isPaused: true,
        pauseReason: PauseReason.LevelUp,
        upgradeChoices,
      });
      return;
    }
  }
  state.resumeFromLevelUp();
}

/** Gives the player what an upgrade choice stands for. */
function grantUpgrade(choice: UpgradeOption) {
  const weaponsStore = useWeaponsStore.getState();

  if (choice.kind === ItemKind.Weapon) {
    const { weaponId, isNew, evolvesFrom } = choice;
    if (evolvesFrom) {
      weaponsStore.evolveWeapon(evolvesFrom, weaponId);
      runStats.recordEvolution();
    } else if (isNew) {
      weaponsStore.addWeapon(weaponId);
    } else {
      weaponsStore.levelUpWeapon(weaponId);
    }
    runStats.recordWeaponLevel(
      weaponId,
      useWeaponsStore.getState().weaponLevels[weaponId] ?? 1,
    );
    return;
  }

  const { passiveId, isNew } = choice;
  runStats.recordPassive(passiveId);
  if (isNew) {
    weaponsStore.addPassive(passiveId);
  } else {
    weaponsStore.levelUpPassive(passiveId);
  }
}

/** What a chest offers next: only the evolutions when one is ready. */
function drawChestChoices(banished: readonly string[]) {
  return pickChestChoices(drawChoices(banished));
}
