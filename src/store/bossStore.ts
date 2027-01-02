import { create } from "zustand";

interface BossHudState {
  /** Name of the boss on screen, or null when there is none. */
  name: string | null;
  /** 0..1 */
  hpRatio: number;
  setBoss: (name: string | null, hpRatio: number) => void;
}

/** What the HUD shows about the current boss. Written by the wave manager. */
export const useBossStore = create<BossHudState>((set) => ({
  name: null,
  hpRatio: 0,
  setBoss: (name, hpRatio) => set({ name, hpRatio }),
}));
