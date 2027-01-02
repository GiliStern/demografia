import { EnemyId, type WavesConfig } from "../../types";

export enum WaveId {
  TelAviv = "tel_aviv",
}

export const WAVES: WavesConfig = {
  [WaveId.TelAviv]: [
    // The first two minutes stay thin, as in Vampire Survivors (about 15
    // enemies on screen at the start, 30 after a minute, 50 after two): a
    // level 1 hero with one slow weapon has to be able to keep up.
    {
      time_start: 0,
      time_end: 30,
      enemies: [
        { id: EnemyId.StreetCats, spawn_interval: 1.0, max_active: 12 },
      ],
    },
    {
      time_start: 30,
      time_end: 60,
      enemies: [
        { id: EnemyId.StreetCats, spawn_interval: 0.8, max_active: 18 },
      ],
    },
    {
      time_start: 60,
      time_end: 90,
      enemies: [
        { id: EnemyId.StreetCats, spawn_interval: 0.6, max_active: 24 },
      ],
    },
    {
      time_start: 90,
      time_end: 120,
      enemies: [
        { id: EnemyId.StreetCats, spawn_interval: 0.6, max_active: 24 },
        { id: EnemyId.Hipster, spawn_interval: 2.0, max_active: 6 },
      ],
    },
    {
      time_start: 120,
      time_end: 180,
      enemies: [
        { id: EnemyId.StreetCats, spawn_interval: 0.5, max_active: 30 },
        { id: EnemyId.Hipster, spawn_interval: 1.5, max_active: 12 },
      ],
    },
    {
      time_start: 180,
      time_end: 240,
      enemies: [
        { id: EnemyId.StreetCats, spawn_interval: 0.4, max_active: 36 },
        { id: EnemyId.Hipster, spawn_interval: 1.0, max_active: 16 },
        {
          id: EnemyId.ScooterSwarm,
          spawn_interval: 4,
          max_active: 12,
          group_spawn: true,
        },
      ],
    },
    {
      time_start: 240,
      time_end: 360,
      enemies: [
        {
          id: EnemyId.StreetCats,
          spawn_interval: 2,
          max_active: 60,
          group_spawn: true,
        },
        {
          id: EnemyId.Hipster,
          spawn_interval: 3,
          max_active: 40,
          group_spawn: true,
        },
        { id: EnemyId.TiktokStar, spawn_interval: 2.5, max_active: 6 },
      ],
    },
    {
      time_start: 360,
      time_end: 480,
      enemies: [
        { id: EnemyId.StreetCats, spawn_interval: 0.25, max_active: 70 },
        { id: EnemyId.Hipster, spawn_interval: 0.8, max_active: 30 },
        { id: EnemyId.Tourist, spawn_interval: 1.0, max_active: 25 },
        { id: EnemyId.TiktokStar, spawn_interval: 2.5, max_active: 6 },
      ],
    },
    {
      time_start: 480,
      time_end: 600,
      enemies: [
        { id: EnemyId.StreetCats, spawn_interval: 0.2, max_active: 80 },
        { id: EnemyId.Hipster, spawn_interval: 0.5, max_active: 40 },
        { id: EnemyId.Tourist, spawn_interval: 0.6, max_active: 35 },
        {
          id: EnemyId.ScooterSwarm,
          spawn_interval: 5,
          max_active: 12,
          group_spawn: true,
        },
        { id: EnemyId.TiktokStar, spawn_interval: 2, max_active: 8 },
        { id: EnemyId.Protester, spawn_interval: 0.6, max_active: 40 },
      ],
    },
  ],
};

/**
 * One dial for how crowded a stage is, on top of the lists above: enemies
 * come this many times as often, and this many times as many may be alive.
 */
export const WAVE_PRESSURE = { spawnRate: 1.4, maxActive: 1.4 } as const;

/** The most enemies of one type that one spawn tick may bring in. */
export const MAX_SPAWN_BURST = 3;

/** Enemies that arrive together when a wave entry has `group_spawn`. */
export const GROUP_SPAWN_SIZE = 6;
/** How far apart the members of a group start, in world units. */
export const GROUP_SPAWN_SPREAD = 1.5;
