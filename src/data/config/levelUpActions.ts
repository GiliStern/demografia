/**
 * How many times per run each level-up action can be used before anything is
 * bought. As in Vampire Survivors there are none at first: they are bought in
 * the upgrades store.
 */
export const LEVEL_UP_ACTIONS = {
  rerolls: 0,
  skips: 0,
  banishes: 0,
} as const;

/** Coming back from death with a revival bought in the store. */
export const REVIVAL = {
  /** Share of the maximum health the player gets up with. */
  healthShare: 0.5,
  /** Seconds during which nothing hurts afterwards. */
  invulnerableSeconds: 3,
} as const;
