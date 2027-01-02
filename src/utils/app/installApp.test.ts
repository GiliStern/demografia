import { describe, expect, it } from "vitest";
import { getInstallMode, isIosDevice } from "./installApp";

describe("install button", () => {
  it("offers the browser prompt when the browser gave one", () => {
    expect(
      getInstallMode({ hasPrompt: true, isStandalone: false, isIos: false }),
    ).toBe("prompt");
  });

  it("explains the share menu on iOS, which has no prompt", () => {
    expect(
      getInstallMode({ hasPrompt: false, isStandalone: false, isIos: true }),
    ).toBe("ios");
  });

  it("is hidden when already installed or when nothing can be done", () => {
    expect(
      getInstallMode({ hasPrompt: true, isStandalone: true, isIos: true }),
    ).toBe("none");
    expect(
      getInstallMode({ hasPrompt: false, isStandalone: false, isIos: false }),
    ).toBe("none");
  });

  it("recognises iPhones and iPads, also an iPad that says it is a Mac", () => {
    expect(isIosDevice("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)", 5)).toBe(true);
    expect(isIosDevice("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)", 5)).toBe(
      true,
    );
    expect(isIosDevice("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)", 0)).toBe(
      false,
    );
    expect(isIosDevice("Mozilla/5.0 (Linux; Android 14)", 5)).toBe(false);
  });
});
