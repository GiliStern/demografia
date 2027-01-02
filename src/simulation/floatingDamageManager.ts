/**
 * Floating Damage Manager
 *
 * Fixed-size ring of damage numbers. Adding one when the ring is full reuses
 * the oldest slot, so a burst of hits never grows the set of numbers on screen.
 * FloatingDamageNumbers reads the slots imperatively each frame; nothing here
 * touches React or the stores.
 */

/** Most numbers shown at once; the oldest is dropped beyond this. */
export const MAX_FLOATING_DAMAGE_NUMBERS = 60;
export const FLOATING_DAMAGE_LIFETIME_SEC = 1;
/** World units per second the number rises. */
export const FLOATING_DAMAGE_FLOAT_SPEED = 1.5;
/** Fraction of the lifetime after which the number starts fading out. */
export const FLOATING_DAMAGE_FADE_START = 0.7;

export interface FloatingDamageSlot {
  active: boolean;
  /** Changes every time the slot is reused, so a renderer knows to rewrite its text. */
  serial: number;
  x: number;
  y: number;
  damage: number;
  /** Seconds, on the same clock as the `now` passed to the manager. */
  createdAt: number;
}

export interface FloatingDamageManager {
  add(x: number, y: number, damage: number, now?: number): void;
  /** Deactivates every slot whose lifetime has passed. */
  expire(now: number): void;
  /** Fixed-length slot array; index is stable, so it can back a DOM pool. */
  getSlots(): readonly FloatingDamageSlot[];
  getActiveCount(): number;
  clear(): void;
}

const nowSeconds = (): number => performance.now() / 1000;

/** Opacity for a number `elapsed` seconds old: solid, then a fade to 0 at the end of its life. */
export function getFloatingDamageOpacity(elapsed: number): number {
  const progress = elapsed / FLOATING_DAMAGE_LIFETIME_SEC;
  if (progress <= FLOATING_DAMAGE_FADE_START) return 1;
  if (progress >= 1) return 0;
  return 1 - (progress - FLOATING_DAMAGE_FADE_START) / (1 - FLOATING_DAMAGE_FADE_START);
}

export function createFloatingDamageManager(
  capacity = MAX_FLOATING_DAMAGE_NUMBERS,
): FloatingDamageManager {
  const slots: FloatingDamageSlot[] = Array.from({ length: capacity }, () => ({
    active: false,
    serial: 0,
    x: 0,
    y: 0,
    damage: 0,
    createdAt: 0,
  }));
  // Slots are written in order, so the next one to write is always the oldest.
  let nextIndex = 0;
  let nextSerial = 1;

  return {
    add(x, y, damage, now = nowSeconds()) {
      const slot = slots[nextIndex]!;
      slot.active = true;
      slot.serial = nextSerial++;
      slot.x = x;
      slot.y = y;
      slot.damage = damage;
      slot.createdAt = now;
      nextIndex = (nextIndex + 1) % capacity;
    },

    expire(now) {
      for (const slot of slots) {
        if (slot.active && now - slot.createdAt >= FLOATING_DAMAGE_LIFETIME_SEC) {
          slot.active = false;
        }
      }
    },

    getSlots() {
      return slots;
    },

    getActiveCount() {
      let count = 0;
      for (const slot of slots) {
        if (slot.active) count++;
      }
      return count;
    },

    clear() {
      for (const slot of slots) {
        slot.active = false;
      }
    },
  };
}

let globalManager: FloatingDamageManager | null = null;

export function getFloatingDamageManager(): FloatingDamageManager {
  return (globalManager ??= createFloatingDamageManager());
}

export function resetFloatingDamageManager(): void {
  if (globalManager) {
    globalManager.clear();
  }
}
