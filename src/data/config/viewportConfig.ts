/**
 * Viewport and camera configuration for Vampire Survivors-style gameplay
 */
export const VIEWPORT_CONFIG = {
  /** Orthographic camera zoom level - higher = more zoomed in */
  CAMERA_ZOOM: 40,

  /**
   * World units the short side of the screen must show. A phone is too narrow
   * for that at the full zoom, so the camera zooms out until it fits.
   */
  MIN_VISIBLE_UNITS: 17,

  /** The camera never zooms out further than this, however small the screen */
  MIN_CAMERA_ZOOM: 22,

  /** Distance in world units outside viewport where enemies spawn */
  ENEMY_SPAWN_MARGIN: 2,

  /** Multiplier of viewport diagonal for the culling distance of meters */
  ENEMY_CULL_MULTIPLIER: 2,

  /** World units past the screen edge at which a regular enemy is dropped */
  ENEMY_CULL_MARGIN: 6,

  /** Optional margin for bounce weapon reflection boundaries */
  BOUNCE_MARGIN: 0.5,
} as const;

