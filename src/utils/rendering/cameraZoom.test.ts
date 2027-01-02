import { describe, expect, it } from "vitest";
import { getCameraZoom } from "./cameraZoom";

const config = { CAMERA_ZOOM: 40, MIN_CAMERA_ZOOM: 22, MIN_VISIBLE_UNITS: 17 };

describe("getCameraZoom", () => {
  it("keeps the full zoom on a desktop window", () => {
    expect(getCameraZoom({ width: 1280, height: 720 }, config)).toBe(40);
    expect(getCameraZoom({ width: 1920, height: 1080 }, config)).toBe(40);
  });

  it("zooms out on a phone in portrait", () => {
    const zoom = getCameraZoom({ width: 390, height: 844 }, config);
    expect(zoom).toBeCloseTo(390 / 17);
    expect(390 / zoom).toBeCloseTo(17);
  });

  it("gives the same zoom in landscape", () => {
    expect(getCameraZoom({ width: 844, height: 390 }, config)).toBe(
      getCameraZoom({ width: 390, height: 844 }, config),
    );
  });

  it("never zooms out past the minimum", () => {
    expect(getCameraZoom({ width: 240, height: 400 }, config)).toBe(22);
  });

  it("falls back to the full zoom before the canvas has a size", () => {
    expect(getCameraZoom({ width: 0, height: 0 }, config)).toBe(40);
  });
});
