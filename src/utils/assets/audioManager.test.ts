import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

class FakeAudio {
  static instances: FakeAudio[] = [];
  volume = 1;
  currentTime = 0;
  loop = false;
  play = vi.fn(() => Promise.resolve());
  pause = vi.fn();
  constructor(public src: string) {
    FakeAudio.instances.push(this);
  }
}

const totalPlays = () =>
  FakeAudio.instances.reduce((sum, audio) => sum + audio.play.mock.calls.length, 0);

describe("audioManager", () => {
  let now = 1000;
  let audioManager: typeof import("./audioManager");
  // Loaded alongside audioManager so both share one module instance.
  let useSettingsStore: typeof import("@/store/settingsStore").useSettingsStore;

  beforeEach(async () => {
    now = 1000;
    FakeAudio.instances = [];
    vi.resetModules();
    vi.spyOn(performance, "now").mockImplementation(() => now);
    audioManager = await import("./audioManager");
    ({ useSettingsStore } = await import("@/store/settingsStore"));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("does nothing where there is no Audio (node, SSR)", () => {
    expect(typeof Audio).toBe("undefined");
    expect(() => audioManager.playSfx("hit.mp3")).not.toThrow();
    expect(() => audioManager.playMusic("music.mp3")).not.toThrow();
  });

  it("drops a repeat of the same sound inside the minimum interval", () => {
    vi.stubGlobal("Audio", FakeAudio);

    audioManager.playSfx("hit.mp3");
    audioManager.playSfx("hit.mp3");
    now += audioManager.SFX_MIN_INTERVAL_MS - 1;
    audioManager.playSfx("hit.mp3");

    expect(totalPlays()).toBe(1);
  });

  it("plays the sound again once the interval has passed, reusing the element", () => {
    vi.stubGlobal("Audio", FakeAudio);

    audioManager.playSfx("hit.mp3");
    now += audioManager.SFX_MIN_INTERVAL_MS;
    audioManager.playSfx("hit.mp3");

    expect(FakeAudio.instances).toHaveLength(1);
    expect(totalPlays()).toBe(2);
  });

  it("limits each sound separately", () => {
    vi.stubGlobal("Audio", FakeAudio);

    audioManager.playSfx("hit.mp3");
    audioManager.playSfx("click.mp3");

    expect(FakeAudio.instances.map((audio) => audio.src)).toEqual([
      "hit.mp3",
      "click.mp3",
    ]);
    expect(totalPlays()).toBe(2);
  });

  it("a muted request does not start the interval", () => {
    vi.stubGlobal("Audio", FakeAudio);

    useSettingsStore.setState({ sfxMuted: true });
    audioManager.playSfx("hit.mp3");
    expect(totalPlays()).toBe(0);

    useSettingsStore.setState({ sfxMuted: false });
    audioManager.playSfx("hit.mp3");
    expect(totalPlays()).toBe(1);
  });
});
