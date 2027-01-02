import { styled } from "@linaria/react";
import { icons } from "@/assets/assetPaths";
import { UI_STRINGS } from "@/data/config/ui";

const Counter = styled.div`
  display: inline-flex;
  align-items: center;
  gap: calc(var(--px) * 2);
  padding: var(--px) calc(var(--px) * 3);
  background: var(--c-inset);
  box-shadow: var(--frame-sunken);
  color: var(--c-gold);
  font-size: var(--fs-md);
  font-weight: 700;
  line-height: 1;
  direction: ltr;

  img {
    width: 1em;
    height: 1em;
  }
`;

export const CoinCounter = ({ amount }: { amount: number }) => (
  <Counter aria-label={`${UI_STRINGS.common.gold}: ${amount}`}>
    <img src={icons.coin} alt="" aria-hidden />
    <span>{amount}</span>
  </Counter>
);
