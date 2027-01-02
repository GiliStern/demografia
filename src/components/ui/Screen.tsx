import { useRef, type ReactNode } from "react";
import { styled } from "@linaria/react";
import { useMenuNavigation } from "@/hooks/controls/useMenuNavigation";
import { Title } from "./Panel";

interface ScreenProps {
  title?: string;
  titleTone?: "gold" | "danger";
  subtitle?: string;
  /** Pinned to the top corner, e.g. the coin counter. */
  corner?: ReactNode;
  /** Pinned under the scrolling body, e.g. the back button. */
  footer?: ReactNode;
  /** Let the paused game show through instead of the solid backdrop. */
  overlay?: boolean;
  /** Change it to move keyboard focus back to the first button. */
  focusKey?: unknown;
  children: ReactNode;
}

const Backdrop = styled.div`
  position: absolute;
  inset: 0;
  z-index: 100;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(var(--px) * 4);
  padding: calc(var(--px) * 5);
  box-sizing: border-box;
  direction: rtl;
  pointer-events: auto;
  /* Solid night sky with a faint pixel grid and CRT scanlines. */
  background:
    repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.22) 0 2px, transparent 2px 4px),
    linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px) 0 0 / 32px 32px,
    linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px) 0 0 / 32px 32px,
    var(--c-bg);

  &[data-overlay="true"] {
    background:
      repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.25) 0 2px, transparent 2px 4px),
      rgba(13, 11, 26, 0.78);
  }
`;

const Corner = styled.div`
  position: absolute;
  top: calc(var(--px) * 4 + env(safe-area-inset-top, 0px));
  right: calc(var(--px) * 4 + env(safe-area-inset-right, 0px));
  z-index: 1;
`;

const Header = styled.header`
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--px);

  @media (max-width: 768px) {
    margin-top: calc(var(--px) * 12);
  }
`;

const Subtitle = styled.p`
  margin: 0;
  color: var(--c-muted);
  font-size: var(--fs-sm);
  text-align: center;
`;

const Body = styled.div`
  flex: 1;
  min-height: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  /* "safe" keeps the top reachable when the content is taller than the screen. */
  justify-content: safe center;
  gap: calc(var(--px) * 4);
  overflow-y: auto;
  overflow-x: hidden;
  padding: calc(var(--px) * 2);
  box-sizing: border-box;
  scrollbar-color: var(--c-panel-hi) var(--c-inset);
`;

const Footer = styled.footer`
  flex-shrink: 0;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: calc(var(--px) * 4);
  padding-bottom: calc(var(--px) * 2 + env(safe-area-inset-bottom, 0px));
`;

/**
 * Full-screen menu layout: title, scrolling body, pinned footer. It also owns
 * arrow-key navigation between the buttons inside it.
 */
export const Screen = ({
  title,
  titleTone = "gold",
  subtitle,
  corner,
  footer,
  overlay = false,
  focusKey,
  children,
}: ScreenProps) => {
  const ref = useRef<HTMLDivElement>(null);
  useMenuNavigation({ containerRef: ref, isActive: true, focusKey });

  return (
    <Backdrop ref={ref} data-menu-container="true" data-overlay={overlay}>
      {corner && <Corner>{corner}</Corner>}
      {title && (
        <Header>
          <Title data-size="md" data-tone={titleTone}>
            {title}
          </Title>
          {subtitle && <Subtitle>{subtitle}</Subtitle>}
        </Header>
      )}
      <Body>{children}</Body>
      {footer && <Footer>{footer}</Footer>}
    </Backdrop>
  );
};
