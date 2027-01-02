import {
  floorPickupSprites,
  type FloorPickupSpriteKey,
} from "../../assets/assetPaths";
import { FloorPickupId, type FloorPickupData } from "../../types";

function getPickupTexture(key: FloorPickupSpriteKey): string {
  return floorPickupSprites[key] ?? floorPickupSprites.coins;
}

export const FLOOR_PICKUPS: Record<FloorPickupId, FloorPickupData> = {
  [FloorPickupId.Coins]: {
    id: FloorPickupId.Coins,
    name_he: "מטבעות",
    description_he: "מטבעות בסיסיים.",
    goldAmount: 1,
    sprite_config: {
      textureUrl: getPickupTexture("coins"),
      index: 0,
      scale: 0.9,
      spriteFrameSize: 64,
    },
  },
  [FloorPickupId.Buchta]: {
    id: FloorPickupId.Buchta,
    name_he: "בוחטה",
    description_he: "גוש מזומנים בינוני.",
    goldAmount: 10,
    sprite_config: {
      textureUrl: getPickupTexture("buchta"),
      index: 0,
      scale: 1.5,
      spriteFrameSize: 64,
    },
  },
  [FloorPickupId.MassiveWadOfCash]: {
    id: FloorPickupId.MassiveWadOfCash,
    name_he: "ווחאד בוכטה",
    description_he: "גוש מזומנים ענק.",
    goldAmount: 50,
    sprite_config: {
      textureUrl: getPickupTexture("massive_wad_of_cash"),
      index: 0,
      scale: 1.5,
      spriteFrameSize: 64,
    },
  },
  [FloorPickupId.Hamin]: {
    id: FloorPickupId.Hamin,
    name_he: "חמין",
    description_he: "משיב מעט חיים.",
    healAmount: 30,
    sprite_config: {
      textureUrl: getPickupTexture("hamin"),
      index: 0,
      scale: 1.3,
      spriteFrameSize: 64,
    },
  },
  [FloorPickupId.Chest]: {
    id: FloorPickupId.Chest,
    name_he: "תיבה",
    description_he:
      "נופלת מבוס: זהב ושדרוגים חינם לפי דרגת התיבה, והתפתחות נשק אם אחת מוכנה.",
    goldAmount: 25,
    sprite_config: {
      textureUrl: getPickupTexture("chest"),
      index: 0,
      scale: 1.6,
      spriteFrameSize: 64,
    },
  },
  [FloorPickupId.Magnet]: {
    id: FloorPickupId.Magnet,
    name_he: "מגנט",
    description_he: "מושך את כל נקדות למשתמש.",
    sprite_config: {
      textureUrl: getPickupTexture("magnet"),
      index: 0,
      scale: 1,
      spriteFrameSize: 64,
    },
  },
  [FloorPickupId.Shofar]: {
    id: FloorPickupId.Shofar,
    name_he: "שופר",
    description_he: "תקיעה אחת מחסלת את כל מי שעל המסך.",
    sprite_config: {
      textureUrl: getPickupTexture("shofar"),
      index: 0,
      scale: 1.6,
      spriteFrameSize: 64,
    },
  },
  [FloorPickupId.RedLight]: {
    id: FloorPickupId.RedLight,
    name_he: "רמזור אדום",
    description_he: "כולם נעצרים במקום לכמה שניות.",
    sprite_config: {
      textureUrl: getPickupTexture("red_light"),
      index: 0,
      scale: 1.6,
      spriteFrameSize: 64,
    },
  },
  [FloorPickupId.StickerAlbum]: {
    id: FloorPickupId.StickerAlbum,
    name_he: "אלבום המדבקות",
    description_he: "אלבום אבוד עם מדבקה של כל מי שפגשת ברחוב.",
    isRelic: true,
    sprite_config: {
      textureUrl: getPickupTexture("sticker_album"),
      index: 0,
      scale: 1.8,
      spriteFrameSize: 64,
    },
  },
  [FloorPickupId.MitzvahTank]: {
    id: FloorPickupId.MitzvahTank,
    name_he: "טנק המצוות",
    description_he: "חונה בקצה העיר ומחכה שמישהו יניח תפילין.",
    isRelic: true,
    sprite_config: {
      textureUrl: getPickupTexture("mitzvah_tank"),
      index: 0,
      scale: 2.6,
      spriteFrameSize: 64,
    },
  },
};
