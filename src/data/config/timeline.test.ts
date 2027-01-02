import { describe, expect, it } from "vitest";
import { BOSSES } from "./bosses";
import { MINIBOSSES } from "./minibosses";
import { SWARMS } from "./swarms";
import { WaveId, WAVES } from "./waves";

const stage = WaveId.TelAviv;
const waves = WAVES[stage] ?? [];

/** The shape taken from Mad Forest, so that tuning does not quietly lose it. */
describe("the Tel Aviv timeline", () => {
  it("has no gaps and no overlaps between waves", () => {
    expect(waves.length).toBeGreaterThan(0);
    waves.slice(1).forEach((wave, index) => {
      expect(wave.time_start).toBe(waves[index]!.time_end);
    });
  });

  it("never mixes more than two kinds of enemies in a wave", () => {
    for (const wave of waves) expect(wave.enemies.length).toBeLessThanOrEqual(2);
  });

  it("brings in at most one new kind at a time, at least a minute apart", () => {
    const seen = new Set<string>();
    let lastArrival = -Infinity;
    for (const wave of waves) {
      const fresh = wave.enemies.filter((enemy) => !seen.has(enemy.id));
      if (fresh.length === 0) continue;
      expect(fresh).toHaveLength(1);
      expect(wave.time_start - lastArrival).toBeGreaterThanOrEqual(60);
      lastArrival = wave.time_start;
      seen.add(fresh[0]!.id);
    }
  });

  it("leaves the first two minutes free of events", () => {
    for (const event of [...SWARMS[stage], ...MINIBOSSES[stage]]) {
      expect(event.time).toBeGreaterThanOrEqual(120);
    }
  });

  it("keeps minibosses apart from bosses", () => {
    for (const miniboss of MINIBOSSES[stage]) {
      for (const boss of BOSSES[stage]) {
        expect(Math.abs(miniboss.time - boss.time)).toBeGreaterThanOrEqual(60);
      }
    }
  });
});
