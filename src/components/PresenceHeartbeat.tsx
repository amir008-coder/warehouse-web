"use client";

import { useEffect } from "react";
import { endPresenceSession, getPresenceSessionId, isPresenceSessionStopped, rotatePresenceSessionId } from "@/lib/presence-client";

const HEARTBEAT_INTERVAL_MS = 25_000;

export default function PresenceHeartbeat() {
  useEffect(() => {
    let inFlight = false;
    let sessionId = getPresenceSessionId();

    const sendHeartbeat = async () => {
      if (inFlight || isPresenceSessionStopped()) return;
      inFlight = true;
      try {
        const response = await fetch("/api/presence", {
          method: "POST",
          cache: "no-store",
          credentials: "same-origin",
          keepalive: true,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        });
        if (response.status === 409) {
          sessionId = rotatePresenceSessionId();
          await fetch("/api/presence", {
            method: "POST", cache: "no-store", credentials: "same-origin",
            headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId }),
          });
        }
      } catch {
        // Missing heartbeat is handled by the server-side expiry lease.
      } finally {
        inFlight = false;
      }
    };

    const endCurrentSession = () => {
      if (isPresenceSessionStopped()) return;
      void endPresenceSession();
    };

    const onPageShow = (event: PageTransitionEvent) => {
      // A bfcache restore reuses the same JS realm after pagehide ended its lease.
      // Rotate only on persisted restores; the ordinary initial pageshow is ignored.
      if (!event.persisted) return;
      sessionId = rotatePresenceSessionId();
      void sendHeartbeat();
    };
    const onFocus = () => void sendHeartbeat();
    const onOnline = () => void sendHeartbeat();
    const onVisibility = () => { if (document.visibilityState === "visible") void sendHeartbeat(); };

    void sendHeartbeat();
    const timer = window.setInterval(() => void sendHeartbeat(), HEARTBEAT_INTERVAL_MS);
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onOnline);
    window.addEventListener("pagehide", endCurrentSession);
    window.addEventListener("pageshow", onPageShow);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("pagehide", endCurrentSession);
      window.removeEventListener("pageshow", onPageShow);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return null;
}
