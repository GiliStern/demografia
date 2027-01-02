import type { ReactNode } from "react";
import { styled } from "@linaria/react";
import { SpriteFrame } from "./SpriteFrame";

/** The grid and card shared by the unlocks, collection and bestiary screens. */
export const CodexGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: calc(var(--px) * 4);
  width: min(1000px, 100%);
  padding: var(--px);
  box-sizing: border-box;
`;

export const CodexHeading = styled.h2`
  width: min(1000px, 100%);
  margin: calc(var(--px) * 2) 0 0;
  color: var(--c-gold);
  font-size: var(--fs-md);
  font-weight: 800;
`;

const Card = styled.div`
  display: flex;
  align-items: center;
  gap: calc(var(--px) * 3);
  padding: calc(var(--px) * 2);
  background: var(--c-panel);
  box-shadow: var(--frame-raised);

  &[data-locked="true"] {
    background: var(--c-panel-lo);
    color: var(--c-muted);
  }

  &[data-highlight="true"] {
    outline: var(--px) solid var(--c-gold);
    outline-offset: var(--px);
  }
`;

const Text = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--px);
`;

const Name = styled.span`
  font-size: var(--fs-sm);
  font-weight: 800;
  line-height: 1;
`;

const Detail = styled.span`
  color: var(--c-muted);
  font-size: var(--fs-xs);
`;

interface CodexCardProps {
  iconUrl?: string | undefined;
  /** Drawn in place of the small icon frame, e.g. a close-up portrait. */
  portrait?: ReactNode;
  name: string;
  detail?: ReactNode;
  locked?: boolean;
  highlight?: boolean;
  children?: ReactNode;
}

export const CodexCard = ({
  iconUrl,
  portrait,
  name,
  detail,
  locked = false,
  highlight = false,
  children,
}: CodexCardProps) => (
  <Card data-locked={locked} data-highlight={highlight}>
    {portrait ?? <SpriteFrame src={iconUrl} size={56} locked={locked} />}
    <Text>
      <Name>{name}</Name>
      {detail && <Detail>{detail}</Detail>}
      {children}
    </Text>
  </Card>
);
