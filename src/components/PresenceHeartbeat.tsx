"use client";

import { useEffect } from "react";

export default function PresenceHeartbeat() {
  useEffect(() => {
    let lastSentAt = 0;

    const sendHeartbeat = async () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastSentAt < 20_000) return;
      lastSentAt = Date.now();

      try {
        await fetch("/api/presence", {
          method: "POST",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: "{}",
        });
      } catch {
        // A missed heartbeat is harmless; the online state naturally expires.
      }
    };

    void sendHeartbeat();
    const timer = window.setInterval(() => void sendHeartbeat(), 30_000);
    window.addEventListener("focus", sendHeartbeat);
    document.addEventListener("visibilitychange", sendHeartbeat);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", sendHeartbeat);
      document.removeEventListener("visibilitychange", sendHeartbeat);
    };
  }, []);

  return null;
}
