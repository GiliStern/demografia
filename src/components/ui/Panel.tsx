import { styled } from "@linaria/react";

/** The basic raised box every menu is built from. */
export const Panel = styled.div`
  background: var(--c-panel);
  box-shadow: var(--frame-raised);
  padding: calc(var(--px) * 5);
  box-sizing: border-box;
`;

/** Gold heading with a hard pixel shadow. */
export const Title = styled.h1`
  margin: 0;
  font-size: var(--fs-xl);
  font-weight: 900;
  line-height: 0.95;
  color: var(--c-gold);
  text-shadow: var(--text-shadow);
  text-align: center;

  &[data-tone="danger"] {
    color: var(--c-red);
  }

  &[data-size="md"] {
    font-size: var(--fs-lg);
  }
`;
