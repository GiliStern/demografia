import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";
import { useSessionStore } from "./store/sessionStore";
import { watchForNewBuild } from "./utils/app/freshBuild";

// Never reload under a player in the middle of a run.
watchForNewBuild(() => !useSessionStore.getState().isRunning);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
