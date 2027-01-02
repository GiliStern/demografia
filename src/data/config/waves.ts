import { EnemyId, type WavesConfig } from "../../types";

export enum WaveId {
  TelAviv = "tel_aviv",
}

/**
 * The timeline follows Mad Forest, the first stage of Vampire Survivors: one
 * or two kinds of enemies at a time, and a new kind *replaces* the old one
 * instead of joining it. The minute-by-minute comparison is in
 * plans/vs-parity-2027-01-02.md.
 *
 * `min_alive` is a floor, not a ceiling. Every `spawn_interval` seconds the
 * kind is topped up to it; if there are already that many, one more comes.
 */
export const WAVES: WavesConfig = {
  [WaveId.TelAviv]: [
    // Cats and nothing else: room to learn the game.
    {
      time_start: 0,
      time_end: 60,
      enemies: [
        { id: EnemyId.StreetCats, spawn_interval: 1.0, min_alive: 15 },
      ],
    },
    {
      time_start: 60,
      time_end: 90,
      enemies: [
        { id: EnemyId.StreetCats, spawn_interval: 1.0, min_alive: 30 },
      ],
    },
    // The first new face.
    {
      time_start: 90,
      time_end: 120,
      enemies: [
        { id: EnemyId.StreetCats, spawn_interval: 1.0, min_alive: 20 },
        { id: EnemyId.Hipster, spawn_interval: 1.0, min_alive: 10 },
      ],
    },
    // Hipsters are gone again; a big crowd of cats.
    {
      time_start: 120,
      time_end: 180,
      enemies: [
        { id: EnemyId.StreetCats, spawn_interval: 0.5, min_alive: 50 },
      ],
    },
    // Not one cat: hipsters only, like the skeletons of minute 3.
    {
      time_start: 180,
      time_end: 240,
      enemies: [
        { id: EnemyId.Hipster, spawn_interval: 0.5, min_alive: 40 },
      ],
    },
    // Scooters, the first fast enemy.
    {
      time_start: 240,
      time_end: 300,
      enemies: [
        { id: EnemyId.Hipster, spawn_interval: 0.5, min_alive: 40 },
        { id: EnemyId.ScooterSwarm, spawn_interval: 1.0, min_alive: 14 },
      ],
    },
    // A thinner minute, for the first boss.
    {
      time_start: 300,
      time_end: 360,
      enemies: [
        { id: EnemyId.Tourist, spawn_interval: 0.5, min_alive: 35 },
      ],
    },
    {
      time_start: 360,
      time_end: 420,
      enemies: [
        { id: EnemyId.Tourist, spawn_interval: 0.5, min_alive: 35 },
        { id: EnemyId.StreetCats, spawn_interval: 0.5, min_alive: 30 },
      ],
    },
    // The long crowd before the finale.
    {
      time_start: 420,
      time_end: 480,
      enemies: [
        { id: EnemyId.StreetCats, spawn_interval: 0.25, min_alive: 80 },
        { id: EnemyId.ScooterSwarm, spawn_interval: 1.0, min_alive: 20 },
      ],
    },
    // The Kaplan protest.
    {
      time_start: 480,
      time_end: 540,
      enemies: [
        { id: EnemyId.Protester, spawn_interval: 0.5, min_alive: 100 },
      ],
    },
    // The TikTok star, the only one who shoots.
    {
      time_start: 540,
      time_end: 600,
      enemies: [
        { id: EnemyId.Hipster, spawn_interval: 0.25, min_alive: 70 },
        { id: EnemyId.TiktokStar, spawn_interval: 3.0, min_alive: 6 },
      ],
    },
    // The final boss, in a thinner crowd.
    {
      time_start: 600,
      time_end: 660,
      enemies: [
        { id: EnemyId.Tourist, spawn_interval: 0.5, min_alive: 40 },
        { id: EnemyId.StreetCats, spawn_interval: 0.5, min_alive: 30 },
      ],
    },
  ],
};

/** The most enemies of one type that one spawn tick may bring in. */
export const MAX_SPAWN_BURST = 5;

/** With this many alive the waves pause; bosses and swarms still come. */
export const MAX_ALIVE = 300;

/** Enemies that arrive together when a wave entry has `group_spawn`. */
export const GROUP_SPAWN_SIZE = 6;
/** How far apart the members of a group start, in world units. */
export const GROUP_SPAWN_SPREAD = 1.5;
