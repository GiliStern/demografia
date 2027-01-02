import type { ComponentProps } from "react";
import { styled } from "@linaria/react";
import { playSfx } from "@/utils/assets/audioManager";
import { sfx } from "@/assets/assetPaths";

type ButtonTone = "primary" | "secondary" | "danger";
type ButtonSize = "lg" | "md" | "sm";

interface ButtonProps extends ComponentProps<"button"> {
  tone?: ButtonTone;
  size?: ButtonSize;
}

const StyledButton = styled.button`
  --face: var(--c-panel-hi);
  --hi: #7a73b8;
  --lo: #2d2854;
  --label: var(--c-text);

  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: calc(var(--px) * 2);
  min-height: 44px;
  padding: calc(var(--px) * 2) calc(var(--px) * 5);
  border: 0;
  border-radius: 0;
  background: var(--face);
  color: var(--label);
  font-size: var(--fs-md);
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  box-shadow:
    inset var(--px) var(--px) 0 var(--hi),
    inset calc(var(--px) * -1) calc(var(--px) * -1) 0 var(--lo),
    0 0 0 var(--px) var(--c-ink),
    0 calc(var(--px) * 2) 0 var(--px) var(--c-ink);

  &[data-tone="primary"] {
    --face: var(--c-gold);
    --hi: var(--c-gold-hi);
    --lo: var(--c-gold-lo);
    --label: var(--c-ink);
  }

  &[data-tone="danger"] {
    --face: var(--c-red);
    --hi: var(--c-red-hi);
    --lo: var(--c-red-lo);
  }

  &[data-size="lg"] {
    font-size: var(--fs-lg);
    padding: calc(var(--px) * 3) calc(var(--px) * 8);
  }

  &[data-size="sm"] {
    font-size: var(--fs-sm);
    padding: var(--px) calc(var(--px) * 3);
    min-height: 36px;
  }

  &:hover:not(:disabled) {
    filter: brightness(1.12);
  }

  &:focus-visible {
    outline: var(--px) solid var(--c-text);
    outline-offset: calc(var(--px) * 2);
  }

  &:active:not(:disabled) {
    transform: translateY(calc(var(--px) * 2));
    box-shadow:
      inset var(--px) var(--px) 0 var(--lo),
      inset calc(var(--px) * -1) calc(var(--px) * -1) 0 var(--hi),
      0 0 0 var(--px) var(--c-ink);
  }

  &:disabled {
    --face: #2a2740;
    --hi: #3a3658;
    --lo: #1b1930;
    --label: #6f6a8c;
    cursor: not-allowed;
  }

  svg {
    width: 1em;
    height: 1em;
    flex-shrink: 0;
  }
`;

export const Button = ({
  tone = "secondary",
  size = "md",
  onClick,
  type = "button",
  ...rest
}: ButtonProps) => (
  <StyledButton
    type={type}
    data-tone={tone}
    data-size={size}
    onClick={(event) => {
      playSfx(sfx.menuClick);
      onClick?.(event);
    }}
    {...rest}
  />
);
