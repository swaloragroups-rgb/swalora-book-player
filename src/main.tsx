import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { initPlayerTheme } from "@/utils/playerTheme";

// Auto-redirect if URL ends with "index.html/" (which breaks relative asset paths on file:// protocol)
if (window.location.pathname.endsWith("index.html/")) {
  const cleanPath = window.location.pathname.slice(0, -1);
  window.location.replace(
    window.location.protocol + "//" + window.location.host + cleanPath + window.location.hash
  );
}

await initPlayerTheme();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
