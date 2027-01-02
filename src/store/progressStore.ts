import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  PERMANENT_UPGRADES,
  type PermanentUpgradeId,
  type PermanentUpgradeRanks,
} from "../data/config/permanentUpgrades";
import {
  getUpgradePrice,
  getUpgradeRank,
} from "../utils/player/permanentUpgrades";
import {
  createEmptyLifetimeStats,
  mergeRunIntoStats,
  normalizeLifetimeStats,
  type LifetimeStats,
  type RunStats,
} from "../utils/meta/lifetimeStats";
import { findNewlyCompletedQuests } from "../utils/meta/quests";
import type { Quest } from "../data/config/unlocks";

const HIGHSCORE_TABLE_SIZE = 5;

export interface HighScoreEntry {
  time: number;
  killCount: number;
  gold: number;
}

/**
 * Persisted meta progress: coins, high scores and the permanent upgrades
 * bought with coins in the upgrades store.
 */
export interface ProgressState {
  coins: number;
  highScores: HighScoreEntry[];
  /** Bought rank per permanent upgrade. */
  upgradeRanks: PermanentUpgradeRanks;
  /** Coins paid for the owned ranks; "refund all" returns exactly this. */
  upgradeCoinsSpent: number;
  /** Everything done across all runs; the secret quests read it. */
  stats: LifetimeStats;
  /** Ids of the finished quests. */
  completedQuests: string[];
  /** Finished quests the player has not looked at in the unlocks screen. */
  unseenQuests: string[];
}

export interface ProgressActions {
  addCoins: (amount: number) => void;
  addHighScore: (entry: HighScoreEntry) => boolean;
  /** Buys the next rank. Returns false when maxed or too expensive. */
  buyUpgrade: (upgradeId: PermanentUpgradeId) => boolean;
  /** Returns every coin spent on upgrades and resets all ranks. */
  refundUpgrades: () => void;
  /**
   * Folds a run into the lifetime statistics, finishes the quests it
   * completed and pays their gold. Returns the newly finished quests.
   */
  recordRun: (run: RunStats) => Quest[];
  markQuestsSeen: () => void;
}

export type ProgressStore = ProgressState & ProgressActions;

const STORAGE_KEY = "demografia-progress";
const STORAGE_VERSION = 4;

const defaultState: ProgressState = {
  coins: 0,
  highScores: [],
  upgradeRanks: {},
  upgradeCoinsSpent: 0,
  stats: createEmptyLifetimeStats(),
  completedQuests: [],
  unseenQuests: [],
};

function compareEntries(a: HighScoreEntry, b: HighScoreEntry): number {
  if (a.time !== b.time) return b.time - a.time;
  if (a.killCount !== b.killCount) return b.killCount - a.killCount;
  return b.gold - a.gold;
}

export const useProgressStore = create<ProgressStore>()(
  persist(
    (set, get) => ({
      ...defaultState,

      addCoins: (amount) => set((state) => ({ coins: state.coins + amount })),

      addHighScore: (entry) => {
        const { highScores } = get();
        const fifth = highScores[HIGHSCORE_TABLE_SIZE - 1];
        const wasInTable =
          highScores.length < HIGHSCORE_TABLE_SIZE ||
          (fifth !== undefined && compareEntries(entry, fifth) <= 0);
        const merged = [...highScores, entry].sort(compareEntries);
        const trimmed = merged.slice(0, HIGHSCORE_TABLE_SIZE);
        set({ highScores: trimmed });
        return wasInTable;
      },

      buyUpgrade: (upgradeId) => {
        const upgrade = PERMANENT_UPGRADES[upgradeId];
        if (!upgrade) return false;

        const { coins, upgradeRanks, upgradeCoinsSpent } = get();
        const rank = getUpgradeRank(upgrade, upgradeRanks);
        const price = getUpgradePrice(upgrade, rank);
        if (price === null || price > coins) return false;

        set({
          coins: coins - price,
          upgradeRanks: { ...upgradeRanks, [upgradeId]: rank + 1 },
          upgradeCoinsSpent: upgradeCoinsSpent + price,
        });
        return true;
      },

      refundUpgrades: () =>
        set((state) => ({
          coins: state.coins + state.upgradeCoinsSpent,
          upgradeRanks: {},
          upgradeCoinsSpent: 0,
        })),

      recordRun: (run) => {
        const state = get();
        const stats = mergeRunIntoStats(state.stats, run);
        const finished = findNewlyCompletedQuests(stats, state.completedQuests);
        const ids = finished.map((quest) => quest.id);
        const gold = finished.reduce((sum, quest) => sum + quest.gold, 0);
        set({
          stats,
          coins: state.coins + gold,
          completedQuests: [...state.completedQuests, ...ids],
          unseenQuests: [...state.unseenQuests, ...ids],
        });
        return finished;
      },

      markQuestsSeen: () =>
        set((state) =>
          state.unseenQuests.length === 0 ? state : { unseenQuests: [] },
        ),
    }),
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        coins: state.coins,
        highScores: state.highScores,
        upgradeRanks: state.upgradeRanks,
        upgradeCoinsSpent: state.upgradeCoinsSpent,
        stats: state.stats,
        completedQuests: state.completedQuests,
        unseenQuests: state.unseenQuests,
      }),
      migrate: (persisted) => {
        const p = persisted as Partial<ProgressState> | undefined;
        return {
          coins: p?.coins ?? 0,
          highScores: p?.highScores ?? [],
          upgradeRanks: p?.upgradeRanks ?? {},
          upgradeCoinsSpent: p?.upgradeCoinsSpent ?? 0,
          stats: normalizeLifetimeStats(p?.stats),
          completedQuests: p?.completedQuests ?? [],
          unseenQuests: p?.unseenQuests ?? [],
        };
      },
    },
  ),
);
