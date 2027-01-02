import { styled } from "@linaria/react";

interface SpriteFrameProps {
  /** An icon, or a sprite sheet: only its first frame is shown. */
  src?: string | undefined;
  /** Edge length in px. */
  size?: number;
  /** Drawn as a black silhouette: not found or not opened yet. */
  locked?: boolean;
}

const Frame = styled.div`
  position: relative;
  flex-shrink: 0;
  overflow: hidden;
  background: var(--c-inset);
  box-shadow: var(--frame-sunken);
  margin: var(--px);
  direction: ltr;

  img {
    position: absolute;
    top: 8%;
    left: 8%;
    height: 84%;
    width: auto;
    max-width: none;
  }

  &[data-locked="true"] img {
    filter: brightness(0);
    opacity: 0.55;
  }
`;

/**
 * A square portrait of an item, enemy or character. Sprite sheets lay their
 * frames out in one row, so cropping to a square shows the first frame.
 */
export const SpriteFrame = ({ src, size = 64, locked = false }: SpriteFrameProps) => (
  <Frame style={{ width: size, height: size }} data-locked={locked}>
    {src && <img src={src} alt="" aria-hidden />}
  </Frame>
);
