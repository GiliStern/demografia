import { describe, expect, it } from "vitest";
import { hashCell, pickTileIndex, TEL_AVIV_GROUND } from "./groundTiles";

describe("ground tiles", () => {
  it("gives every cell a stable value in [0, 1)", () => {
    for (let x = -50; x <= 50; x += 7) {
      for (let y = -50; y <= 50; y += 7) {
        const h = hashCell(x, y);
        expect(h).toBeGreaterThanOrEqual(0);
        expect(h).toBeLessThan(1);
        expect(hashCell(x, y)).toBe(h);
      }
    }
  });

  it("shows the plain tile below the plain weight and decorated tiles above", () => {
    const set = { tileCount: 10, plainWeight: 0.6 };
    expect(pickTileIndex(0, set)).toBe(0);
    expect(pickTileIndex(0.59, set)).toBe(0);
    expect(pickTileIndex(0.6, set)).toBe(1);
    expect(pickTileIndex(0.999999, set)).toBe(9);
    expect(pickTileIndex(0.9, { tileCount: 1, plainWeight: 0.6 })).toBe(0);
  });

  it("uses every tile of the set and keeps the plain one most common", () => {
    const counts = new Array<number>(TEL_AVIV_GROUND.tileCount).fill(0);
    let total = 0;
    for (let x = -60; x < 60; x++) {
      for (let y = -60; y < 60; y++) {
        const i = pickTileIndex(hashCell(x, y), TEL_AVIV_GROUND);
        counts[i] = (counts[i] ?? 0) + 1;
        total++;
      }
    }
    expect(counts.every((c) => c > 0)).toBe(true);
    const plainShare = (counts[0] ?? 0) / total;
    expect(plainShare).toBeGreaterThan(TEL_AVIV_GROUND.plainWeight - 0.08);
    expect(plainShare).toBeLessThan(TEL_AVIV_GROUND.plainWeight + 0.08);
  });
});
