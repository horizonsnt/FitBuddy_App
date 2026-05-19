import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

const SW_CLEANUP_FLAG = "fitbuddy-sw-cleaned";

async function cleanupDevServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    const hadOne = regs.length > 0;
    await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k).catch(() => false)));
    }
    // Reload at most once per tab so we don't loop if the SW takes a moment
    // to fully unregister.
    if (hadOne && !sessionStorage.getItem(SW_CLEANUP_FLAG)) {
      sessionStorage.setItem(SW_CLEANUP_FLAG, "1");
      window.location.reload();
    }
  } catch {
    /* ignore */
  }
}

if ("serviceWorker" in navigator) {
  if (import.meta.env.PROD) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    });
  } else {
    // In dev, the SW intercepts Vite's HMR module requests and slows the
    // app dramatically. Unregister any previously-installed worker.
    void cleanupDevServiceWorker();
  }
}

createRoot(document.getElementById("root")!).render(<App />);
