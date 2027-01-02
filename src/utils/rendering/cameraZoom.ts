import { VIEWPORT_CONFIG } from "@/data/config/viewportConfig";

interface CanvasSize {
  width: number;
  height: number;
}

/**
 * Camera zoom for a canvas size. Wide screens keep the full zoom; a narrow
 * one (a phone) zooms out so its short side still shows a playable stretch
 * of the world instead of a few oversized sprites.
 */
export function getCameraZoom(
  size: CanvasSize,
  config: {
    CAMERA_ZOOM: number;
    MIN_CAMERA_ZOOM: number;
    MIN_VISIBLE_UNITS: number;
  } = VIEWPORT_CONFIG,
): number {
  const shortSide = Math.min(size.width, size.height);
  if (!(shortSide > 0)) return config.CAMERA_ZOOM;
  const fitted = shortSide / config.MIN_VISIBLE_UNITS;
  return Math.min(
    config.CAMERA_ZOOM,
    Math.max(config.MIN_CAMERA_ZOOM, fitted),
  );
}
