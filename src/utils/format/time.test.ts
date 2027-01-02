import { describe, expect, it } from "vitest";
import { formatTime } from "./time";

describe("formatTime", () => {
  it("pads minutes and seconds", () => {
    expect(formatTime(0)).toBe("00:00");
    expect(formatTime(65.9)).toBe("01:05");
    expect(formatTime(600)).toBe("10:00");
  });

  it("never goes negative", () => {
    expect(formatTime(-3)).toBe("00:00");
  });
});
