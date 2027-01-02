import { describe, expect, it } from "vitest";
import { capClockDelta, capFrameDelta } from "./frameTime";

describe("frame time", () => {
  it("leaves a normal frame alone", () => {
    expect(capFrameDelta(1 / 60)).toBeCloseTo(1 / 60);
  });

  it("caps a frame that spans time spent in the background", () => {
    expect(capFrameDelta(85)).toBe(0.1);
  });

  it("never goes negative", () => {
    expect(capFrameDelta(-1)).toBe(0);
  });

  it("caps the deltas a clock hands out", () => {
    const deltas = [0.016, 42, 0.02];
    const clock = { getDelta: () => deltas.shift() ?? 0 };
    capClockDelta(clock);
    expect(clock.getDelta()).toBeCloseTo(0.016);
    expect(clock.getDelta()).toBe(0.1);
    expect(clock.getDelta()).toBeCloseTo(0.02);
  });
});
