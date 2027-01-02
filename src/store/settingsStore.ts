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
  // Future: sfxVolume, musicVolume, language, fullscreen, etc.
}

export interface SettingsActions {
  setMusicMuted: (muted: boolean) => void;
  setSfxMuted: (muted: boolean) => void;
  setPlayerName: (name: string) => void;
}

export type SettingsStore = SettingsState & SettingsActions;

const STORAGE_KEY = "demografia-settings";
const STORAGE_VERSION = 1;

const defaultState: SettingsState = {
  musicMuted: false,
  sfxMuted: false,
  playerName: "",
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
    }),
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => state,
    },
  ),
);
