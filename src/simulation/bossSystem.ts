/**
 * Boss system: runs the special ability of every boss that is alive, on top
 * of the plain walk-at-the-player movement the enemy manager gives it.
 * Pure simulation: everything it touches comes in through `BossTickDeps`.
 */

import type { BossSpawn } from "@/data/config/bosses";

/** The part of an enemy the boss system reads and drives. */
export interface BossBody {
  position: { x: number; y: number };
  hp: number;
  maxHp: number;
  speed: number;
  flashTimer: number;
}

export interface BossTickDeps {
  /** The boss's enemy, or undefined once it is gone. */
  getBody(id: string): BossBody | undefined;
  getPlayerPosition(): { x: number; y: number };
  addHazard(hazard: {
    x: number;
    y: number;
    radius: number;
    delay: number;
    damage: number;
  }): void;
  random?: () => number;
}

export interface ActiveBoss {
  id: string;
  spawn: BossSpawn;
  /** 0..1 */
  hpRatio: number;
}

type Phase = "walk" | "windup" | "charge";

interface BossState {
  spawn: BossSpawn;
  baseSpeed: number;
  phase: Phase;
  /** Seconds left in the current phase. */
  timer: number;
}

export interface BossSystem {
  /** Call right after spawning the boss's enemy. */
  register(id: string, spawn: BossSpawn, baseSpeed: number): void;
  tick(delta: number, deps: BossTickDeps): void;
  /** The boss to show in the HUD (the latest one alive), if any. */
  getActive(deps: Pick<BossTickDeps, "getBody">): ActiveBoss | null;
  /** Forgets a boss that died; returns what it was. */
  handleDeath(id: string): BossSpawn | null;
  clear(): void;
}

export const getDueBosses = (
  schedule: readonly BossSpawn[],
  previousTime: number,
  now: number,
): BossSpawn[] =>
  schedule.filter((boss) => boss.time > previousTime && boss.time <= now);

export const createBossSystem = (): BossSystem => {
  const bosses = new Map<string, BossState>();

  return {
    register(id, spawn, baseSpeed) {
      bosses.set(id, {
        spawn,
        baseSpeed,
        phase: "walk",
        timer: spawn.ability.cooldown,
      });
    },

    tick(delta, deps) {
      const random = deps.random ?? Math.random;
      for (const [id, state] of bosses) {
        const body = deps.getBody(id);
        if (!body) {
          bosses.delete(id);
          continue;
        }
        if (body.hp <= 0) continue;

        const { ability } = state.spawn;
        state.timer -= delta;

        if (ability.kind === "barrage") {
          if (state.timer > 0) continue;
          state.timer = ability.cooldown;
          const player = deps.getPlayerPosition();
          for (let i = 0; i < ability.count; i++) {
            // The first spot is always right under the player.
            const angle = random() * Math.PI * 2;
            const distance = i === 0 ? 0 : Math.sqrt(random()) * ability.spread;
            deps.addHazard({
              x: player.x + Math.cos(angle) * distance,
              y: player.y + Math.sin(angle) * distance,
              radius: ability.radius,
              delay: ability.delay,
              damage: ability.damage,
            });
          }
          continue;
        }

        // Charge: walk → stop and flash → rush → walk.
        if (state.phase === "windup") {
          body.speed = 0;
          body.flashTimer = Math.max(body.flashTimer, 0.05);
        }
        if (state.timer > 0) continue;
        if (state.phase === "walk") {
          state.phase = "windup";
          state.timer = ability.windup;
          body.speed = 0;
        } else if (state.phase === "windup") {
          state.phase = "charge";
          state.timer = ability.duration;
          body.speed = state.baseSpeed * ability.speedMultiplier;
        } else {
          state.phase = "walk";
          state.timer = ability.cooldown;
          body.speed = state.baseSpeed;
        }
      }
    },

    getActive(deps) {
      let active: ActiveBoss | null = null;
      for (const [id, state] of bosses) {
        const body = deps.getBody(id);
        if (!body || body.hp <= 0) continue;
        active = {
          id,
          spawn: state.spawn,
          hpRatio: body.maxHp > 0 ? body.hp / body.maxHp : 0,
        };
      }
      return active;
    },

    handleDeath(id) {
      const state = bosses.get(id);
      if (!state) return null;
      bosses.delete(id);
      return state.spawn;
    },

    clear() {
      bosses.clear();
    },
  };
};

let globalSystem: BossSystem | null = null;

export const getBossSystem = (): BossSystem =>
  (globalSystem ??= createBossSystem());
