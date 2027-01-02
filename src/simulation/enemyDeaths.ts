import { BOSS_CHEST_TIER } from "@/data/config/chests";
import { useGameStore } from "@/store/gameStore";
import { useSessionStore } from "@/store/sessionStore";
import { FloorPickupId } from "@/types";
import { generatePrefixedId } from "@/utils/common/idGenerator";
import { buildEnemyDeathRewards } from "@/utils/entities/enemyLifecycle";
import { getBossSystem } from "./bossSystem";
import type { EnemyDeathEvent } from "./enemyManager";
import { getParticleManager, PARTICLES } from "./particleManager";
import { runStats } from "./runStats";
import { addShake, SHAKE } from "./screenShake";
import { getXpOrbManager } from "./xpOrbManager";

/** What every kill of the last enemy tick leaves behind: XP, chests, a win. */
export const handleEnemyDeaths = (
  deathEvents: readonly EnemyDeathEvent[],
): void => {
  for (const ev of deathEvents) {
    if (ev.wasCulled) continue;
    const rewards = buildEnemyDeathRewards({
      position: ev.position,
      xpValue: ev.xpDrop,
    });
    getXpOrbManager().addOrb(rewards.xpOrb);
    if (rewards.killIncrement > 0) {
      useSessionStore.getState().addKill();
      runStats.recordKill(ev.typeId, ev.killedBy ?? null);
    }
    if (ev.isBoss) {
      runStats.recordBossBeaten();
      // Beating the final boss wins the stage.
      if (getBossSystem().handleDeath(ev.id)?.isFinal) {
        useSessionStore.getState().endGame({ won: true });
        break;
      }
    }
    const isBig = ev.isMiniboss || ev.isBoss;
    getParticleManager().burst(
      ev.position,
      isBig ? PARTICLES.bigDeath : PARTICLES.death,
    );
    if (isBig) addShake(SHAKE.bigDeath);
    if (isBig) {
      useGameStore.getState().addFloorPickup({
        id: generatePrefixedId("pickup"),
        position: { ...ev.position },
        pickupId: FloorPickupId.Chest,
        ...(ev.isBoss && { payload: { minChestTier: BOSS_CHEST_TIER } }),
      });
    }
  }
};
