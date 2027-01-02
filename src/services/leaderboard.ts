/**
 * Global leaderboard client. Talks to the Supabase REST API with plain
 * `fetch`, so the game needs no extra dependency for it.
 */

import { LEADERBOARD_CONFIG } from "@/data/config/leaderboard";

export interface LeaderboardEntry {
  playerName: string;
  characterId: string;
  stage: string;
  /** Whole seconds survived. */
  timeSeconds: number;
  kills: number;
  level: number;
  won: boolean;
}

interface ScoreRow {
  player_name: string;
  character_id: string;
  stage: string;
  time_seconds: number;
  kills: number;
  level: number;
  won: boolean;
}

type Fetch = typeof fetch;

const COLUMNS = "player_name,character_id,stage,time_seconds,kills,level,won";
/** Winners first, then by kills, then by time survived. */
const ORDER = "won.desc,kills.desc,time_seconds.desc";

const headers = (): Record<string, string> => ({
  apikey: LEADERBOARD_CONFIG.publishableKey,
  Authorization: `Bearer ${LEADERBOARD_CONFIG.publishableKey}`,
});

const endpoint = (): string =>
  `${LEADERBOARD_CONFIG.url}/rest/v1/${LEADERBOARD_CONFIG.table}`;

/** Trims the name and cuts it to the longest the table accepts. */
export const cleanPlayerName = (name: string): string =>
  Array.from(name.replace(/\s+/g, " ").trim())
    .slice(0, LEADERBOARD_CONFIG.maxNameLength)
    .join("");

const toRow = (entry: LeaderboardEntry): ScoreRow => ({
  player_name: cleanPlayerName(entry.playerName),
  character_id: entry.characterId,
  stage: entry.stage,
  time_seconds: Math.max(0, Math.floor(entry.timeSeconds)),
  kills: Math.max(0, Math.floor(entry.kills)),
  level: Math.max(1, Math.floor(entry.level)),
  won: entry.won,
});

const fromRow = (row: ScoreRow): LeaderboardEntry => ({
  playerName: row.player_name,
  characterId: row.character_id,
  stage: row.stage,
  timeSeconds: row.time_seconds,
  kills: row.kills,
  level: row.level,
  won: row.won,
});

/** The best scores, best first. Throws when the server cannot be reached. */
export const fetchTopScores = async (
  limit: number = LEADERBOARD_CONFIG.pageSize,
  fetchImpl: Fetch = fetch,
): Promise<LeaderboardEntry[]> => {
  const response = await fetchImpl(
    `${endpoint()}?select=${COLUMNS}&order=${ORDER}&limit=${limit}`,
    { headers: headers() },
  );
  if (!response.ok) {
    throw new Error(`Leaderboard read failed (${response.status})`);
  }
  const rows = (await response.json()) as ScoreRow[];
  return rows.map(fromRow);
};

/** Adds one score. Throws when the name is empty or the server refuses. */
export const submitScore = async (
  entry: LeaderboardEntry,
  fetchImpl: Fetch = fetch,
): Promise<void> => {
  const row = toRow(entry);
  if (row.player_name.length === 0) {
    throw new Error("A player name is required");
  }
  const response = await fetchImpl(endpoint(), {
    method: "POST",
    headers: {
      ...headers(),
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify(row),
  });
  if (!response.ok) {
    throw new Error(`Leaderboard write failed (${response.status})`);
  }
};
