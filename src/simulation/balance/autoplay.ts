/**
 * A headless player: runs a whole stage without drawing anything, on the same
 * stores, managers and stage director as the real game, and reports how the
 * run went. For tuning the pace without anyone having to sit and play.
 */
import { FLOOR_PICKUPS } from "@/data/config/floorPickups";
import { WALKER_RADIUS } from "@/data/config/obstacles";
import { WaveId } from "@/data/config/waves";
import { useGameStore } from "@/store/gameStore";
import { usePlayerStore } from "@/store/playerStore";
import { useProgressStore } from "@/store/progressStore";
import { useSessionStore } from "@/store/sessionStore";
import { useWeaponsStore } from "@/store/weaponsStore";
import { CharacterId, FloorPickupId, PauseReason, type EnemyId } from "@/types";
import {
  getAimDirection,
  stepPlayerPosition,
} from "@/utils/player/playerMovement";
import { handleEnemyDeaths } from "../enemyDeaths";
import { getEnemyManager, type EnemyRuntimeState } from "../enemyManager";
import { getGameplayContext } from "../gameplayContext";
import { getObstacleField } from "../obstacleField";
import { getProjectileManager } from "../projectileManager";
import { createStageDirector } from "../stageDirector";
import { getWeaponManager } from "../weapons/weaponManager";
import { getXpOrbManager } from "../xpOrbManager";

export interface AutoplaySample {
  t: number;
  level: number;
  kills: number;
  /** Health as a share of the maximum, 0..1. */
  health: number;
  enemies: number;
  onScreen: number;
  /** Kinds of enemies alive. */
  kinds: EnemyId[];
}

export interface AutoplayResult {
  /** Seconds survived, or the time limit. */
  seconds: number;
  died: boolean;
  won: boolean;
  samples: AutoplaySample[];
  /** When each kind of enemy was first alive. */
  firstSeen: Partial<Record<EnemyId, number>>;
}

export interface AutoplayOptions {
  maxSeconds?: number;
  seed?: number;
  /** Shop upgrades the player already bought. */
  upgradeRanks?: Record<string, number>;
  characterId?: CharacterId;
  /** Visible world, in units. Default: a narrow window, as on a phone. */
  view?: { width: number; height: number };
}

const STEP = 1 / 30;
/** How often the player changes their mind about where to go. */
const DECIDE_SECONDS = 0.25;
const SAMPLE_SECONDS = 15;
const DIRECTIONS = 16;
/** Moments, in seconds from now, at which a path is checked for enemies. */
const LOOK_AHEAD_SECONDS = [0.15, 0.4, 0.8, 1.3];
const SIGHT = 7;
const PICKUP_RANGE = 2.5;
/** How much room the player keeps, in units; set to match a recorded run. */
const CAUTION = 1;

const seededRandom = (seed: number) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

interface Vec2 {
  x: number;
  y: number;
}

/**
 * Keeps walking: where nobody will be touching the player a moment from now,
 * and, as long as that holds, towards dropped XP.
 */
const chooseDirection = (
  position: Vec2,
  previous: Vec2,
  moveSpeed: number,
): Vec2 => {
  const near: EnemyRuntimeState[] = [];
  getEnemyManager().forEachEnemy((enemy) => {
    if (enemy.hp <= 0) return;
    const gap = Math.hypot(
      enemy.position.x - position.x,
      enemy.position.y - position.y,
    );
    if (gap < SIGHT + enemy.hitRadius) near.push(enemy);
  });

  let goal: Vec2 | null = null;
  let goalDistance = 12;
  const consider = (spot: Vec2, pull: number) => {
    const away = Math.hypot(spot.x - position.x, spot.y - position.y) / pull;
    if (away < goalDistance) {
      goalDistance = away;
      goal = { x: spot.x, y: spot.y };
    }
  };
  getXpOrbManager().forEachOrb((orb) => consider(orb.position, 1));
  for (const pickup of useGameStore.getState().floorPickupsMap.values()) {
    if (!FLOOR_PICKUPS[pickup.pickupId]?.isRelic) consider(pickup.position, 2);
  }

  let best = previous;
  let bestScore = -Infinity;
  for (let i = 0; i < DIRECTIONS; i++) {
    const angle = (i / DIRECTIONS) * Math.PI * 2;
    const direction = { x: Math.cos(angle), y: Math.sin(angle) };
    let danger = 0;
    for (const ahead of LOOK_AHEAD_SECONDS) {
      const x = position.x + direction.x * moveSpeed * ahead;
      const y = position.y + direction.y * moveSpeed * ahead;
      for (const enemy of near) {
        const dx = position.x - enemy.position.x;
        const dy = position.y - enemy.position.y;
        const gapNow = Math.hypot(dx, dy) || 1;
        const walk = Math.min(enemy.speed * ahead, gapNow) / gapNow;
        const flight = enemy.flightVelocity;
        const enemyX = enemy.position.x + (flight ? flight.x * ahead : dx * walk);
        const enemyY = enemy.position.y + (flight ? flight.y * ahead : dy * walk);
        const gap = Math.hypot(enemyX - x, enemyY - y) - enemy.hitRadius;
        if (gap < CAUTION) danger += (1 - Math.max(0, gap) / CAUTION) ** 2;
      }
    }
    let score = -danger * 4;
    score += (direction.x * previous.x + direction.y * previous.y) * 0.3;
    if (goal) {
      const { x, y } = goal as Vec2;
      const length = Math.hypot(x - position.x, y - position.y) || 1;
      score +=
        ((x - position.x) * direction.x + (y - position.y) * direction.y) /
        length;
    }
    if (score > bestScore) {
      bestScore = score;
      best = direction;
    }
  }
  return best;
};

/** Answers a level-up or a chest the way a new player does: at random. */
const answerScreens = () => {
  for (let guard = 0; guard < 50; guard++) {
    const session = useSessionStore.getState();
    if (!session.isPaused) return;
    const choices =
      session.pauseReason === PauseReason.Chest
        ? (session.chestReward?.choices ?? [])
        : session.upgradeChoices;
    const choice = choices[Math.floor(Math.random() * choices.length)];
    if (session.pauseReason === PauseReason.Chest) {
      if (choice) session.pickChestGift(choice);
      else session.closeChest();
    } else if (choice) session.applyUpgrade(choice);
    else session.resumeFromLevelUp();
  }
};

export const autoplay = ({
  maxSeconds = 900,
  seed = 1,
  upgradeRanks = {},
  characterId = CharacterId.Srulik,
  view = { width: 17, height: 30 },
}: AutoplayOptions = {}): AutoplayResult => {
  const systemRandom = Math.random;
  Math.random = seededRandom(seed);
  try {
    useProgressStore.setState({
      ...useProgressStore.getInitialState(),
      upgradeRanks,
    });
    useGameStore.getState().updateViewportBounds({
      halfWidth: view.width / 2,
      halfHeight: view.height / 2,
      width: view.width,
      height: view.height,
    });
    useSessionStore.getState().startGame(characterId, WaveId.TelAviv);
    const director = createStageDirector();

    const samples: AutoplaySample[] = [];
    const firstSeen: AutoplayResult["firstSeen"] = {};
    let clock = 0;
    let decideAt = 0;
    let sampleAt = 0;
    let direction: Vec2 = { x: 1, y: 0 };

    while (useSessionStore.getState().isRunning && clock < maxSeconds) {
      answerScreens();
      clock += STEP;
      const session = useSessionStore.getState();
      session.updateTimer(STEP);

      const player = usePlayerStore.getState();
      if (clock >= decideAt) {
        direction = chooseDirection(
          player.playerPosition,
          direction,
          player.getEffectivePlayerStats().moveSpeed,
        );
        decideAt = clock + DECIDE_SECONDS;
      }
      const stats = player.getEffectivePlayerStats();
      const position = stepPlayerPosition(
        player.playerPosition,
        direction,
        stats.moveSpeed,
        STEP,
      );
      getObstacleField().resolve(position, WALKER_RADIUS);
      player.setPlayerPosition(position);
      player.setPlayerDirection(getAimDirection(direction, direction.x < 0));
      if (stats.recovery > 0) player.heal(stats.recovery * STEP);

      const ctx = getGameplayContext();
      getWeaponManager().tick(
        STEP,
        clock,
        useWeaponsStore.getState().activeWeapons,
        ctx,
      );
      getProjectileManager().tick(STEP, clock, ctx.getProjectileTickContext());
      director.tick(STEP);
      handleEnemyDeaths(
        getEnemyManager().tick(STEP, clock, ctx.getEnemyTickContext()),
      );
      getXpOrbManager().tick(STEP, ctx.getXpOrbTickContext());

      const reach = PICKUP_RANGE * stats.magnet;
      for (const pickup of [
        ...useGameStore.getState().floorPickupsMap.values(),
      ]) {
        const gap = Math.hypot(
          pickup.position.x - position.x,
          pickup.position.y - position.y,
        );
        if (gap > reach || pickup.pickupId === FloorPickupId.Magnet) continue;
        useSessionStore
          .getState()
          .collectPickup(pickup.pickupId, pickup.payload ?? undefined);
        useGameStore.getState().removeFloorPickup(pickup.id);
      }

      if (clock < sampleAt) continue;
      sampleAt += SAMPLE_SECONDS;
      const kinds = new Set<EnemyId>();
      let onScreen = 0;
      getEnemyManager().forEachEnemy((enemy) => {
        kinds.add(enemy.typeId);
        firstSeen[enemy.typeId] ??= Math.round(clock);
        if (
          Math.abs(enemy.position.x - position.x) <= view.width / 2 &&
          Math.abs(enemy.position.y - position.y) <= view.height / 2
        ) {
          onScreen++;
        }
      });
      const now = useSessionStore.getState();
      samples.push({
        t: Math.round(clock),
        level: now.level,
        kills: now.killCount,
        health:
          usePlayerStore.getState().currentHealth /
          usePlayerStore.getState().getEffectivePlayerStats().maxHealth,
        enemies: getEnemyManager().getCount(),
        onScreen,
        kinds: [...kinds],
      });
    }

    const end = useSessionStore.getState();
    const result = {
      seconds: Math.round(end.runTimer),
      died: end.isGameOver && !end.gameWon,
      won: end.gameWon,
      samples,
      firstSeen,
    };
    end.resetToMainMenu();
    return result;
  } finally {
    Math.random = systemRandom;
  }
};
