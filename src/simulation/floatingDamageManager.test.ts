import { describe, expect, it } from "vitest";
import {
  createFloatingDamageManager,
  getFloatingDamageOpacity,
  FLOATING_DAMAGE_LIFETIME_SEC,
  MAX_FLOATING_DAMAGE_NUMBERS,
} from "./floatingDamageManager";

const activeDamages = (manager: ReturnType<typeof createFloatingDamageManager>) =>
  manager
    .getSlots()
    .filter((slot) => slot.active)
    .map((slot) => slot.damage)
    .sort((a, b) => a - b);

describe("floatingDamageManager", () => {
  it("stores a number with its position, damage and creation time", () => {
    const manager = createFloatingDamageManager();
    manager.add(3, 4, 12, 100);

    expect(manager.getActiveCount()).toBe(1);
    expect(manager.getSlots()[0]).toMatchObject({
      active: true,
      x: 3,
      y: 4,
      damage: 12,
      createdAt: 100,
    });
  });

  it("holds 60 numbers by default", () => {
    expect(createFloatingDamageManager().getSlots()).toHaveLength(
      MAX_FLOATING_DAMAGE_NUMBERS,
    );
    expect(MAX_FLOATING_DAMAGE_NUMBERS).toBe(60);
  });

  it("drops the oldest number once the cap is reached", () => {
    const manager = createFloatingDamageManager(3);
    manager.add(0, 0, 1, 10);
    manager.add(0, 0, 2, 10.1);
    manager.add(0, 0, 3, 10.2);
    manager.add(0, 0, 4, 10.3);

    expect(manager.getActiveCount()).toBe(3);
    expect(activeDamages(manager)).toEqual([2, 3, 4]);
  });

  it("gives a reused slot a new serial", () => {
    const manager = createFloatingDamageManager(1);
    manager.add(0, 0, 1, 10);
    const firstSerial = manager.getSlots()[0]!.serial;
    manager.add(0, 0, 1, 10.1);

    expect(manager.getSlots()[0]!.serial).not.toBe(firstSerial);
  });

  it("expires numbers once their lifetime has passed", () => {
    const manager = createFloatingDamageManager();
    manager.add(0, 0, 1, 10);
    manager.add(0, 0, 2, 10.5);

    manager.expire(10 + FLOATING_DAMAGE_LIFETIME_SEC - 0.01);
    expect(activeDamages(manager)).toEqual([1, 2]);

    manager.expire(10 + FLOATING_DAMAGE_LIFETIME_SEC);
    expect(activeDamages(manager)).toEqual([2]);

    manager.expire(20);
    expect(manager.getActiveCount()).toBe(0);
  });

  it("clear removes every number", () => {
    const manager = createFloatingDamageManager();
    manager.add(0, 0, 1, 10);
    manager.add(0, 0, 2, 10);

    manager.clear();
    expect(manager.getActiveCount()).toBe(0);
  });
});

describe("getFloatingDamageOpacity", () => {
  it("stays solid for the first 70% of the lifetime, then fades to nothing", () => {
    expect(getFloatingDamageOpacity(0)).toBe(1);
    expect(getFloatingDamageOpacity(0.7)).toBe(1);
    expect(getFloatingDamageOpacity(0.85)).toBeCloseTo(0.5);
    expect(getFloatingDamageOpacity(1)).toBe(0);
    expect(getFloatingDamageOpacity(1.4)).toBe(0);
  });
});
