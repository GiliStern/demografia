import { css } from "@linaria/core";

/**
 * Design tokens for the retro UI. Everything visual in the menus and the HUD
 * reads these variables, so the look is tuned in one place.
 *
 * --px is the size of one "UI pixel": borders, bevels and offsets are whole
 * multiples of it, which is what keeps the chunky pixel-art feel.
 */
export const globalStyles = css`
  :global() {
    :root {
      --px: 4px;

      --c-ink: #0d0b1a;
      --c-bg: #17142b;
      --c-panel: #262142;
      --c-panel-hi: #4d4785;
      --c-panel-lo: #151228;
      --c-inset: #100e20;
      --c-text: #f6edd3;
      --c-muted: #a9a3c9;
      --c-gold: #ffc83d;
      --c-gold-hi: #ffeaa6;
      --c-gold-lo: #b5741a;
      --c-red: #e5484d;
      --c-red-hi: #ff8d8f;
      --c-red-lo: #8f1f2b;
      --c-green: #6bd06b;
      --c-blue: #4da3ff;

      --fs-xs: 20px;
      --fs-sm: 24px;
      --fs-md: 30px;
      --fs-lg: 40px;
      --fs-xl: 72px;

      /* Raised frame: ink outline, light top-left bevel, dark bottom-right bevel. */
      --frame-raised: inset var(--px) var(--px) 0 var(--c-panel-hi),
        inset calc(var(--px) * -1) calc(var(--px) * -1) 0 var(--c-panel-lo),
        0 0 0 var(--px) var(--c-ink);
      /* Sunken frame, for slots, bars and portraits. */
      --frame-sunken: inset var(--px) var(--px) 0 var(--c-ink),
        0 0 0 var(--px) var(--c-panel-hi);
      --text-shadow: var(--px) var(--px) 0 var(--c-ink);

      font-family: "Handjet", "Courier New", monospace;
      font-size: var(--fs-sm);
      font-weight: 500;
      line-height: 1.1;
      color: var(--c-text);
      background-color: var(--c-ink);
      color-scheme: dark;
      -webkit-text-size-adjust: 100%;
    }

    @media (max-width: 768px) {
      :root {
        --px: 3px;
        --fs-xs: 17px;
        --fs-sm: 20px;
        --fs-md: 24px;
        --fs-lg: 32px;
        --fs-xl: 52px;
      }
    }

    html,
    body {
      margin: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
    }

    body {
      position: fixed;
    }

    #root {
      width: 100vw;
      height: 100vh;
      height: 100dvh;
      overflow: hidden;
    }

    button {
      font: inherit;
      color: inherit;
    }

    img {
      image-rendering: pixelated;
    }

    /* The "reduce flashes" setting stops every blinking element. */
    html[data-reduce-flashes="true"] * {
      animation: none !important;
    }

    @media (prefers-reduced-motion: reduce) {
      * {
        animation: none !important;
        transition: none !important;
      }
    }
  }
`;
