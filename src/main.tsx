import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";
import { useSessionStore } from "./store/sessionStore";
import { watchForNewBuild } from "./utils/app/freshBuild";
import { watchInstallPrompt } from "./utils/app/installApp";
import { pauseWhenHidden } from "./utils/app/frameTime";
import { useSettingsStore } from "./store/settingsStore";
import { setShakeEnabled } from "./simulation/screenShake";

// Never reload under a player in the middle of a run.
watchForNewBuild(() => !useSessionStore.getState().isRunning);

watchInstallPrompt();

// Leaving the page mid-run pauses it; a level-up or chest pause is left as is.
pauseWhenHidden(() => {
  const session = useSessionStore.getState();
  if (session.isRunning && !session.isPaused) session.pauseGame();
});

// The accessibility settings reach the parts of the game outside React.
const applySettings = () => {
  const { screenShake, reduceFlashes } = useSettingsStore.getState();
  const systemReducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  setShakeEnabled(screenShake && !reduceFlashes && !systemReducedMotion);
  document.documentElement.dataset.reduceFlashes = String(reduceFlashes);
};
applySettings();
useSettingsStore.subscribe(applySettings);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
