"use client";

let tabSessionId: string | null = null;
let sessionStopped = false;

function createSessionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = new Uint8Array(24);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") crypto.getRandomValues(bytes);
  else for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// A module-scoped identifier belongs to this browser tab's JS context. Unlike
// sessionStorage, it is not copied when the user duplicates a tab.
export function getPresenceSessionId(): string {
  if (!tabSessionId || sessionStopped) {
    tabSessionId = createSessionId();
    sessionStopped = false;
  }
  return tabSessionId;
}

export function rotatePresenceSessionId(): string {
  tabSessionId = createSessionId();
  sessionStopped = false;
  return tabSessionId;
}

export function isPresenceSessionStopped(): boolean {
  return sessionStopped;
}

export async function endPresenceSession(): Promise<void> {
  const id = tabSessionId;
  sessionStopped = true;
  tabSessionId = null;
  if (typeof window === "undefined" || !id) return;
  try {
    await fetch("/api/presence", {
      method: "DELETE",
      cache: "no-store",
      keepalive: true,
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: id }),
    });
  } catch {
    // The server-side lease expires automatically if the browser goes offline.
  }
}
