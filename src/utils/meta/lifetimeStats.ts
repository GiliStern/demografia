import type { CharacterId } from "@/types";

type Counts = Record<string, number>;

/** What one run adds to the lifetime statistics. */
export interface RunStats {
  characterId: CharacterId;
  seconds: number;
  level: number;
  won: boolean;
  /** Left from the pause menu: neither a win nor a death. */
  abandoned?: boolean;
  gold: number;
  kills: number;
  killsByEnemy: Counts;
  killsByWeapon: Counts;
  /** Keyed by `weaponId:enemyId`. */
  killsByWeaponAndEnemy: Counts;
  damageByWeapon: Counts;
  chests: number;
  metersBroken: number;
  bossesBeaten: number;
  evolutions: number;
  /** Highest level each weapon reached in the run. */
  weaponLevels: Counts;
  pickups: Counts;
  /** Collection keys seen in the run: `weapon:id`, `passive:id`, `pickup:id`. */
  discovered: string[];
  /** Stage relics picked up in the run. */
  relics: string[];
}

/** Everything the player has done across all runs. Persisted. */
export interface LifetimeStats {
  runs: number;
  wins: number;
  deaths: number;
  secondsPlayed: number;
  bestTime: number;
  bestLevel: number;
  kills: number;
  gold: number;
  chests: number;
  metersBroken: number;
  bossesBeaten: number;
  evolutions: number;
  killsByEnemy: Counts;
  killsByWeapon: Counts;
  killsByCharacter: Counts;
  killsByWeaponAndEnemy: Counts;
  damageByWeapon: Counts;
  bestTimeByCharacter: Counts;
  bestLevelByCharacter: Counts;
  weaponLevels: Counts;
  pickups: Counts;
  discovered: string[];
  relics: string[];
}

export const createEmptyLifetimeStats = (): LifetimeStats => ({
  runs: 0,
  wins: 0,
  deaths: 0,
  secondsPlayed: 0,
  bestTime: 0,
  bestLevel: 0,
  kills: 0,
  gold: 0,
  chests: 0,
  metersBroken: 0,
  bossesBeaten: 0,
  evolutions: 0,
  killsByEnemy: {},
  killsByWeapon: {},
  killsByCharacter: {},
  killsByWeaponAndEnemy: {},
  damageByWeapon: {},
  bestTimeByCharacter: {},
  bestLevelByCharacter: {},
  weaponLevels: {},
  pickups: {},
  discovered: [],
  relics: [],
});

export const createEmptyRunStats = (characterId: CharacterId): RunStats => ({
  characterId,
  seconds: 0,
  level: 1,
  won: false,
  gold: 0,
  kills: 0,
  killsByEnemy: {},
  killsByWeapon: {},
  killsByWeaponAndEnemy: {},
  damageByWeapon: {},
  chests: 0,
  metersBroken: 0,
  bossesBeaten: 0,
  evolutions: 0,
  weaponLevels: {},
  pickups: {},
  discovered: [],
  relics: [],
});

const addCounts = (total: Counts, added: Counts): Counts => {
  const result = { ...total };
  for (const [key, value] of Object.entries(added)) {
    result[key] = (result[key] ?? 0) + value;
  }
  return result;
};

const maxCounts = (total: Counts, candidate: Counts): Counts => {
  const result = { ...total };
  for (const [key, value] of Object.entries(candidate)) {
    result[key] = Math.max(result[key] ?? 0, value);
  }
  return result;
};

const union = (a: string[], b: string[]): string[] =>
  Array.from(new Set([...a, ...b]));

/** Fills in whatever an older save is missing. */
export const normalizeLifetimeStats = (
  saved: Partial<LifetimeStats> | undefined,
): LifetimeStats => ({ ...createEmptyLifetimeStats(), ...saved });

/** The lifetime statistics after a finished (or abandoned) run. */
export const mergeRunIntoStats = (
  stats: LifetimeStats,
  run: RunStats,
): LifetimeStats => ({
  runs: stats.runs + 1,
  wins: stats.wins + (run.won ? 1 : 0),
  deaths: stats.deaths + (run.won || run.abandoned ? 0 : 1),
  secondsPlayed: stats.secondsPlayed + run.seconds,
  bestTime: Math.max(stats.bestTime, run.seconds),
  bestLevel: Math.max(stats.bestLevel, run.level),
  kills: stats.kills + run.kills,
  gold: stats.gold + run.gold,
  chests: stats.chests + run.chests,
  metersBroken: stats.metersBroken + run.metersBroken,
  bossesBeaten: stats.bossesBeaten + run.bossesBeaten,
  evolutions: stats.evolutions + run.evolutions,
  killsByEnemy: addCounts(stats.killsByEnemy, run.killsByEnemy),
  killsByWeapon: addCounts(stats.killsByWeapon, run.killsByWeapon),
  killsByCharacter: addCounts(stats.killsByCharacter, {
    [run.characterId]: run.kills,
  }),
  killsByWeaponAndEnemy: addCounts(
    stats.killsByWeaponAndEnemy,
    run.killsByWeaponAndEnemy,
  ),
  damageByWeapon: addCounts(stats.damageByWeapon, run.damageByWeapon),
  bestTimeByCharacter: maxCounts(stats.bestTimeByCharacter, {
    [run.characterId]: run.seconds,
  }),
  bestLevelByCharacter: maxCounts(stats.bestLevelByCharacter, {
    [run.characterId]: run.level,
  }),
  weaponLevels: maxCounts(stats.weaponLevels, run.weaponLevels),
  pickups: addCounts(stats.pickups, run.pickups),
  discovered: union(stats.discovered, run.discovered),
  relics: union(stats.relics, run.relics),
});

export const weaponKey = (id: string) => `weapon:${id}`;
export const passiveKey = (id: string) => `passive:${id}`;
export const pickupKey = (id: string) => `pickup:${id}`;
