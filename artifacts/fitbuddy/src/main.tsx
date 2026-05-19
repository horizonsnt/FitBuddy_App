import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// One-shot cleanup for any previously-installed service worker / caches from
// the prior PWA build. Safe to leave indefinitely — it no-ops once cleaned.
if ("serviceWorker" in navigator) {
  void (async () => {
    try {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k).catch(() => false)));
      }
      if (regs.length > 0 && !sessionStorage.getItem("fitbuddy-sw-cleaned")) {
        sessionStorage.setItem("fitbuddy-sw-cleaned", "1");
        window.location.reload();
      }
    } catch {
      /* ignore */
    }
  })();
}

createRoot(document.getElementById("root")!).render(<App />);
