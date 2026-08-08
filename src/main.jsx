import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import "./index.css";
import App from "./App.jsx";
import ErrorBoundary from "@/components/ErrorBoundary";
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  let refreshing = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => {
        const activateNew = (worker) => {
          if (worker?.state === "installed") {
            worker.postMessage({ type: "SKIP_WAITING" });
          }
        };
        const newWorker = reg.installing || reg.waiting;
        if (navigator.serviceWorker.controller) {
          activateNew(newWorker);
          reg.addEventListener("updatefound", () => {
            activateNew(reg.installing);
          });
        }
      })
      .catch(() => {
      });
  });
}
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>
);
