import { shouldFire } from "@/utils/weapons/weaponLifecycle";
import {
  SLASH_VISUAL_DURATION,
  buildSlashSchedule,
  getSlashRect,
  isInSlash,
  takeDueSlashes,
  type ScheduledSlash,
  type SlashSide,
} from "@/utils/weapons/meleeSlash";
import { hitEverythingInArea } from "./hits";
import type { MeleeSlashSystem, WeaponTickEnv } from "./types";

/**
 * Whip-style slash: every cooldown it swings next to the player and damages
 * each enemy inside the slash rectangle once.
 */
export const createMeleeSlashSystem = (): MeleeSlashSystem => {
  let lastFireTime = Number.NEGATIVE_INFINITY;
  let pending: ScheduledSlash[] = [];
  let slashCount = 0;

  const strike = (
    slash: ScheduledSlash,
    { ctx, runtime, weaponId }: WeaponTickEnv,
  ) => {
    const rect = getSlashRect(
      ctx.getPlayerPosition(),
      slash.side,
      slash.row,
      runtime.area,
    );
    hitEverythingInArea({
      ctx,
      weaponId,
      damage: runtime.damage,
      knockback: runtime.knockback,
      touches: (position, radius) => isInSlash(rect, position, radius),
      pushDirection: () => ({ x: slash.side, y: 0 }),
    });
  };

  const system: MeleeSlashSystem = {
    kind: "melee_slash",
    slashes: [],
    time: 0,
    update(env) {
      const { time, runtime, ctx, weaponId } = env;
      system.time = time;
      system.slashes = system.slashes.filter(
        (slash) => time - slash.startedAt < SLASH_VISUAL_DURATION,
      );

      if (shouldFire(time, lastFireTime, runtime.cooldown)) {
        const facing: SlashSide = ctx.getPlayerDirection().x < 0 ? -1 : 1;
        pending.push(...buildSlashSchedule(runtime.amount, time, facing));
        lastFireTime = time;
      }

      if (pending.length === 0) return;
      const { due, remaining } = takeDueSlashes(pending, time);
      pending = remaining;
      for (const slash of due) {
        strike(slash, env);
        system.slashes.push({
          ...slash,
          id: `${weaponId}-${slashCount++}`,
          area: runtime.area,
          startedAt: time,
        });
      }
    },
  };
  return system;
};
