/*!
 * Kathana · Designed and developed by MyDesignNexus (https://www.mydesignnexus.in/)
 * mydesignnexus
 */

import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { APP_NAME, CREDIT } from "../../shared/credits";

console.info(`${APP_NAME} — ${CREDIT.line} (${CREDIT.url})`);

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
