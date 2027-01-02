import { describe, expect, it, vi } from "vitest";
import { getFreshUrl, isNewerBuild, reloadIfStale } from "./freshBuild";

const deps = (published: unknown, guard: string | null = null) => ({
  running: "build-1",
  fetchPublished: vi.fn(() => Promise.resolve(published)),
  getGuard: vi.fn(() => guard),
  setGuard: vi.fn(),
  reload: vi.fn(),
});

describe("fresh build check", () => {
  it("tells a different published build from the running one", () => {
    expect(isNewerBuild("a", "b")).toBe(true);
    expect(isNewerBuild("a", "a")).toBe(false);
    expect(isNewerBuild("a", undefined)).toBe(false);
    expect(isNewerBuild("a", "")).toBe(false);
  });

  it("puts the build id in the address, replacing an older one", () => {
    expect(getFreshUrl("https://x.io/demografia/", "b2")).toBe(
      "https://x.io/demografia/?v=b2",
    );
    expect(getFreshUrl("https://x.io/demografia/?v=b1", "b2")).toBe(
      "https://x.io/demografia/?v=b2",
    );
  });

  it("reloads once when a new build is out", async () => {
    const d = deps("build-2");
    expect(await reloadIfStale(d)).toBe(true);
    expect(d.setGuard).toHaveBeenCalledWith("build-2");
    expect(d.reload).toHaveBeenCalledWith("build-2");
  });

  it("stays put when the running build is the published one", async () => {
    const d = deps("build-1");
    expect(await reloadIfStale(d)).toBe(false);
    expect(d.reload).not.toHaveBeenCalled();
  });

  it("does not reload twice for the same build", async () => {
    const d = deps("build-2", "build-2");
    expect(await reloadIfStale(d)).toBe(false);
    expect(d.reload).not.toHaveBeenCalled();
  });

  it("keeps playing when the check cannot reach the server", async () => {
    const d = deps(null);
    d.fetchPublished.mockRejectedValue(new Error("offline"));
    expect(await reloadIfStale(d)).toBe(false);
    expect(d.reload).not.toHaveBeenCalled();
  });
});
