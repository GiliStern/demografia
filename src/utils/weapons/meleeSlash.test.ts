import { describe, it, expect } from "vitest";
import {
  SLASH_BASE_HEIGHT,
  SLASH_BASE_LENGTH,
  SLASH_STAGGER,
  buildSlashSchedule,
  getSlashPose,
  getSlashRect,
  isInSlash,
  takeDueSlashes,
} from "./meleeSlash";
import { resolveWeaponStats } from "./weaponUtils";
import { buildWeaponRuntime } from "./weaponLifecycle";
import { WEAPONS } from "@/data/config/weaponsConfig";
import { CHARACTERS, INITIAL_PLAYER_STATS } from "@/data/config/characters";
import { CharacterId, WeaponId } from "@/types";

describe("buildSlashSchedule", () => {
  it("makes a single slash in the facing direction", () => {
    expect(buildSlashSchedule(1, 5, -1)).toEqual([
      { startTime: 5, side: -1, row: 0 },
    ]);
  });

  it("alternates sides, delays each slash and raises every extra pair", () => {
    const slashes = buildSlashSchedule(4, 2, 1);
    expect(slashes.map((s) => s.side)).toEqual([1, -1, 1, -1]);
    expect(slashes.map((s) => s.row)).toEqual([0, 0, 1, 1]);
    slashes.forEach((s, i) =>
      expect(s.startTime).toBeCloseTo(2 + i * SLASH_STAGGER),
    );
  });

  it("always swings at least once", () => {
    expect(buildSlashSchedule(0, 0, 1)).toHaveLength(1);
  });
});

describe("takeDueSlashes", () => {
  it("releases only slashes whose time has come", () => {
    const pending = buildSlashSchedule(3, 1, 1);
    const { due, remaining } = takeDueSlashes(pending, 1 + SLASH_STAGGER);
    expect(due).toHaveLength(2);
    expect(remaining).toHaveLength(1);
    expect(takeDueSlashes(remaining, 1).due).toHaveLength(0);
  });
});

describe("getSlashRect", () => {
  it("extends from the player to the chosen side", () => {
    const right = getSlashRect({ x: 10, y: 4 }, 1, 0, 1);
    expect(right.centerX - right.halfWidth).toBeCloseTo(10);
    expect(right.centerX + right.halfWidth).toBeCloseTo(10 + SLASH_BASE_LENGTH);
    expect(right.centerY).toBeCloseTo(4);
    expect(right.halfHeight).toBeCloseTo(SLASH_BASE_HEIGHT / 2);

    const left = getSlashRect({ x: 10, y: 4 }, -1, 0, 1);
    expect(left.centerX + left.halfWidth).toBeCloseTo(10);
    expect(left.centerX - left.halfWidth).toBeCloseTo(10 - SLASH_BASE_LENGTH);
  });

  it("scales with area and lifts higher rows", () => {
    const big = getSlashRect({ x: 0, y: 0 }, 1, 1, 2);
    expect(big.halfWidth).toBeCloseTo(SLASH_BASE_LENGTH);
    expect(big.halfHeight).toBeCloseTo(SLASH_BASE_HEIGHT);
    expect(big.centerY).toBeGreaterThan(0);
  });
});

describe("isInSlash", () => {
  const rect = getSlashRect({ x: 0, y: 0 }, 1, 0, 1);

  it("hits targets inside the slash and misses the ones behind the player", () => {
    expect(isInSlash(rect, { x: 1.5, y: 0 })).toBe(true);
    expect(isInSlash(rect, { x: -1.5, y: 0 })).toBe(false);
    expect(isInSlash(rect, { x: SLASH_BASE_LENGTH + 1, y: 0 })).toBe(false);
    expect(isInSlash(rect, { x: 1.5, y: 2 })).toBe(false);
  });

  it("counts the target radius", () => {
    const justOutside = { x: SLASH_BASE_LENGTH + 0.4, y: 0 };
    expect(isInSlash(rect, justOutside)).toBe(false);
    expect(isInSlash(rect, justOutside, 0.5)).toBe(true);
    // Diagonal from the corner: farther than the radius even though dx, dy < r.
    const corner = {
      x: SLASH_BASE_LENGTH + 0.4,
      y: SLASH_BASE_HEIGHT / 2 + 0.4,
    };
    expect(isInSlash(rect, corner, 0.5)).toBe(false);
  });
});

describe("getSlashPose", () => {
  it("swings downward, grows and fades out", () => {
    const start = getSlashPose(0);
    const end = getSlashPose(1);
    expect(start.rotation).toBeGreaterThan(end.rotation);
    expect(start.scale).toBeLessThan(end.scale);
    expect(start.opacity).toBe(1);
    expect(end.opacity).toBeCloseTo(0);
    expect(getSlashPose(5)).toEqual(end);
  });
});

describe("Crowbar config", () => {
  const crowbar = WEAPONS[WeaponId.Crowbar];

  it("is Nahorai's starting weapon", () => {
    expect(CHARACTERS[CharacterId.Nahorai].starting_weapon_id).toBe(
      WeaponId.Crowbar,
    );
    expect(crowbar.type).toBe("melee_slash");
    expect(crowbar.sprite_config.iconUrl).toBeTruthy();
  });

  it("describes every level up to max", () => {
    expect(crowbar.levels?.map((l) => l.level)).toEqual([2, 3, 4, 5, 6, 7, 8]);
  });

  it("scales damage, area and amount with level", () => {
    const lvl1 = resolveWeaponStats(crowbar, 1);
    const lvl8 = resolveWeaponStats(crowbar, 8);
    expect(lvl1).toMatchObject({ damage: 10, amount: 1, area: 1 });
    expect(lvl8.damage).toBe(40);
    expect(lvl8.amount).toBe(2);
    expect(lvl8.area).toBeCloseTo(1.2);
  });

  it("applies player might, area and cooldown", () => {
    const runtime = buildWeaponRuntime(resolveWeaponStats(crowbar, 1), {
      ...INITIAL_PLAYER_STATS,
      might: 1.5,
      area: 1.2,
      cooldown: 0.8,
    });
    expect(runtime.damage).toBeCloseTo(15);
    expect(runtime.area).toBeCloseTo(1.2);
    expect(runtime.cooldown).toBeCloseTo(1.35 * 0.8);
  });
});
