import { describe, expect, it, vi } from "vitest";
import {
  createXpOrbManager,
  resolveXpOrbAttractionRange,
  XP_ORB_ATTRACTION_SPEED,
  XP_ORB_COLLECT_HALF_EXTENT,
  XP_ORB_FLOAT_AMPLITUDE,
  XP_ORB_FLOAT_FREQUENCY,
  XP_ORB_MAGNET_PULSE_RANGE,
  XP_ORB_PICKUP_RANGE,
  type XpOrbTickContext,
} from "./xpOrbManager";

const DELTA = 0.016;

function makeContext(overrides: Partial<XpOrbTickContext> = {}) {
  const collectXp = vi.fn();
  const ctx: XpOrbTickContext = {
    getPlayerPosition: () => ({ x: 0, y: 0 }),
    getAttractionRange: () => XP_ORB_PICKUP_RANGE,
    collectXp,
    ...overrides,
  };
  return { ctx, collectXp };
}

describe("resolveXpOrbAttractionRange", () => {
  it("scales the base pickup range by the magnet stat", () => {
    expect(
      resolveXpOrbAttractionRange({ runTimer: 10, magnetPulseEndTime: 0, magnet: 1 }),
    ).toBe(2.5);
    expect(
      resolveXpOrbAttractionRange({ runTimer: 10, magnetPulseEndTime: 0, magnet: 1.5 }),
    ).toBe(3.75);
  });

  it("covers the whole map while a magnet pulse is active, and not after", () => {
    expect(
      resolveXpOrbAttractionRange({ runTimer: 10, magnetPulseEndTime: 13, magnet: 1 }),
    ).toBe(XP_ORB_MAGNET_PULSE_RANGE);
    expect(
      resolveXpOrbAttractionRange({ runTimer: 13, magnetPulseEndTime: 13, magnet: 1 }),
    ).toBe(2.5);
  });
});

describe("xpOrbManager", () => {
  it("adds, counts and clears orbs", () => {
    const manager = createXpOrbManager();
    manager.addOrb({ id: "a", position: { x: 5, y: 5 }, xpValue: 1 });
    manager.addOrb({ id: "b", position: { x: 6, y: 6 }, xpValue: 2 });
    expect(manager.getCount()).toBe(2);
    expect(manager.getOrb("b")?.xpValue).toBe(2);

    manager.clearOrbs();
    expect(manager.getCount()).toBe(0);
  });

  it("copies the drop position instead of keeping the caller's object", () => {
    const manager = createXpOrbManager();
    const position = { x: 5, y: 5 };
    manager.addOrb({ id: "a", position, xpValue: 1 });
    position.x = 99;
    expect(manager.getOrb("a")?.position.x).toBe(5);
  });

  it("collects an orb that overlaps the player, awarding its XP once", () => {
    const manager = createXpOrbManager();
    const { ctx, collectXp } = makeContext();
    manager.addOrb({ id: "a", position: { x: 0.5, y: -0.5 }, xpValue: 7 });

    manager.tick(DELTA, ctx);

    expect(collectXp).toHaveBeenCalledTimes(1);
    expect(collectXp).toHaveBeenCalledWith(7);
    expect(manager.getCount()).toBe(0);

    manager.tick(DELTA, ctx);
    expect(collectXp).toHaveBeenCalledTimes(1);
  });

  it("does not collect an orb just outside the overlap on either axis", () => {
    const manager = createXpOrbManager();
    // Range 0 so the orbs stay put instead of flying in.
    const { ctx, collectXp } = makeContext({ getAttractionRange: () => 0 });
    const justOutside = XP_ORB_COLLECT_HALF_EXTENT + 0.01;
    manager.addOrb({ id: "x", position: { x: justOutside, y: 0 }, xpValue: 1 });
    manager.addOrb({ id: "y", position: { x: 0, y: -justOutside - XP_ORB_FLOAT_AMPLITUDE }, xpValue: 1 });

    manager.tick(DELTA, ctx);

    expect(collectXp).not.toHaveBeenCalled();
    expect(manager.getCount()).toBe(2);
  });

  it("collects every overlapping orb in the same tick, in drop order", () => {
    const manager = createXpOrbManager();
    const { ctx, collectXp } = makeContext();
    manager.addOrb({ id: "a", position: { x: 0.1, y: 0 }, xpValue: 1 });
    manager.addOrb({ id: "far", position: { x: 50, y: 0 }, xpValue: 100 });
    manager.addOrb({ id: "b", position: { x: 0, y: 0.1 }, xpValue: 2 });

    manager.tick(DELTA, ctx);

    expect(collectXp.mock.calls).toEqual([[1], [2]]);
    expect(manager.getCount()).toBe(1);
    expect(manager.getOrb("far")).toBeDefined();
  });

  it("moves an orb inside the attraction range straight toward the player", () => {
    const manager = createXpOrbManager();
    const { ctx } = makeContext();
    manager.addOrb({ id: "a", position: { x: 2, y: 0 }, xpValue: 1 });

    manager.tick(0.1, ctx);

    const orb = manager.getOrb("a")!;
    expect(orb.isAttracted).toBe(true);
    expect(orb.position.x).toBeCloseTo(2 - XP_ORB_ATTRACTION_SPEED * 0.1);
    expect(orb.position.y).toBeCloseTo(0);
  });

  it("moves at the same speed along a diagonal", () => {
    const manager = createXpOrbManager();
    const { ctx } = makeContext({ getPlayerPosition: () => ({ x: 3, y: 4 }) });
    manager.addOrb({ id: "a", position: { x: 4.2, y: 5.6 }, xpValue: 1 }); // distance 2

    manager.tick(0.05, ctx);

    const orb = manager.getOrb("a")!;
    const remaining = Math.hypot(3 - orb.position.x, 4 - orb.position.y);
    expect(remaining).toBeCloseTo(2 - XP_ORB_ATTRACTION_SPEED * 0.05);
  });

  it("leaves an orb at the edge of the range or beyond unattracted", () => {
    const manager = createXpOrbManager();
    const { ctx } = makeContext();
    manager.addOrb({ id: "edge", position: { x: XP_ORB_PICKUP_RANGE, y: 0 }, xpValue: 1 });
    manager.addOrb({ id: "far", position: { x: 10, y: 0 }, xpValue: 1 });

    manager.tick(DELTA, ctx);

    expect(manager.getOrb("edge")?.isAttracted).toBe(false);
    expect(manager.getOrb("far")?.isAttracted).toBe(false);
    expect(manager.getOrb("far")?.position.x).toBe(10);
  });

  it("a larger attraction range (magnet stat or pulse) pulls in farther orbs", () => {
    const manager = createXpOrbManager();
    manager.addOrb({ id: "a", position: { x: 3, y: 0 }, xpValue: 1 });
    manager.addOrb({ id: "b", position: { x: 500, y: 0 }, xpValue: 1 });

    manager.tick(DELTA, makeContext().ctx);
    expect(manager.getOrb("a")?.isAttracted).toBe(false);

    manager.tick(DELTA, makeContext({ getAttractionRange: () => XP_ORB_PICKUP_RANGE * 1.5 }).ctx);
    expect(manager.getOrb("a")?.isAttracted).toBe(true);
    expect(manager.getOrb("b")?.isAttracted).toBe(false);

    manager.tick(DELTA, makeContext({ getAttractionRange: () => XP_ORB_MAGNET_PULSE_RANGE }).ctx);
    expect(manager.getOrb("b")?.isAttracted).toBe(true);
    expect(manager.getOrb("b")!.position.x).toBeLessThan(500);
  });

  it("bobs around the drop position while idle", () => {
    const manager = createXpOrbManager();
    const { ctx } = makeContext();
    manager.addOrb({ id: "a", position: { x: 10, y: 3 }, xpValue: 1 });

    manager.tick(0.2, ctx);
    manager.tick(0.2, ctx);

    const orb = manager.getOrb("a")!;
    expect(orb.position.x).toBe(10);
    expect(orb.position.y).toBeCloseTo(
      3 + Math.sin(0.4 * XP_ORB_FLOAT_FREQUENCY) * XP_ORB_FLOAT_AMPLITUDE,
    );
  });

  it("returns to the drop position when it falls out of range mid-flight", () => {
    const manager = createXpOrbManager();
    manager.addOrb({ id: "a", position: { x: 2, y: 0 }, xpValue: 1 });

    manager.tick(0.05, makeContext().ctx);
    expect(manager.getOrb("a")!.position.x).toBeCloseTo(1.5);

    // The player walks away: the orb is out of range again.
    manager.tick(0.05, makeContext({ getPlayerPosition: () => ({ x: -20, y: 0 }) }).ctx);

    const orb = manager.getOrb("a")!;
    expect(orb.isAttracted).toBe(false);
    expect(orb.position.x).toBe(2);
  });

  it("an attracted orb reaches the player and is collected", () => {
    const manager = createXpOrbManager();
    const { ctx, collectXp } = makeContext();
    manager.addOrb({ id: "a", position: { x: 2, y: 1 }, xpValue: 4 });

    for (let i = 0; i < 60 && manager.getCount() > 0; i++) {
      manager.tick(DELTA, ctx);
    }

    expect(collectXp).toHaveBeenCalledWith(4);
    expect(manager.getCount()).toBe(0);
  });
});
