import type { CharacterId, EnemyId, WeaponId } from "@/types";
import {
  createEmptyRunStats,
  type RunStats,
} from "@/utils/meta/lifetimeStats";
import { CharacterId as Characters } from "@/types";

/**
 * The tally of the run being played. It is written to on every kill and hit,
 * so it lives outside the stores and is folded into the saved lifetime
 * statistics once, when the run ends.
 */
let run: RunStats = createEmptyRunStats(Characters.Srulik);

const bump = (counts: Record<string, number>, key: string, by = 1) => {
  counts[key] = (counts[key] ?? 0) + by;
};

const discover = (key: string) => {
  if (!run.discovered.includes(key)) run.discovered.push(key);
};

export const runStats = {
  reset(characterId: CharacterId): void {
    run = createEmptyRunStats(characterId);
  },

  /** The tally so far. Do not keep it: it is replaced on the next run. */
  get(): RunStats {
    return run;
  },

  recordKill(enemyId: EnemyId, weaponId: WeaponId | null): void {
    run.kills += 1;
    bump(run.killsByEnemy, enemyId);
    if (weaponId) {
      bump(run.killsByWeapon, weaponId);
      bump(run.killsByWeaponAndEnemy, `${weaponId}:${enemyId}`);
    }
  },

  recordDamage(weaponId: WeaponId, amount: number): void {
    bump(run.damageByWeapon, weaponId, amount);
  },

  recordWeaponLevel(weaponId: WeaponId, level: number): void {
    run.weaponLevels[weaponId] = Math.max(
      run.weaponLevels[weaponId] ?? 0,
      level,
    );
    discover(`weapon:${weaponId}`);
  },

  recordPassive(passiveId: string): void {
    discover(`passive:${passiveId}`);
  },

  recordPickup(pickupId: string): void {
    bump(run.pickups, pickupId);
    discover(`pickup:${pickupId}`);
  },

  recordRelic(relicId: string): void {
    if (!run.relics.includes(relicId)) run.relics.push(relicId);
  },

  recordChest: () => void (run.chests += 1),
  recordMeterBroken: () => void (run.metersBroken += 1),
  recordBossBeaten: () => void (run.bossesBeaten += 1),
  recordEvolution: () => void (run.evolutions += 1),
};
