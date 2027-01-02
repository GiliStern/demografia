import {
  type CharacterData,
  CharacterId,
  type PlayerStats,
  WeaponId,
  PassiveId,
} from "../../types";
import { icons, sprites } from "../../assets/assetPaths";

export const INITIAL_PLAYER_STATS: PlayerStats = {
  maxHealth: 100,
  moveSpeed: 3,
  might: 1,
  area: 1,
  cooldown: 1,
  duration: 1,
  recovery: 0,
  luck: 1,
  growth: 1,
  greed: 1,
  curse: 1,
  revivals: 0,
  armor: 0,
  magnet: 1,
};

/**
 * Drawn size of a character frame in world units. The figures fill about three
 * quarters of the frame, so they stand roughly 2.1 units tall: a head taller
 * than the people they fight (1.8 to 1.95), so the hero stands out in a crowd.
 */
const CHARACTER_SCALE = 2.7;

export const CHARACTERS: Record<CharacterId, CharacterData> = {
  [CharacterId.Srulik]: {
    id: CharacterId.Srulik,
    name_he: "שרוליק",
    description_he:
      "נולד בקיבוץ, גדל על שוקו בשקית ומאמין שהכל יסתדר. ירד לתל אביב לסידור קצר בבנק ומאז לא מצא חניה.",
    starting_weapon_id: WeaponId.Sabra,
    passive_id: PassiveId.Privilege,
    stats: INITIAL_PLAYER_STATS,
    bonus_he: "נזק: עוד 10% כל 10 רמות, עד 50%",
    growth: {
      stat: "might",
      mode: "percent",
      perStep: 0.1,
      everyLevels: 10,
      maxSteps: 5,
    },
    sprite_config: {
      textureUrl: sprites.srulik,
      iconUrl: icons.srulik,
      index: 0,
      scale: CHARACTER_SCALE,
      spriteFrameSize: 200,
    },
  },
  [CharacterId.KingOfPitas]: {
    id: CharacterId.KingOfPitas,
    name_he: "מלך הפיתות",
    description_he:
      "התחיל מדוכן פיתות בשוק, הבטיח לעשות סדר וקיבל משרד עם נהג. עכשיו הוא עושה סדר בעצמו, פיתה אחרי פיתה.",
    starting_weapon_id: WeaponId.Pitas,
    passive_id: PassiveId.Privilege,
    stats: { ...INITIAL_PLAYER_STATS, maxHealth: 120, armor: 1 },
    bonus_he: "מתחיל עם 120 בריאות ושריון 1. עוד שריון כל 10 רמות, עד 3",
    growth: {
      stat: "armor",
      mode: "add",
      perStep: 1,
      everyLevels: 10,
      maxSteps: 3,
    },
    sprite_config: {
      textureUrl: sprites.kingOfPitas,
      iconUrl: icons.kingOfPitas,
      index: 0,
      scale: CHARACTER_SCALE,
      spriteFrameSize: 200,
    },
  },
  [CharacterId.Nahorai]: {
    id: CharacterId.Nahorai,
    name_he: "נהוראי",
    description_he:
      "לא ישן מאז המשחק האחרון של הקבוצה. הפקח רשם לו דוח שלישי השבוע, אז הוא עקר את התמרור והלך לברר את העניין.",
    starting_weapon_id: WeaponId.Crowbar,
    passive_id: PassiveId.WingsOfDivinePresence,
    stats: { ...INITIAL_PLAYER_STATS, maxHealth: 80, moveSpeed: 3.3 },
    bonus_he: "מהיר ב-10% אבל רק 80 בריאות. מהירות: עוד 5% כל 5 רמות, עד 20%",
    growth: {
      stat: "moveSpeed",
      mode: "percent",
      perStep: 0.05,
      everyLevels: 5,
      maxSteps: 4,
    },
    sprite_config: {
      textureUrl: sprites.nahorai,
      iconUrl: icons.nahorai,
      index: 0,
      scale: CHARACTER_SCALE,
      spriteFrameSize: 200,
    },
  },
  [CharacterId.Shimi]: {
    id: CharacterId.Shimi,
    name_he: "שימי",
    description_he:
      "מלך המנגל של חוף הים. שומר מקום מחמש בבוקר עם עשרים כסאות כתר, ומי שמתיישב בלי לשאול מקבל אחד לראש.",
    starting_weapon_id: WeaponId.KeterChairs,
    passive_id: PassiveId.Gat,
    stats: { ...INITIAL_PLAYER_STATS, might: 1.2, moveSpeed: 2.7 },
    bonus_he: "מכה חזק ב-20% אבל איטי ב-10%. שטח: עוד 10% כל 10 רמות, עד 30%",
    growth: {
      stat: "area",
      mode: "percent",
      perStep: 0.1,
      everyLevels: 10,
      maxSteps: 3,
    },
    sprite_config: {
      textureUrl: sprites.shimi,
      iconUrl: icons.shimi,
      index: 0,
      scale: CHARACTER_SCALE,
      spriteFrameSize: 200,
    },
  },
  [CharacterId.Mendel]: {
    id: CharacterId.Mendel,
    name_he: "מנדל",
    description_he:
      "עוצר כל עובר אורח עם \"אחי, הנחת תפילין היום?\". כשאף אחד לא עוצר, התרנגולות עושות את העבודה.",
    starting_weapon_id: WeaponId.Kaparot,
    passive_id: PassiveId.Extension,
    stats: { ...INITIAL_PLAYER_STATS, growth: 1.1 },
    bonus_he: "צובר ניסיון מהר ב-10%. זמן טעינה: פחות 3% כל 5 רמות, עד 15%",
    growth: {
      stat: "cooldown",
      mode: "percent",
      perStep: -0.03,
      everyLevels: 5,
      maxSteps: 5,
    },
    sprite_config: {
      textureUrl: sprites.mendel,
      iconUrl: icons.mendel,
      index: 0,
      scale: CHARACTER_SCALE,
      spriteFrameSize: 200,
    },
  },
  [CharacterId.Hanmael]: {
    id: CharacterId.Hanmael,
    name_he: "חנמאל",
    description_he:
      "ירד מהגבעה עם עדר עיזים ותעודת סיום של קורס נינג'יטסו בהתכתבות. בתל אביב הוא מרגיש בחוץ לארץ.",
    starting_weapon_id: WeaponId.StarOfDavid,
    passive_id: PassiveId.OutstretchedArm,
    stats: { ...INITIAL_PLAYER_STATS, luck: 1.2 },
    bonus_he: "מזל גבוה ב-20%. ריפוי: עוד 0.2 בשנייה כל 5 רמות, עד 1",
    growth: {
      stat: "recovery",
      mode: "add",
      perStep: 0.2,
      everyLevels: 5,
      maxSteps: 5,
    },
    sprite_config: {
      textureUrl: sprites.hanmael,
      iconUrl: icons.hanmael,
      index: 0,
      scale: CHARACTER_SCALE,
      spriteFrameSize: 200,
    },
  },
  // Poppea Pecorina of Vampire Survivors: a fast singer whose song lasts.
  [CharacterId.Shira]: {
    id: CharacterId.Shira,
    name_he: "שירה",
    description_he:
      "ביקשו ממנה לשיר רק במקלחת, אז היא הביאה מגבר. כשהיא פותחת את הפה, חצי מהקהל בורח והחצי השני עף.",
    starting_weapon_id: WeaponId.WomensSong,
    passive_id: PassiveId.EvilEye,
    stats: { ...INITIAL_PLAYER_STATS, moveSpeed: 3.6 },
    bonus_he: "מהירה ב-20%. משך פעולת הנשקים: עוד 1% בכל רמה",
    growth: {
      stat: "duration",
      mode: "percent",
      perStep: 0.01,
      everyLevels: 1,
      maxSteps: 100,
    },
    sprite_config: {
      textureUrl: sprites.shira,
      iconUrl: icons.shira,
      index: 0,
      scale: CHARACTER_SCALE,
      spriteFrameSize: 200,
    },
  },
};
