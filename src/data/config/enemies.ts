import { sprites } from "../../assets/assetPaths";
import { type EnemyData, EnemyId } from "../../types";

export const ENEMIES: Record<EnemyId, EnemyData> = {
  [EnemyId.StreetCats]: {
    id: EnemyId.StreetCats,
    name_he: "חתולי רחוב",
    stats: {
      hp: 5,
      damage: 0.3,
      speed: 2,
      knockback_resistance: 0,
      xpDrop: 30,
    },
    sprite_config: {
      textureUrl: sprites.cat,
      index: 0,
      scale: 1.7,
      spriteFrameSize: 200,
    },
  },
  [EnemyId.Hipster]: {
    id: EnemyId.Hipster,
    name_he: "היפסטר",
    stats: {
      hp: 10,
      damage: 0.5,
      speed: 2,
      knockback_resistance: 0.1,
      xpDrop: 50,
    },
    sprite_config: {
      textureUrl: sprites.hipster,
      index: 1,
      scale: 2.6,
      spriteFrameSize: 200,
    },
  },
  [EnemyId.Tourist]: {
    id: EnemyId.Tourist,
    name_he: "תייר",
    stats: {
      hp: 12,
      damage: 0.7,
      speed: 2,
      knockback_resistance: 0.2,
      xpDrop: 60,
    },
    sprite_config: {
      textureUrl: sprites.tourist,
      index: 2,
      scale: 2.6,
      spriteFrameSize: 200,
    },
  },
  [EnemyId.ScooterSwarm]: {
    id: EnemyId.ScooterSwarm,
    name_he: "נחיל קורקינטים",
    stats: {
      hp: 14,
      damage: 0.9,
      speed: 3,
      knockback_resistance: 0,
      xpDrop: 70,
    },
    sprite_config: {
      textureUrl: sprites.scooterSwarm,
      index: 3,
      scale: 3.3,
      spriteFrameSize: 200,
    },
  },
  [EnemyId.TiktokStar]: {
    id: EnemyId.TiktokStar,
    name_he: "טיקטוקיסט",
    stats: {
      hp: 16,
      damage: 1.1,
      speed: 8,
      knockback_resistance: 0.3,
      xpDrop: 80,
    },
    sprite_config: {
      textureUrl: sprites.tiktokStar,
      index: 4,
      scale: 2.8,
      spriteFrameSize: 200,
    },
  },
  // Only arrives as a flock that crosses the screen (see swarms.ts).
  [EnemyId.Crows]: {
    id: EnemyId.Crows,
    name_he: "להקת עורבים",
    stats: {
      hp: 4,
      damage: 0.6,
      speed: 7,
      knockback_resistance: 0,
      xpDrop: 30,
    },
    sprite_config: {
      textureUrl: sprites.crow,
      index: 0,
      scale: 1.6,
      spriteFrameSize: 200,
    },
  },
};
