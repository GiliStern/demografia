import { styled } from "@linaria/react";

const Row = styled.div`
  display: flex;
  gap: var(--px);
`;

const Pip = styled.span`
  width: calc(var(--px) * 3);
  height: calc(var(--px) * 3);
  background: var(--c-inset);
  box-shadow: 0 0 0 2px var(--c-panel-hi);

  &[data-filled="true"] {
    background: var(--c-gold);
    box-shadow: 0 0 0 2px var(--c-gold-lo);
  }
`;

interface PipsProps {
  filled: number;
  total: number;
  label: string;
}

/** Rank indicator: one square per rank, filled up to the current one. */
export const Pips = ({ filled, total, label }: PipsProps) => (
  <Row role="img" aria-label={label}>
    {Array.from({ length: total }, (_, index) => (
      <Pip key={index} data-filled={index < filled} />
    ))}
  </Row>
);
