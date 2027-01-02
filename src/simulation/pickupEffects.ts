import type { ViewportBounds } from "@/types";
import type { EnemyManager } from "./enemyManager";

export const PICKUP_EFFECTS = {
  /** How long the red light holds the enemies in place. */
  freezeSeconds: 6,
  /** What the shofar does to a miniboss or a boss instead of killing it. */
  shofarBossDamage: 300,
  /** How far past the screen edge the shofar still reaches. */
  shofarMargin: 1,
} as const;

/**
 * The shofar: every enemy on screen dies (through the normal death path, so
 * it still drops XP and counts as a kill). Minibosses and bosses only take a
 * fixed hit. Returns how many enemies were hit.
 */
export function blowShofar(
  manager: EnemyManager,
  playerPosition: { x: number; y: number },
  bounds: ViewportBounds | null,
): number {
  const hits: { id: string; damage: number }[] = [];
  manager.forEachEnemy((enemy) => {
    if (enemy.hp <= 0) return;
    if (bounds) {
      const dx = Math.abs(enemy.position.x - playerPosition.x);
      const dy = Math.abs(enemy.position.y - playerPosition.y);
      if (
        dx > bounds.halfWidth + PICKUP_EFFECTS.shofarMargin ||
        dy > bounds.halfHeight + PICKUP_EFFECTS.shofarMargin
      ) {
        return;
      }
    }
    hits.push({
      id: enemy.id,
      damage:
        enemy.isBoss || enemy.isMiniboss
          ? PICKUP_EFFECTS.shofarBossDamage
          : enemy.hp,
    });
  });
  for (const hit of hits) {
    manager.applyDamage(hit.id, hit.damage);
  }
  return hits.length;
}
