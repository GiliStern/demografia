import telAvivLoopBg from "./bg/tel_aviv_loop2.png";
import telAvivGroundAtlas from "./bg/telaviv_ground_atlas.png";

import mainBanner from "./main_banner.webp";

import pricklyIcon from "./icons/prickly_icon.png";
import chairIcon from "./icons/chair_icon.png";
import chickenCircleIcon from "./icons/chicken_circle.png";
import pitaIcon from "./icons/pita_icon.png";
import srulikIcon from "./icons/srulik_icon.png";
import starOfDavidIcon from "./icons/star_of_david_icon.png";
import kingOfPitasIcon from "./icons/king_of_pitas_icon.png";
import nahoraiIcon from "./icons/nahorai_icon.png";
import shimiIcon from "./icons/shimi_icon.png";
import mendelIcon from "./icons/mendel_icon.png";
import hanmaelIcon from "./icons/hanmael_icon.png";
import crowbarIcon from "./icons/crowbar_icon.png";
import ambaIcon from "./icons/amba_icon.png";
import shiraIcon from "./icons/shira_icon.png";
import microphoneIcon from "./icons/microphone_icon.png";
import coinIcon from "./sprites/passive-items/coin.png";
import rerollIcon from "./icons/meta/reroll.png";
import skipIcon from "./icons/meta/skip.png";
import banishIcon from "./icons/meta/banish.png";
import revivalIcon from "./icons/meta/revival.png";
import stickerAlbumIcon from "./icons/meta/sticker_album.png";
import mitzvahTankIcon from "./icons/meta/mitzvah_tank.png";
import lockIcon from "./icons/meta/lock.png";
import tlvBg from "./music/tlv_bg.mpeg";
import menuBg from "./music/menu_bg.mpeg";

import hitSfx from "./sfx/hit.wav";
import levelUpSfx from "./sfx/levelup.wav";
import menuClickSfx from "./sfx/menu_click.wav";
import applauseSfx from "./sfx/applause.wav";

import catSprite from "./sprites/cat.png";
import crowSprite from "./sprites/crow.png";
import iranSprite from "./sprites/iran.png";
import lightRailSprite from "./sprites/light_rail.png";
import protesterSprite from "./sprites/protester.png";
import chairSprite from "./sprites/chair.png";
import crowbarSprite from "./sprites/crowbar.png";
import chickenSprite from "./sprites/chicken.png";
import hipsterSprite from "./sprites/hipster.png";
import pitaSprite from "./sprites/Pita.png";
import pricklySprite from "./sprites/prickly.png";
import scooterSwarmSprite from "./sprites/scooter swarm.png";
import srulikSprite from "./sprites/srulik.png";
import kingOfPitasSprite from "./sprites/king_of_pitas.png";
import nahoraiSprite from "./sprites/nahorai.png";
import shimiSprite from "./sprites/shimi.png";
import mendelSprite from "./sprites/mendel.png";
import hanmaelSprite from "./sprites/hanmael.png";
import shiraSprite from "./sprites/shira.png";
import starOfDavidSprite from "./sprites/star_of_david.png";
import tiktokStarSprite from "./sprites/tiktok star.png";
import touristSprite from "./sprites/tourist.png";
import xpSprite from "./sprites/xp.png";
import meterSprite from "./sprites/meter.png";
import obstaclesSprite from "./sprites/obstacles.png";

// Floor pickup sprites (from meter drops)
import coinSprite from "./sprites/passive-items/coin.png";
import buchtaSprite from "./sprites/passive-items/buchta.png";
import haminSprite from "./sprites/passive-items/hamin.png";
import magnetSprite from "./sprites/passive-items/magnet.png";
import massiveWadSprite from "./sprites/passive-items/massive_wad_of_cash.png";
import chestSprite from "./sprites/passive-items/chest.png";
import shofarSprite from "./sprites/passive-items/shofar.png";
import redLightSprite from "./sprites/passive-items/red_light.png";

// Passive item sprites
import candlesSprite from "./sprites/passive-items/candles.png";
import gatSprite from "./sprites/passive-items/gat.png";
import madaSprite from "./sprites/passive-items/mada.png";
import priviledgeSprite from "./sprites/passive-items/priviledge.png";
import protectionSprite from "./sprites/passive-items/protection.png";
import wassachSprite from "./sprites/passive-items/wassach.png";
import wingsSprite from "./sprites/passive-items/wings.png";
import increaseJoySprite from "./sprites/passive-items/increaseJoy.png";
import attractionSprite from "./sprites/passive-items/attraction.png";
import outstretchedArmSprite from "./sprites/passive-items/arm.png";
import hallaSprite from "./sprites/passive-items/hallah.png";
import crownSprite from "./sprites/passive-items/crown.png";
import extensionSprite from "./sprites/passive-items/extension.png";
import greedSprite from "./sprites/passive-items/greed.png";
import evilEyeSprite from "./sprites/passive-items/evil_eye.png";
import { PassiveId } from "@/types";

export const bg = {
  telAvivLoop: telAvivLoopBg,
  telAvivGroundAtlas,
};

export const banners = {
  main: mainBanner,
};

export const icons = {
  prickly: pricklyIcon,
  chair: chairIcon,
  chicken: chickenCircleIcon,
  pita: pitaIcon,
  srulik: srulikIcon,
  kingOfPitas: kingOfPitasIcon,
  nahorai: nahoraiIcon,
  shimi: shimiIcon,
  mendel: mendelIcon,
  hanmael: hanmaelIcon,
  starOfDavid: starOfDavidIcon,
  crowbar: crowbarIcon,
  amba: ambaIcon,
  shira: shiraIcon,
  microphone: microphoneIcon,
  coin: coinIcon,
  reroll: rerollIcon,
  skip: skipIcon,
  banish: banishIcon,
  revival: revivalIcon,
  stickerAlbum: stickerAlbumIcon,
  mitzvahTank: mitzvahTankIcon,
  lock: lockIcon,
};

export const music = {
  tlvBg,
  menuBg,
};

export const sfx = {
  hit: hitSfx,
  levelUp: levelUpSfx,
  menuClick: menuClickSfx,
  // game over sfx
  applause: applauseSfx,
};

export const sprites = {
  cat: catSprite,
  crow: crowSprite,
  iran: iranSprite,
  lightRail: lightRailSprite,
  protester: protesterSprite,
  chair: chairSprite,
  chicken: chickenSprite,
  hipster: hipsterSprite,
  pita: pitaSprite,
  prickly: pricklySprite,
  scooterSwarm: scooterSwarmSprite,
  srulik: srulikSprite,
  starOfDavid: starOfDavidSprite,
  crowbar: crowbarSprite,
  tiktokStar: tiktokStarSprite,
  tourist: touristSprite,
  xp: xpSprite,
  kingOfPitas: kingOfPitasSprite,
  nahorai: nahoraiSprite,
  shimi: shimiSprite,
  mendel: mendelSprite,
  hanmael: hanmaelSprite,
  shira: shiraSprite,
  meter: meterSprite,
  obstacles: obstaclesSprite,
};

/** Keys for floor pickup sprites */
export type FloorPickupSpriteKey =
  | "coins"
  | "buchta"
  | "massive_wad_of_cash"
  | "hamin"
  | "magnet"
  | "chest"
  | "shofar"
  | "red_light"
  | "sticker_album"
  | "mitzvah_tank";

/** Sprites for floor pickups dropped by meters */
export const floorPickupSprites: Record<FloorPickupSpriteKey, string> = {
  coins: coinSprite,
  buchta: buchtaSprite,
  massive_wad_of_cash: massiveWadSprite,
  hamin: haminSprite,
  magnet: magnetSprite,
  chest: chestSprite,
  shofar: shofarSprite,
  red_light: redLightSprite,
  sticker_album: stickerAlbumIcon,
  mitzvah_tank: mitzvahTankIcon,
};

export const passiveSprites: Record<PassiveId, string> = {
  [PassiveId.IncreaseJoy]: increaseJoySprite,
  [PassiveId.ShabbatCandles]: candlesSprite,
  [PassiveId.Gat]: gatSprite,
  [PassiveId.MDA]: madaSprite,
  [PassiveId.Privilege]: priviledgeSprite,
  [PassiveId.Protection]: protectionSprite,
  [PassiveId.Wassach]: wassachSprite,
  [PassiveId.WingsOfDivinePresence]: wingsSprite,
  [PassiveId.Magnet]: attractionSprite,
  [PassiveId.OutstretchedArm]: outstretchedArmSprite,
  [PassiveId.Clover]: hallaSprite,
  [PassiveId.Crown]: crownSprite,
  [PassiveId.Extension]: extensionSprite,
  [PassiveId.Greed]: greedSprite,
  [PassiveId.EvilEye]: evilEyeSprite,
};

export const placeholders = {
  sprite: starOfDavidSprite,
  passive: priviledgeSprite, // Default placeholder for passives without graphics
};
