import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { applyMusicMuted } from "../utils/assets/audioManager";

/**
 * Persisted user settings. Add new settings here and extend the
 * partialize/merge logic if you need migration or selective persistence.
 */
export interface SettingsState {
  musicMuted: boolean;
  sfxMuted: boolean;
  /** Name last sent to the leaderboard, offered again next time. */
  playerName: string;
  /** Numbers that pop out of enemies when they are hit. */
  damageNumbers: boolean;
  screenShake: boolean;
  /** Turns off the blinking and the white hit flash. */
  reduceFlashes: boolean;
  /** The flashing-lights warning was read and dismissed. */
  flashWarningSeen: boolean;
}

export interface SettingsActions {
  setMusicMuted: (muted: boolean) => void;
  setSfxMuted: (muted: boolean) => void;
  setPlayerName: (name: string) => void;
  setDamageNumbers: (shown: boolean) => void;
  setScreenShake: (enabled: boolean) => void;
  setReduceFlashes: (reduced: boolean) => void;
  dismissFlashWarning: () => void;
}

export type SettingsStore = SettingsState & SettingsActions;

const STORAGE_KEY = "demografia-settings";
const STORAGE_VERSION = 1;

const defaultState: SettingsState = {
  musicMuted: false,
  sfxMuted: false,
  playerName: "",
  damageNumbers: true,
  screenShake: true,
  reduceFlashes: false,
  flashWarningSeen: false,
};

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      ...defaultState,

      setMusicMuted: (muted) => {
        set({ musicMuted: muted });
        applyMusicMuted(muted);
      },
      setSfxMuted: (muted) => {
        set({ sfxMuted: muted });
      },
      setPlayerName: (name) => {
        set({ playerName: name });
      },
      setDamageNumbers: (shown) => set({ damageNumbers: shown }),
      setScreenShake: (enabled) => set({ screenShake: enabled }),
      setReduceFlashes: (reduced) => set({ reduceFlashes: reduced }),
      dismissFlashWarning: () => set({ flashWarningSeen: true }),
    }),
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => state,
    },
  ),
);
