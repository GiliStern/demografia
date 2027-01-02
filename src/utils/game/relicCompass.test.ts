import { describe, expect, it } from "vitest";
import { placeOnScreenEdge, readCompass } from "./relicCompass";

describe("relic compass", () => {
  it("points right at a target to the east", () => {
    const reading = readCompass({ x: 0, y: 0 }, { x: 20, y: 0 })!;
    expect(reading.x).toBeCloseTo(1);
    expect(reading.y).toBeCloseTo(0);
    expect(reading.angle).toBeCloseTo(0);
    expect(reading.distance).toBe(20);
  });

  it("points up the screen at a target to the north", () => {
    const reading = readCompass({ x: 5, y: 5 }, { x: 5, y: 35 })!;
    expect(reading.y).toBeCloseTo(-1);
    expect(reading.angle).toBeCloseTo(-90);
  });

  it("hides once the target is close enough to see", () => {
    expect(readCompass({ x: 0, y: 0 }, { x: 3, y: 4 })).toBeNull();
  });
});

describe("placing a compass marker", () => {
  const inset = { x: 50, top: 100, bottom: 80 };

  it("sits on the side edge for a target to the east", () => {
    expect(placeOnScreenEdge({ x: 1, y: 0 }, 1000, 600, inset)).toEqual({
      x: 450,
      y: 0,
    });
  });

  it("keeps clear of the HUD at the top", () => {
    const spot = placeOnScreenEdge({ x: 0, y: -1 }, 1000, 600, inset);
    expect(spot.y).toBe(-200);
  });

  it("stays inside the screen on a diagonal", () => {
    const spot = placeOnScreenEdge({ x: 0.6, y: 0.8 }, 400, 800, inset);
    expect(Math.abs(spot.x)).toBeLessThanOrEqual(150);
    expect(spot.y).toBeLessThanOrEqual(320);
  });
});
