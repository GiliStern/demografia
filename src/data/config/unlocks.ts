import {
  CharacterId,
  EnemyId,
  FloorPickupId,
  PassiveId,
  WeaponId,
} from "../../types";

/**
 * Secret quests (the Unlocks of Vampire Survivors). Most characters, weapons
 * and passive items are locked at first. The player is never told what a
 * quest asks for: it shows as "???" until it is done, and then its name, what
 * was done and what it opened are revealed.
 */
export enum RelicId {
  StickerAlbum = "sticker_album",
  MitzvahTank = "mitzvah_tank",
}

export enum FeatureId {
  Bestiary = "bestiary",
}

export type UnlockReward =
  | { kind: "character"; id: CharacterId }
  | { kind: "weapon"; id: WeaponId }
  | { kind: "passive"; id: PassiveId }
  | { kind: "feature"; id: FeatureId };

export type CounterId =
  | "runs"
  | "wins"
  | "deaths"
  | "kills"
  | "gold"
  | "chests"
  | "metersBroken"
  | "bossesBeaten"
  | "evolutions";

export type QuestCondition =
  /** Kills, optionally only of one enemy, with one weapon or as one character. */
  | {
      type: "kills";
      count: number;
      enemyId?: EnemyId;
      weaponId?: WeaponId;
      characterId?: CharacterId;
    }
  /** Longest run, in seconds. */
  | { type: "bestTime"; seconds: number; characterId?: CharacterId }
  | { type: "bestLevel"; level: number; characterId?: CharacterId }
  | { type: "counter"; counter: CounterId; count: number }
  | { type: "weaponLevel"; weaponId: WeaponId; level: number }
  | { type: "pickups"; pickupId: FloorPickupId; count: number }
  | { type: "relic"; relicId: RelicId };

export interface Quest {
  id: string;
  /** Shown once the quest is done. */
  name_he: string;
  description_he: string;
  condition: QuestCondition;
  /** What it opens; a quest without a reward pays gold only. */
  reward?: UnlockReward;
  gold: number;
}

/** Open from the first run. Everything else needs a quest. */
export const STARTING_UNLOCKS = {
  characters: [CharacterId.Srulik],
  weapons: [WeaponId.Sabra, WeaponId.KeterChairs, WeaponId.Pitas],
  passives: [
    PassiveId.Privilege,
    PassiveId.Gat,
    PassiveId.Protection,
    PassiveId.MDA,
    PassiveId.WingsOfDivinePresence,
    PassiveId.Magnet,
  ],
} as const;

export const QUESTS: readonly Quest[] = [
  {
    id: "shimi",
    name_he: "בלאגן בחוף",
    description_he: "חיסלת 200 היפסטרים עם כסאות כתר",
    condition: {
      type: "kills",
      count: 200,
      enemyId: EnemyId.Hipster,
      weaponId: WeaponId.KeterChairs,
    },
    reward: { kind: "character", id: CharacterId.Shimi },
    gold: 300,
  },
  {
    id: "amba",
    name_he: "הכל בעמבה",
    description_he: "חיסלת 1000 אויבים עם שימי",
    condition: { type: "kills", count: 1000, characterId: CharacterId.Shimi },
    reward: { kind: "weapon", id: WeaponId.Amba },
    gold: 500,
  },
  {
    id: "womens_song",
    name_he: "הדרן",
    description_he: "שרדת 5 דקות עם שירה",
    condition: {
      type: "bestTime",
      seconds: 300,
      characterId: CharacterId.Shira,
    },
    reward: { kind: "weapon", id: WeaponId.WomensSong },
    gold: 500,
  },
  {
    id: "king_of_pitas",
    name_he: "מנה בפיתה",
    description_he: "חיסלת 300 אויבים עם פיתות",
    condition: { type: "kills", count: 300, weaponId: WeaponId.Pitas },
    reward: { kind: "character", id: CharacterId.KingOfPitas },
    gold: 300,
  },
  {
    id: "nahorai",
    name_he: "חניה בחינם",
    description_he: "שברת 30 מדחנים",
    condition: { type: "counter", counter: "metersBroken", count: 30 },
    reward: { kind: "character", id: CharacterId.Nahorai },
    gold: 300,
  },
  {
    id: "crowbar",
    name_he: "הולך רגל עצבני",
    description_he: "חיסלת 150 קורקינטים",
    condition: { type: "kills", count: 150, enemyId: EnemyId.ScooterSwarm },
    reward: { kind: "weapon", id: WeaponId.Crowbar },
    gold: 200,
  },
  {
    id: "mendel",
    name_he: "טנק המצוות",
    description_he: "מצאת את טנק המצוות שחנה בקצה העיר",
    condition: { type: "relic", relicId: RelicId.MitzvahTank },
    reward: { kind: "character", id: CharacterId.Mendel },
    gold: 300,
  },
  {
    id: "hanmael",
    name_he: "סוף הקו האדום",
    description_he: "הבסת את עבודות הרכבת הקלה",
    condition: { type: "counter", counter: "bossesBeaten", count: 1 },
    reward: { kind: "character", id: CharacterId.Hanmael },
    gold: 500,
  },
  {
    id: "kaparot",
    name_he: "כפרה עליך",
    description_he: "חיסלת 300 עורבים",
    condition: { type: "kills", count: 300, enemyId: EnemyId.Crows },
    reward: { kind: "weapon", id: WeaponId.Kaparot },
    gold: 200,
  },
  {
    id: "star_of_david",
    name_he: "עשר דקות של תהילה",
    description_he: "שרדת 10 דקות",
    condition: { type: "bestTime", seconds: 600 },
    reward: { kind: "weapon", id: WeaponId.StarOfDavid },
    gold: 300,
  },
  {
    id: "wassach",
    name_he: "מתחיל להתחמם",
    description_he: "הגעת לרמה 10",
    condition: { type: "bestLevel", level: 10 },
    reward: { kind: "passive", id: PassiveId.Wassach },
    gold: 100,
  },
  {
    id: "crown",
    name_he: "מלך העולם",
    description_he: "הגעת לרמה 20",
    condition: { type: "bestLevel", level: 20 },
    reward: { kind: "passive", id: PassiveId.Crown },
    gold: 200,
  },
  {
    id: "shabbat_candles",
    name_he: "שבת שלום",
    description_he: "חיסלת 1500 אויבים",
    condition: { type: "counter", counter: "kills", count: 1500 },
    reward: { kind: "passive", id: PassiveId.ShabbatCandles },
    gold: 100,
  },
  {
    id: "extension",
    name_he: "הארכת זמן",
    description_he: "העלית את כסאות הכתר לרמה 4",
    condition: {
      type: "weaponLevel",
      weaponId: WeaponId.KeterChairs,
      level: 4,
    },
    reward: { kind: "passive", id: PassiveId.Extension },
    gold: 150,
  },
  {
    id: "increase_joy",
    name_he: "מרבין בשמחה",
    description_he: "העלית את הצבר לרמה 7",
    condition: { type: "weaponLevel", weaponId: WeaponId.Sabra, level: 7 },
    reward: { kind: "passive", id: PassiveId.IncreaseJoy },
    gold: 300,
  },
  {
    id: "outstretched_arm",
    name_he: "ביד חזקה",
    description_he: "שרדת 5 דקות",
    condition: { type: "bestTime", seconds: 300 },
    reward: { kind: "passive", id: PassiveId.OutstretchedArm },
    gold: 150,
  },
  {
    id: "clover",
    name_he: "מזל של מתחילים",
    description_he: "פתחת 5 תיבות",
    condition: { type: "counter", counter: "chests", count: 5 },
    reward: { kind: "passive", id: PassiveId.Clover },
    gold: 150,
  },
  {
    id: "greed",
    name_he: "איפה הכסף",
    description_he: "אספת 1500 מטבעות זהב",
    condition: { type: "counter", counter: "gold", count: 1500 },
    reward: { kind: "passive", id: PassiveId.Greed },
    gold: 150,
  },
  {
    id: "evil_eye",
    name_he: "טפו טפו טפו",
    description_he: "הפסדת 5 פעמים",
    condition: { type: "counter", counter: "deaths", count: 5 },
    reward: { kind: "passive", id: PassiveId.EvilEye },
    gold: 100,
  },
  {
    id: "bestiary",
    name_he: "אלבום המדבקות",
    description_he: "מצאת את אלבום המדבקות האבוד",
    condition: { type: "relic", relicId: RelicId.StickerAlbum },
    reward: { kind: "feature", id: FeatureId.Bestiary },
    gold: 200,
  },
  {
    id: "first_evolution",
    name_he: "קפיצת מדרגה",
    description_he: "פיתחת נשק בפעם הראשונה",
    condition: { type: "counter", counter: "evolutions", count: 1 },
    gold: 500,
  },
  {
    id: "hamin",
    name_he: "סיר של שבת",
    description_he: "אכלת 10 מנות חמין",
    condition: { type: "pickups", pickupId: FloorPickupId.Hamin, count: 10 },
    reward: { kind: "character", id: CharacterId.Shira },
    gold: 200,
  },
  {
    id: "five_thousand",
    name_he: "דמוגרפיה בירידה",
    description_he: "חיסלת 5000 אויבים",
    condition: { type: "counter", counter: "kills", count: 5000 },
    gold: 500,
  },
  {
    id: "tel_aviv_won",
    name_he: "העיר שלי",
    description_he: "ניצחת את תל אביב",
    condition: { type: "counter", counter: "wins", count: 1 },
    gold: 1000,
  },
];
