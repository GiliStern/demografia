import { styled } from "@linaria/react";

interface MeterProps {
  /** 0..1 */
  value: number;
  tone: "health" | "xp";
  label?: string;
  height?: number;
}

const Track = styled.div`
  position: relative;
  width: 100%;
  background: var(--c-inset);
  box-shadow: var(--frame-sunken);
  overflow: hidden;
`;

const Fill = styled.div`
  height: 100%;
  transition: width 0.15s steps(4);

  &[data-tone="health"] {
    background: linear-gradient(var(--c-red-hi) 0 25%, var(--c-red) 25% 75%, var(--c-red-lo) 75%);
  }

  &[data-tone="xp"] {
    background: linear-gradient(#b9dcff 0 25%, var(--c-blue) 25% 75%, #1f5fb0 75%);
  }
`;

const Label = styled.span`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--fs-sm);
  font-weight: 700;
  line-height: 1;
  text-shadow:
    2px 2px 0 var(--c-ink),
    -2px 2px 0 var(--c-ink),
    2px -2px 0 var(--c-ink),
    -2px -2px 0 var(--c-ink);
  direction: ltr;
`;

export const Meter = ({ value, tone, label, height = 20 }: MeterProps) => {
  const percent = Math.min(1, Math.max(0, value)) * 100;
  return (
    <Track style={{ height }}>
      <Fill data-tone={tone} style={{ width: `${percent}%` }} />
      {label && <Label>{label}</Label>}
    </Track>
  );
};
