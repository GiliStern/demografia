import { beforeEach, describe, expect, it } from "vitest";
import {
  addShake,
  getTrauma,
  resetShake,
  setShakeEnabled,
  SHAKE,
  tickShake,
} from "./screenShake";
import { createParticleManager, PARTICLES } from "./particleManager";
import { getEventWarning } from "@/utils/game/eventWarning";
import { WaveId } from "@/data/config/waves";
import { BOSSES } from "@/data/config/bosses";
import { SWARMS } from "@/data/config/swarms";
import { UI_STRINGS } from "@/data/config/ui";

describe("screen shake", () => {
  beforeEach(() => {
    setShakeEnabled(true);
    resetShake();
  });

  it("is still when nothing happened", () => {
    expect(tickShake(0.016)).toEqual({ x: 0, y: 0 });
  });

  it("stays inside the maximum offset and dies away", () => {
    addShake(5);
    expect(getTrauma()).toBe(1);
    const first = tickShake(0.016, () => 1);
    expect(first.x).toBeCloseTo(SHAKE.maxOffset);
    expect(first.y).toBeCloseTo(SHAKE.maxOffset);

    for (let frame = 0; frame < 120; frame++) tickShake(0.016);
    expect(getTrauma()).toBe(0);
    expect(tickShake(0.016)).toEqual({ x: 0, y: 0 });
  });

  it("a small hit moves the camera far less than a big one", () => {
    addShake(0.3);
    const small = tickShake(0.016, () => 1).x;
    resetShake();
    addShake(0.9);
    const big = tickShake(0.016, () => 1).x;
    expect(small).toBeLessThan(big / 5);
  });

  it("does nothing when switched off", () => {
    setShakeEnabled(false);
    addShake(1);
    expect(getTrauma()).toBe(0);
  });
});

describe("death particles", () => {
  it("throws specks out from the spot and removes them when they age out", () => {
    const manager = createParticleManager();
    manager.burst({ x: 3, y: 4 }, PARTICLES.death);
    expect(manager.getParticles()).toHaveLength(PARTICLES.death.count);

    manager.tick(0.1);
    for (const particle of manager.getParticles()) {
      expect(Math.hypot(particle.x - 3, particle.y - 4)).toBeGreaterThan(0);
    }

    manager.tick(PARTICLES.death.life);
    expect(manager.getParticles()).toHaveLength(0);
  });

  it("never holds more than its cap", () => {
    const manager = createParticleManager(50);
    for (let i = 0; i < 20; i++) manager.burst({ x: 0, y: 0 }, PARTICLES.death);
    expect(manager.getParticles()).toHaveLength(50);
  });
});

describe("event warnings", () => {
  const stage = WaveId.TelAviv;
  const firstSwarm = SWARMS[stage][0]!;
  const firstBoss = BOSSES[stage][0]!;

  it("is silent when nothing is about to happen", () => {
    expect(getEventWarning(stage, 5)).toBeNull();
  });

  it("warns in the seconds before a swarm, and stops when it arrives", () => {
    expect(getEventWarning(stage, firstSwarm.time - 4)).toBeNull();
    expect(getEventWarning(stage, firstSwarm.time - 2)).toContain(
      UI_STRINGS.warnings.swarm,
    );
    expect(getEventWarning(stage, firstSwarm.time)).toBeNull();
  });

  it("calls a flyby a flock", () => {
    const flyby = SWARMS[stage].find((swarm) => swarm.kind === "flyby")!;
    expect(getEventWarning(stage, flyby.time - 1)).toContain(
      UI_STRINGS.warnings.flock,
    );
  });

  it("names the boss, and a boss outranks a swarm", () => {
    expect(getEventWarning(stage, firstBoss.time - 1)).toBe(
      `${UI_STRINGS.warnings.boss}: ${firstBoss.nameHe}`,
    );
  });

  it("names a one-off event by its own name", () => {
    const protest = SWARMS[stage].find((swarm) => swarm.nameHe)!;
    expect(getEventWarning(stage, protest.time - 1)).toContain(protest.nameHe);
  });
});
