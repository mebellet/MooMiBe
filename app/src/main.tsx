import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
// Schrift Jost ist in die App eingebaut (keine Verbindung zu Google Fonts)
import "@fontsource/jost/400.css";
import "@fontsource/jost/500.css";
import "@fontsource/jost/600.css";
import "@fontsource/jost/700.css";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Service Worker nur im fertigen Build (npm run build) – im Entwicklungsmodus würde er alte Stände zwischenspeichern.
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
