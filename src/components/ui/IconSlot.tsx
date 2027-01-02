import { styled } from "@linaria/react";

interface IconSlotProps {
  src?: string | undefined;
  alt?: string;
  /** Edge length in px. */
  size?: number;
  /** Small number in the corner, e.g. an item level. */
  badge?: number | string | undefined;
}

const Slot = styled.div`
  position: relative;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--c-inset);
  box-shadow: var(--frame-sunken);
  margin: var(--px);

  img {
    width: 80%;
    height: 80%;
    object-fit: contain;
  }
`;

const Badge = styled.span`
  position: absolute;
  bottom: calc(var(--px) * -1);
  left: calc(var(--px) * -1);
  min-width: 1.1em;
  padding: 0 2px;
  background: var(--c-ink);
  color: var(--c-gold);
  font-size: var(--fs-xs);
  font-weight: 700;
  line-height: 1;
  text-align: center;

  /* A small slot (the phone HUD) gets a badge to match. */
  &[data-small="true"] {
    font-size: 12px;
  }
`;

export const IconSlot = ({ src, alt = "", size = 56, badge }: IconSlotProps) => (
  <Slot style={{ width: size, height: size }}>
    {src && <img src={src} alt={alt} aria-hidden={alt === ""} />}
    {badge !== undefined && <Badge data-small={size < 36}>{badge}</Badge>}
  </Slot>
);
