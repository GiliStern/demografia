/**
 * How much XP each level costs. The numbers follow Vampire Survivors: the
 * first level is almost free and every level after it costs a fixed amount
 * more, so early levels come slowly but the curve never runs away the way a
 * percentage curve does. A common enemy is worth 1 to 3 XP.
 */
export const XP_CURVE = {
  /** XP needed to go from level 1 to level 2 */
  firstLevelXp: 5,
  /**
   * How much more each level costs than the one before it. A step applies
   * from its level on, until the next step takes over.
   */
  steps: [
    { fromLevel: 1, increase: 10 },
    { fromLevel: 20, increase: 13 },
    { fromLevel: 40, increase: 16 },
  ],
} as const;
