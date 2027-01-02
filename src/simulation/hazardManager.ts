/**
 * Hazards: marked spots on the ground that explode after a delay and hurt the
 * player if they are still standing there (the missile boss's barrage).
 * The mark gives the player time to walk out.
 */

/** How long the explosion stays on screen after it goes off. */
export const HAZARD_BLAST_SECONDS = 0.3;

export interface Hazard {
  x: number;
  y: number;
  radius: number;
  /** Seconds from the mark appearing to the explosion. */
  delay: number;
  damage: number;
  elapsed: number;
  exploded: boolean;
}

export interface HazardManager {
  add(hazard: Pick<Hazard, "x" | "y" | "radius" | "delay" | "damage">): void;
  /** Advances every hazard; calls `hurtPlayer` for each explosion that hits. */
  tick(
    delta: number,
    player: { x: number; y: number },
    hurtPlayer: (damage: number) => void,
  ): void;
  /** Live hazards, including the ones currently exploding. Read-only. */
  getHazards(): readonly Hazard[];
  clear(): void;
}

export const createHazardManager = (): HazardManager => {
  let hazards: Hazard[] = [];

  return {
    add(hazard) {
      hazards.push({ ...hazard, elapsed: 0, exploded: false });
    },

    tick(delta, player, hurtPlayer) {
      let anyDone = false;
      for (const hazard of hazards) {
        hazard.elapsed += delta;
        if (!hazard.exploded && hazard.elapsed >= hazard.delay) {
          hazard.exploded = true;
          const distance = Math.hypot(player.x - hazard.x, player.y - hazard.y);
          if (distance <= hazard.radius) hurtPlayer(hazard.damage);
        }
        if (hazard.elapsed >= hazard.delay + HAZARD_BLAST_SECONDS) {
          anyDone = true;
        }
      }
      if (anyDone) {
        hazards = hazards.filter(
          (hazard) => hazard.elapsed < hazard.delay + HAZARD_BLAST_SECONDS,
        );
      }
    },

    getHazards: () => hazards,

    clear() {
      hazards = [];
    },
  };
};

let globalManager: HazardManager | null = null;

export const getHazardManager = (): HazardManager =>
  (globalManager ??= createHazardManager());
