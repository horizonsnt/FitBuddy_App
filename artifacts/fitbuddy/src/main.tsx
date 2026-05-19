import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

if ("serviceWorker" in navigator) {
  if (import.meta.env.PROD) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    });
  } else {
    // In dev, the SW intercepts Vite's HMR module requests and slows
    // the app dramatically. Unregister any previously-installed worker
    // and drop its caches so the page reloads cleanly.
    navigator.serviceWorker.getRegistrations().then((regs) => {
      let hadOne = false;
      for (const r of regs) {
        hadOne = true;
        r.unregister().catch(() => {});
      }
      if ("caches" in window) {
        caches.keys().then((keys) => {
          for (const k of keys) caches.delete(k).catch(() => {});
        });
      }
      if (hadOne) {
        // Force a clean reload once the SW is gone so cached responses
        // from the old worker don't keep being served.
        setTimeout(() => window.location.reload(), 100);
      }
    }).catch(() => {});
  }
}

createRoot(document.getElementById("root")!).render(<App />);
