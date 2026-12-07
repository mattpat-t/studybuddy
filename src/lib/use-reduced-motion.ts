"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/**
 * `prefers-reduced-motion`, hydration-safe. The server can't know the user's setting, so during hydration
 * this returns false (same as the server render) and switches to the real value right after. Motion's own
 * useReducedMotion reads the media query immediately, which makes server and browser HTML differ for
 * reduced-motion users (React then throws away and rebuilds that part of the page).
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
