import { useSettingsStore } from "@/store/settingsStore";

interface AudioHandle {
  id: string;
  audio: HTMLAudioElement;
}

const sfxCache = new Map<string, AudioHandle>();
/** When each sound effect last started, in ms; keyed by path. */
const sfxLastPlayedAt = new Map<string, number>();
let musicHandle: AudioHandle | null = null;
const DEFAULT_MUSIC_VOLUME = 0.1;
const DEFAULT_SFX_VOLUME = 0.1;
/** A sound effect asked for again within this window is dropped, not restarted. */
export const SFX_MIN_INTERVAL_MS = 50;

/** Applies mute state to currently playing music. Called by settings store. */
export function applyMusicMuted(muted: boolean): void {
  if (musicHandle) {
    musicHandle.audio.volume = muted ? 0 : DEFAULT_MUSIC_VOLUME;
  }
}

/** False outside a browser (tests, SSR), where there is nothing to play on. */
const canPlayAudio = (): boolean => typeof Audio !== "undefined";

export function playSfx(path: string, volume = DEFAULT_SFX_VOLUME) {
  if (!canPlayAudio()) return;
  if (useSettingsStore.getState().sfxMuted) return;
  const now = performance.now();
  const lastPlayedAt = sfxLastPlayedAt.get(path);
  if (lastPlayedAt !== undefined && now - lastPlayedAt < SFX_MIN_INTERVAL_MS) {
    return;
  }
  sfxLastPlayedAt.set(path, now);
  const cached = sfxCache.get(path);
  const audio = cached?.audio ?? new Audio(path);
  audio.volume = volume;
  audio.currentTime = 0;
  audio.play().catch(() => {
    // Ignore autoplay blocks in dev
    console.error(`Failed to play SFX: ${path}`);
  });
  if (!cached) {
    sfxCache.set(path, { id: path, audio });
  }
}

export function playMusic(path: string, loop = true, muted = false) {
  if (!canPlayAudio()) return;
  if (musicHandle?.id === path) return;
  stopMusic();
  const audio = new Audio(path);
  audio.loop = loop;
  audio.volume = muted ? 0 : DEFAULT_MUSIC_VOLUME;
  musicHandle = { id: path, audio };
  audio.play().catch(() => {
    // Browsers hold music back until the first tap or key press: start then.
    const retry = () => {
      window.removeEventListener("pointerdown", retry);
      window.removeEventListener("keydown", retry);
      if (musicHandle?.audio === audio) void audio.play().catch(() => undefined);
    };
    window.addEventListener("pointerdown", retry);
    window.addEventListener("keydown", retry);
  });
}

export function stopMusic() {
  if (musicHandle) {
    musicHandle.audio.pause();
    musicHandle = null;
  }
}
