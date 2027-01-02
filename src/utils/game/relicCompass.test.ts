import { describe, expect, it } from "vitest";
import { readCompass } from "./relicCompass";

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
