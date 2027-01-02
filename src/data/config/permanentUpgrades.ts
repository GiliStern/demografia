import { passiveSprites } from "../../assets/assetPaths";
import { PassiveId, type PlayerStats } from "../../types";

/**
 * Permanent upgrades sold in the meta-shop for coins (the Power Up screen of
 * Vampire Survivors). Names follow the GDD; numbers follow the VS power-ups.
 *
 * Only stats that do something in the game today are offered. Not offered yet:
 * revivals (no revive logic), duration/amount (weapon stats, not player stats),
 * reroll/skip/banish/seal (no such mechanics).
 */
export enum PermanentUpgradeId {
  Might = "might",
  Armor = "armor",
  MaxHealth = "maxHealth",
  Recovery = "recovery",
  Cooldown = "cooldown",
  Area = "area",
  MoveSpeed = "moveSpeed",
  Magnet = "magnet",
  Luck = "luck",
  Growth = "growth",
  Greed = "greed",
  Curse = "curse",
}

export interface PermanentUpgrade {
  id: PermanentUpgradeId;
  name_he: string;
  description_he: string;
  iconUrl: string;
  stat: keyof PlayerStats;
  /**
   * "add": the stat grows by bonusPerRank per rank (armor, recovery).
   * "percent": the stat grows by bonusPerRank of its base value per rank
   * (0.05 = +5%, -0.025 = -2.5%).
   */
  mode: "add" | "percent";
  bonusPerRank: number;
  maxRank: number;
  /** Price of the first rank. */
  basePrice: number;
  /** Share of the base price added for every rank already owned (1 = +100%). */
  priceGrowth: number;
}

export type PermanentUpgradeRanks = Partial<Record<PermanentUpgradeId, number>>;

export const PERMANENT_UPGRADES: Record<PermanentUpgradeId, PermanentUpgrade> =
  {
    [PermanentUpgradeId.Might]: {
      id: PermanentUpgradeId.Might,
      name_he: "עוצמה יהודית",
      description_he: "+5% נזק",
      iconUrl: passiveSprites[PassiveId.Gat],
      stat: "might",
      mode: "percent",
      bonusPerRank: 0.05,
      maxRank: 5,
      basePrice: 200,
      priceGrowth: 1,
    },
    [PermanentUpgradeId.Armor]: {
      id: PermanentUpgradeId.Armor,
      name_he: "פרוטקשן",
      description_he: "+1 שריון",
      iconUrl: passiveSprites[PassiveId.Protection],
      stat: "armor",
      mode: "add",
      bonusPerRank: 1,
      maxRank: 3,
      basePrice: 600,
      priceGrowth: 1,
    },
    [PermanentUpgradeId.MaxHealth]: {
      id: PermanentUpgradeId.MaxHealth,
      name_he: "פריווילגיה",
      description_he: "+10% בריאות מקסימלית",
      iconUrl: passiveSprites[PassiveId.Privilege],
      stat: "maxHealth",
      mode: "percent",
      bonusPerRank: 0.1,
      maxRank: 3,
      basePrice: 200,
      priceGrowth: 1,
    },
    [PermanentUpgradeId.Recovery]: {
      id: PermanentUpgradeId.Recovery,
      name_he: 'מד"א',
      description_he: "+0.1 בריאות בשנייה",
      iconUrl: passiveSprites[PassiveId.MDA],
      stat: "recovery",
      mode: "add",
      bonusPerRank: 0.1,
      maxRank: 5,
      basePrice: 200,
      priceGrowth: 1,
    },
    [PermanentUpgradeId.Cooldown]: {
      id: PermanentUpgradeId.Cooldown,
      name_he: "ווסאח",
      description_he: "-2.5% זמן טעינה",
      iconUrl: passiveSprites[PassiveId.Wassach],
      stat: "cooldown",
      mode: "percent",
      bonusPerRank: -0.025,
      maxRank: 2,
      basePrice: 900,
      priceGrowth: 1,
    },
    [PermanentUpgradeId.Area]: {
      id: PermanentUpgradeId.Area,
      name_he: "נרות שבת",
      description_he: "+5% שטח פגיעה",
      iconUrl: passiveSprites[PassiveId.ShabbatCandles],
      stat: "area",
      mode: "percent",
      bonusPerRank: 0.05,
      maxRank: 2,
      basePrice: 300,
      priceGrowth: 1,
    },
    [PermanentUpgradeId.MoveSpeed]: {
      id: PermanentUpgradeId.MoveSpeed,
      name_he: "כנפי השכינה",
      description_he: "+5% מהירות תנועה",
      iconUrl: passiveSprites[PassiveId.WingsOfDivinePresence],
      stat: "moveSpeed",
      mode: "percent",
      bonusPerRank: 0.05,
      maxRank: 2,
      basePrice: 300,
      priceGrowth: 1,
    },
    [PermanentUpgradeId.Magnet]: {
      id: PermanentUpgradeId.Magnet,
      name_he: "מגנט",
      description_he: "+25% טווח איסוף",
      iconUrl: passiveSprites[PassiveId.Magnet],
      stat: "magnet",
      mode: "percent",
      bonusPerRank: 0.25,
      maxRank: 2,
      basePrice: 300,
      priceGrowth: 1,
    },
    [PermanentUpgradeId.Luck]: {
      id: PermanentUpgradeId.Luck,
      name_he: "הפרשת חלה",
      description_he: "+10% מזל",
      iconUrl: passiveSprites[PassiveId.Clover],
      stat: "luck",
      mode: "percent",
      bonusPerRank: 0.1,
      maxRank: 3,
      basePrice: 600,
      priceGrowth: 1,
    },
    [PermanentUpgradeId.Growth]: {
      id: PermanentUpgradeId.Growth,
      name_he: "מלכות שמיים",
      description_he: "+3% נקודות ניסיון",
      iconUrl: passiveSprites[PassiveId.Crown],
      stat: "growth",
      mode: "percent",
      bonusPerRank: 0.03,
      maxRank: 5,
      basePrice: 900,
      priceGrowth: 1,
    },
    [PermanentUpgradeId.Greed]: {
      id: PermanentUpgradeId.Greed,
      name_he: "תאוות בצע",
      description_he: "+10% מטבעות זהב",
      iconUrl: passiveSprites[PassiveId.Greed],
      stat: "greed",
      mode: "percent",
      bonusPerRank: 0.1,
      maxRank: 5,
      basePrice: 200,
      priceGrowth: 1,
    },
    [PermanentUpgradeId.Curse]: {
      id: PermanentUpgradeId.Curse,
      name_he: "עין הרע",
      description_he: "+10% אויבים: יותר, חזקים ומהירים יותר",
      iconUrl: passiveSprites[PassiveId.EvilEye],
      stat: "curse",
      mode: "percent",
      bonusPerRank: 0.1,
      maxRank: 5,
      basePrice: 1666,
      priceGrowth: 1,
    },
  };

export const PERMANENT_UPGRADE_LIST: PermanentUpgrade[] =
  Object.values(PERMANENT_UPGRADES);
