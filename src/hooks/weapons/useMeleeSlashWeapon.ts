/**
 * Melee slash weapon (Whip-style) - no projectiles and no physics bodies.
 * Every cooldown it swings next to the player and damages each enemy inside
 * the slash rectangle once. The returned slashes are only for drawing.
 */
import { useCallback, useRef, useState } from "react";
import type { SpriteConfig, WeaponId } from "@/types";
import { getWeapon } from "@/data/config/weaponsNormalized";
import { METER_COLLISION_RADIUS } from "@/data/config/meters";
import { getGameplayContext } from "@/simulation/gameplayContext";
import { getEnemyManager } from "@/simulation/enemyManager";
import { usePauseAwareFrame } from "@/hooks/game/usePauseAwareFrame";
import {
  buildWeaponRuntime,
  shouldFire,
  type WeaponRuntime,
} from "@/utils/weapons/weaponLifecycle";
import {
  buildSlashSchedule,
  getSlashRect,
  isInSlash,
  takeDueSlashes,
  type ScheduledSlash,
  type SlashSide,
} from "@/utils/weapons/meleeSlash";

// Same enemy size the projectile and orbit weapons assume.
const ENEMY_HIT_RADIUS = 0.5;

export interface ActiveSlash {
  id: string;
  side: SlashSide;
  row: number;
  /** Size multiplier (weapon area x player area) at the moment of the swing. */
  area: number;
}

const strike = (slash: ScheduledSlash, runtime: WeaponRuntime) => {
  const ctx = getGameplayContext();
  const { applyEnemyHit, onMeterHit, getMeterPositions } =
    ctx.getProjectileTickContext();
  const rect = getSlashRect(
    ctx.getPlayerPosition(),
    slash.side,
    slash.row,
    runtime.area,
  );
  const hitDir = { x: slash.side, y: 0 };

  getEnemyManager().forEachEnemy((enemy) => {
    // Dying enemies are still drawn but can no longer be hit.
    if (enemy.hp <= 0) return;
    if (!isInSlash(rect, enemy.position, ENEMY_HIT_RADIUS)) return;
    applyEnemyHit({
      enemyId: enemy.id,
      damage: runtime.damage,
      knockback: runtime.knockback,
      hitDir,
    });
  });

  for (const [meterId, meterPos] of getMeterPositions()) {
    if (isInSlash(rect, meterPos, METER_COLLISION_RADIUS)) onMeterHit(meterId);
  }
};

export const useMeleeSlashWeapon = ({ weaponId }: { weaponId: WeaponId }) => {
  const [slashes, setSlashes] = useState<ActiveSlash[]>([]);
  // Own clock that only advances while the game runs, so pausing never skips a cooldown.
  const timeRef = useRef(0);
  const lastFireTime = useRef(Number.NEGATIVE_INFINITY);
  const pending = useRef<ScheduledSlash[]>([]);
  const nextId = useRef(0);

  const weapon = getWeapon(weaponId);

  usePauseAwareFrame((_, delta) => {
    if (!weapon) return;
    timeRef.current += delta;
    const time = timeRef.current;

    const ctx = getGameplayContext();
    const runtime = buildWeaponRuntime(
      ctx.getWeaponStats(weaponId),
      ctx.getEffectivePlayerStats(),
    );

    if (shouldFire(time, lastFireTime.current, runtime.cooldown)) {
      const facing: SlashSide = ctx.getPlayerDirection().x < 0 ? -1 : 1;
      pending.current.push(
        ...buildSlashSchedule(runtime.amount, time, facing),
      );
      lastFireTime.current = time;
    }

    if (pending.current.length === 0) return;
    const { due, remaining } = takeDueSlashes(pending.current, time);
    if (due.length === 0) return;
    pending.current = remaining;

    const started = due.map((slash): ActiveSlash => {
      strike(slash, runtime);
      return {
        id: `${weaponId}-${nextId.current++}`,
        side: slash.side,
        row: slash.row,
        area: runtime.area,
      };
    });
    setSlashes((current) => [...current, ...started]);
  });

  const removeSlash = useCallback((id: string) => {
    setSlashes((current) => current.filter((slash) => slash.id !== id));
  }, []);

  const spriteConfig: SpriteConfig = weapon?.spriteConfig ?? {
    textureUrl: "",
    index: 0,
    scale: 1,
  };

  return { slashes, removeSlash, spriteConfig };
};
