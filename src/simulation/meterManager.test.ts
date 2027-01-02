import { describe, expect, it } from "vitest";
import { createMeterManager, MAX_METERS } from "./meterManager";

describe("meterManager", () => {
  it("replaces the oldest meter when the map is full", () => {
    const manager = createMeterManager();
    for (let x = 0; x <= MAX_METERS; x++) manager.spawnMeter({ x, y: 0 });
    const places = manager.getSnapshot().map((meter) => meter.position.x);
    expect(places).toHaveLength(MAX_METERS);
    expect(places).not.toContain(0);
    expect(places).toContain(MAX_METERS);
  });
});
