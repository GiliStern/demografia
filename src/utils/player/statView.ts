import { INITIAL_PLAYER_STATS } from "@/data/config/characters";
import { UI_STRINGS } from "@/data/config/ui";
import type { PlayerStats } from "@/types";

type StatKey = Exclude<keyof PlayerStats, "revivals">;

/** Stats shown as a plain number; the rest are shown against their base. */
const PLAIN: readonly StatKey[] = ["maxHealth", "recovery", "armor"];

const ORDER: readonly StatKey[] = [
  "maxHealth",
  "recovery",
  "armor",
  "moveSpeed",
  "might",
  "area",
  "cooldown",
  "luck",
  "growth",
  "greed",
  "curse",
  "magnet",
];

const formatNumber = (value: number) =>
  String(Math.round(value * 10) / 10);

const formatPercent = (value: number, base: number) => {
  const percent = Math.round((value / base - 1) * 100);
  return `${percent >= 0 ? "+" : ""}${percent}%`;
};

export interface StatRow {
  key: StatKey;
  label: string;
  value: string;
}

/** The player's stats as rows of text for the pause menu. */
export const getStatRows = (stats: PlayerStats): StatRow[] =>
  ORDER.map((key) => ({
    key,
    label: UI_STRINGS.stats[key],
    value: PLAIN.includes(key)
      ? formatNumber(stats[key])
      : formatPercent(stats[key], INITIAL_PLAYER_STATS[key]),
  }));
