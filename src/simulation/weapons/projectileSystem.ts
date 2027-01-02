import type { CentralizedProjectile } from "@/types";
import { shouldFire } from "@/utils/weapons/weaponLifecycle";
import {
  nearestEnemyDirection,
  radialDirections,
  type Vec2,
} from "@/utils/weapons/weaponMath";
import { buildVelocity } from "@/utils/weapons/weaponProjectiles";
import {
  toCentralizedProjectile,
  type ToCentralizedProjectileOverrides,
} from "@/utils/weapons/toCentralizedProjectile";
import { resolveDirection } from "@/utils/weapons/weaponUtils";
import type { ProjectileWeaponSystem, WeaponTickEnv } from "./types";

type Targeting =
  | "playerDirection"
  | "nearestEnemy"
  | "radial"
  | "randomDirection"
  | "arc";

export interface ProjectilePattern {
  targeting: Targeting;
  behaviorType?: CentralizedProjectile["behaviorType"];
  /** Fire the shots of one volley one after another instead of all at once. */
  stagger?: boolean;
}

/** Seconds between the shots of a staggered volley. */
export const STAGGER_SECONDS = 0.3;
/** Sideways velocity added per shot so a volley fans out. */
const SPREAD_STEP = 0.1;
const ARC_GRAVITY = 9.8;
const ARC_MIN_ANGLE = Math.PI / 4;
const ARC_ANGLE_SPAN = Math.PI / 2;

const fromAngle = (angle: number, speed: number): Vec2 => ({
  x: Math.cos(angle) * speed,
  y: Math.sin(angle) * speed,
});

const shotVelocity = (
  targeting: Targeting,
  index: number,
  { ctx, runtime }: WeaponTickEnv,
  random: () => number,
): Vec2 => {
  const facing = () => {
    const direction = ctx.getPlayerDirection();
    return resolveDirection(direction.x, direction.y);
  };

  switch (targeting) {
    case "playerDirection": {
      const velocity = buildVelocity(facing(), runtime.speed);
      const offset = SPREAD_STEP * (index - (runtime.amount - 1) / 2);
      return { x: velocity.x + offset, y: velocity.y + offset };
    }
    case "nearestEnemy": {
      const target =
        nearestEnemyDirection(
          ctx.getPlayerPosition(),
          ctx.getEnemyPositions(),
        ) ?? facing();
      return buildVelocity(target, runtime.speed);
    }
    case "radial": {
      const directions = radialDirections(runtime.amount);
      return buildVelocity(directions[index] ?? { x: 1, y: 0 }, runtime.speed);
    }
    case "randomDirection":
      return fromAngle(random() * Math.PI * 2, runtime.speed);
    case "arc":
      return fromAngle(
        random() * ARC_ANGLE_SPAN + ARC_MIN_ANGLE,
        runtime.speed,
      );
  }
};

/**
 * Fires projectiles on a cooldown. The projectiles themselves are moved,
 * collided and drawn by the projectile manager.
 */
export const createProjectileSystem = (
  pattern: ProjectilePattern,
  random: () => number = Math.random,
): ProjectileWeaponSystem => {
  let lastFireTime = 0;
  let pendingShots: number[] = [];
  let nextShotTime = 0;
  let shotCount = 0;

  const overrides: ToCentralizedProjectileOverrides | undefined =
    pattern.targeting === "arc"
      ? { acceleration: { x: 0, y: -ARC_GRAVITY } }
      : undefined;

  const spawn = (index: number, env: WeaponTickEnv): CentralizedProjectile => {
    const { ctx, runtime, weapon, weaponId, clockTime } = env;
    const position = ctx.getPlayerPosition();
    return toCentralizedProjectile(
      {
        id: `${weaponId}-${shotCount++}`,
        position: { x: position.x, y: position.y, z: 0 },
        velocity: shotVelocity(pattern.targeting, index, env, random),
        duration: runtime.duration,
        damage: runtime.damage,
        pierce: runtime.pierce,
      },
      weapon,
      weaponId,
      clockTime,
      pattern.behaviorType ?? "normal",
      overrides,
      runtime.area,
    );
  };

  return {
    kind: "projectile",
    update(env) {
      const { time, runtime, ctx } = env;

      if (shouldFire(time, lastFireTime, runtime.cooldown)) {
        lastFireTime = time;
        const amount = Math.max(1, runtime.amount);
        const indices = Array.from({ length: amount }, (_, index) => index);
        if (pattern.stagger) {
          pendingShots.push(...indices);
          nextShotTime = time;
        } else {
          ctx.addProjectiles(indices.map((index) => spawn(index, env)));
        }
      }

      const released: CentralizedProjectile[] = [];
      while (pendingShots.length > 0 && time >= nextShotTime) {
        released.push(spawn(pendingShots[0]!, env));
        pendingShots = pendingShots.slice(1);
        nextShotTime += STAGGER_SECONDS;
      }
      if (released.length > 0) ctx.addProjectiles(released);
    },
  };
};
