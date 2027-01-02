import { describe, expect, it } from "vitest";
import { AnimationType } from "@/types";
import {
  getAimDirection,
  getAnimationState,
  stepPlayerPosition,
} from "./playerMovement";

describe("stepPlayerPosition", () => {
  it("moves at moveSpeed units per second", () => {
    expect(stepPlayerPosition({ x: 1, y: 2 }, { x: 1, y: 0 }, 5, 0.5)).toEqual({
      x: 3.5,
      y: 2,
    });
  });

  it("is not faster on a diagonal", () => {
    const next = stepPlayerPosition({ x: 0, y: 0 }, { x: 1, y: -1 }, 4, 1);
    expect(Math.hypot(next.x, next.y)).toBeCloseTo(4);
    expect(next.y).toBeLessThan(0);
  });

  it("scales a partial joystick push up to full speed", () => {
    const next = stepPlayerPosition({ x: 0, y: 0 }, { x: 0.2, y: 0 }, 4, 1);
    expect(next.x).toBeCloseTo(4);
  });

  it("stays put without input", () => {
    const position = { x: 3, y: 3 };
    expect(stepPlayerPosition(position, { x: 0, y: 0 }, 5, 1)).toBe(position);
  });
});

describe("getAimDirection", () => {
  it("keeps the side the player faces when only moving vertically", () => {
    expect(getAimDirection({ x: 0, y: 1 }, true)).toEqual({ x: -1, y: 1 });
    expect(getAimDirection({ x: 0, y: -1 }, false)).toEqual({ x: 1, y: -1 });
  });

  it("follows horizontal input", () => {
    expect(getAimDirection({ x: -0.4, y: 0 }, false)).toEqual({ x: -1, y: 0 });
  });
});

describe("getAnimationState", () => {
  it("picks the animation from movement and head direction", () => {
    expect(getAnimationState({ isMoving: false, isLookingUp: false })).toBe(
      AnimationType.Idle,
    );
    expect(getAnimationState({ isMoving: true, isLookingUp: true })).toBe(
      AnimationType.RunUp,
    );
  });
});
