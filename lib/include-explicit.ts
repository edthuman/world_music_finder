import { useSyncExternalStore } from "react";

const storageKey = "include-explicit-songs";
const listeners = new Set<() => void>();
// Used if the browser won't let us read or write localStorage, such as in some private windows
let fallback = true;

function read() {
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored !== null) return stored !== "false";
  } catch {}
  return fallback;
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  // Fires when another tab changes the setting
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Saves whether explicit songs can be shown, and updates every component using the setting. */
export function setIncludeExplicit(include: boolean) {
  fallback = include;
  try {
    localStorage.setItem(storageKey, String(include));
  } catch {}
  listeners.forEach((onChange) => onChange());
}

/**
 * Whether explicit songs can be shown. Includes explicit songs by default unless the user turns them off.
 * The browser remembers the user's choice.
 */
export function useIncludeExplicit() {
  return useSyncExternalStore(subscribe, read, () => true);
}
