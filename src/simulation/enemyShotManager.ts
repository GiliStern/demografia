/** Shots fired by ranged enemies: they fly straight and hurt the player. */
export interface EnemyShot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  /** Seconds left before the shot fades. */
  remaining: number;
}

/** The player's body for a shot, in world units. */
export const PLAYER_SHOT_RADIUS = 0.35;

export interface EnemyShotManager {
  add(shot: EnemyShot): void;
  /** Moves the shots; calls `hurtPlayer` for each one that lands. */
  tick(
    delta: number,
    player: { x: number; y: number },
    hurtPlayer: (damage: number) => void,
  ): void;
  getShots(): readonly EnemyShot[];
  clear(): void;
}

export const createEnemyShotManager = (): EnemyShotManager => {
  let shots: EnemyShot[] = [];

  return {
    add(shot) {
      shots.push({ ...shot });
    },

    tick(delta, player, hurtPlayer) {
      if (shots.length === 0) return;
      for (const shot of shots) {
        shot.x += shot.vx * delta;
        shot.y += shot.vy * delta;
        shot.remaining -= delta;
        if (
          shot.remaining > 0 &&
          Math.hypot(player.x - shot.x, player.y - shot.y) <=
            shot.radius + PLAYER_SHOT_RADIUS
        ) {
          hurtPlayer(shot.damage);
          shot.remaining = 0;
        }
      }
      shots = shots.filter((shot) => shot.remaining > 0);
    },

    getShots: () => shots,

    clear() {
      shots = [];
    },
  };
};

let globalManager: EnemyShotManager | null = null;

export const getEnemyShotManager = (): EnemyShotManager =>
  (globalManager ??= createEnemyShotManager());
