import { addShake, SHAKE } from "../simulation/screenShake";
import { create } from "zustand";
import { CHARACTERS, INITIAL_PLAYER_STATS } from "../data/config/characters";
// Default health comes from config (characters.ts: INITIAL_PLAYER_STATS / character.stats)
import type { PlayerStore, PlayerStats } from "../types";
import { applyPassivesToPlayerStats } from "../utils/passives/passiveUtils";
import { applyPermanentUpgrades } from "../utils/player/permanentUpgrades";
import { applyCharacterGrowth } from "../utils/player/characterGrowth";
import type { CharacterGrowth } from "../types";
import { useProgressStore } from "./progressStore";
import { useWeaponsStore } from "./weaponsStore";
import { useSessionStore } from "./sessionStore";
import { REVIVAL } from "../data/config/levelUpActions";

let cachedStats: PlayerStats | null = null;
let cacheValid = false;
/** The level the cached stats were worked out for. */
let cachedLevel = 0;
/** What the character being played grows into as it levels up. */
let currentGrowth: CharacterGrowth | undefined;

// Invalidate cache and sync currentHealth when effective max changes
useWeaponsStore.subscribe((state, prevState) => {
  if (
    state.activeItems !== prevState.activeItems ||
    state.passiveLevels !== prevState.passiveLevels
  ) {
    cacheValid = false;
    const playerState = usePlayerStore.getState();
    const newMax = playerState.getEffectivePlayerStats().maxHealth;
    const prevMax = playerState.lastEffectiveMaxHealth;
    const currentHealth = playerState.currentHealth;
    if (newMax > prevMax) {
      const delta = newMax - prevMax;
      usePlayerStore.setState({
        lastEffectiveMaxHealth: newMax,
        currentHealth: Math.min(currentHealth + delta, newMax),
      });
    } else if (newMax < prevMax) {
      usePlayerStore.setState({
        lastEffectiveMaxHealth: newMax,
        currentHealth: Math.min(currentHealth, newMax),
      });
    } else {
      usePlayerStore.setState({ lastEffectiveMaxHealth: newMax });
    }
  }
});

export const usePlayerStore = create<PlayerStore>()((set, get) => ({
  currentHealth: INITIAL_PLAYER_STATS.maxHealth,
  lastEffectiveMaxHealth: INITIAL_PLAYER_STATS.maxHealth,
  playerStats: INITIAL_PLAYER_STATS,
  playerPosition: { x: 0, y: 0 },
  playerDirection: { x: 1, y: 0 },

  // Called every frame: returning the same state skips subscriber notification
  // when nothing moved.
  setPlayerPosition: ({ x, y }) =>
    set((state) =>
      state.playerPosition.x === x && state.playerPosition.y === y
        ? state
        : { playerPosition: { x, y } },
    ),
  setPlayerDirection: ({ x, y }) =>
    set((state) =>
      state.playerDirection.x === x && state.playerDirection.y === y
        ? state
        : { playerDirection: { x, y } },
    ),

  resetPlayer: (characterId) => {
    const character = CHARACTERS[characterId];
    if (!character) return;

    // Permanent upgrades from the store become part of the run's base stats.
    const stats = applyPermanentUpgrades(
      character.stats,
      useProgressStore.getState().upgradeRanks,
    );

    cacheValid = false;
    currentGrowth = character.growth;
    set({
      playerStats: stats,
      currentHealth: stats.maxHealth,
      lastEffectiveMaxHealth: stats.maxHealth,
      playerPosition: { x: 0, y: 0 },
      playerDirection: { x: 1, y: 0 },
    });
  },

  takeDamage: (amount) => {
    const session = useSessionStore.getState();
    // Just back on their feet: nothing hurts for a moment.
    if (session.runTimer < session.invulnerableUntil) {
      return get().currentHealth;
    }
    const effectiveStats = get().getEffectivePlayerStats();
    const reducedDamage = Math.max(1, amount - effectiveStats.armor);
    const newHealth = Math.max(0, get().currentHealth - reducedDamage);
    set({ currentHealth: newHealth });
    addShake(SHAKE.playerHit);

    if (newHealth === 0) {
      if (session.useRevival()) {
        set({ currentHealth: effectiveStats.maxHealth * REVIVAL.healthShare });
        return get().currentHealth;
      }
      session.endGame();
    }

    return newHealth;
  },

  heal: (amount) =>
    set((state: PlayerStore) => {
      const effectiveStats = get().getEffectivePlayerStats();
      return {
        currentHealth: Math.min(
          effectiveStats.maxHealth,
          state.currentHealth + amount,
        ),
      };
    }),

  getEffectivePlayerStats: (): PlayerStats => {
    const level = useSessionStore.getState().level;
    if (cacheValid && cachedStats && cachedLevel === level) return cachedStats;
    cachedLevel = level;
    const baseStats = applyCharacterGrowth(
      get().playerStats,
      currentGrowth,
      level,
    );
    const passiveEffects = useWeaponsStore
      .getState()
      .getAccumulatedPassiveEffects();
    cachedStats = applyPassivesToPlayerStats(baseStats, passiveEffects);
    cacheValid = true;
    return cachedStats;
  },
}));
