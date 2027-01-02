import { useEffect, useRef } from "react";
import { styled } from "@linaria/react";

interface SpritePortraitProps {
  /** A sprite sheet; its first frame is shown. */
  src: string;
  /** Edge length of one frame of the sheet, in the sheet's own pixels. */
  frameSize: number;
  /** Edge length on screen, in px. */
  size?: number;
  /** Drawn as a black silhouette: not met yet. */
  locked?: boolean;
}

const Frame = styled.canvas`
  flex-shrink: 0;
  margin: var(--px);
  background: var(--c-inset);
  box-shadow: var(--frame-sunken);
  image-rendering: pixelated;

  &[data-locked="true"] {
    filter: brightness(0);
    opacity: 0.55;
  }
`;

/** Alpha above this counts as part of the figure. */
const SOLID_ALPHA = 24;

/** The box around the drawn pixels of the first frame of a sheet. */
const findFigure = (image: HTMLImageElement, frameSize: number) => {
  const edge = Math.min(frameSize, image.naturalWidth, image.naturalHeight);
  const scratch = document.createElement("canvas");
  scratch.width = edge;
  scratch.height = edge;
  const context = scratch.getContext("2d", { willReadFrequently: true });
  if (!context) return { x: 0, y: 0, width: edge, height: edge };
  context.drawImage(image, 0, 0, edge, edge, 0, 0, edge, edge);
  const { data } = context.getImageData(0, 0, edge, edge);
  let left = edge;
  let top = edge;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < edge; y++) {
    for (let x = 0; x < edge; x++) {
      if ((data[(y * edge + x) * 4 + 3] ?? 0) <= SOLID_ALPHA) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  if (right < left) return { x: 0, y: 0, width: edge, height: edge };
  return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
};

/**
 * A close-up of a sprite: the first frame of its sheet, cropped to the figure
 * itself so that it fills the portrait whatever empty room the frame has.
 */
export const SpritePortrait = ({
  src,
  frameSize,
  size = 96,
  locked = false,
}: SpritePortraitProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const image = new Image();
    let cancelled = false;
    image.onload = () => {
      const canvas = canvasRef.current;
      const context = canvas?.getContext("2d");
      if (cancelled || !canvas || !context) return;
      const figure = findFigure(image, frameSize);
      const room = canvas.width * 0.86;
      const scale = room / Math.max(figure.width, figure.height);
      const width = figure.width * scale;
      const height = figure.height * scale;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.imageSmoothingEnabled = false;
      context.drawImage(
        image,
        figure.x,
        figure.y,
        figure.width,
        figure.height,
        (canvas.width - width) / 2,
        (canvas.height - height) / 2,
        width,
        height,
      );
    };
    image.src = src;
    return () => {
      cancelled = true;
    };
  }, [src, frameSize]);

  return (
    <Frame
      ref={canvasRef}
      width={size * 2}
      height={size * 2}
      style={{ width: size, height: size }}
      data-locked={locked}
      aria-hidden
    />
  );
};
