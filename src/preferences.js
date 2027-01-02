// How the app looks, and the team names for new careers. Kept in this browser, so they work without a login too.
// index.html applies the look before anything is drawn: keep look() there the same.
import { useSyncExternalStore } from "react";

const KEY = "preferences";
const DEFAULTS = { theme: "auto", size: "100", easy: false, contrast: false, names: "default" };
const listeners = new Set();

function read() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return DEFAULTS;
  }
}

/** The look is a few attributes of <html>, which styles.css goes by. */
function look({ theme, size, easy, contrast }) {
  Object.assign(document.documentElement.dataset, { theme, size, easy, contrast });
}

let state = read();
look(state);

function use(next) {
  state = next;
  look(state);
  listeners.forEach((tell) => tell());
}

export const preferences = () => state;

export function prefer(x) {
  use({ ...state, ...x });
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* only for this visit */ }
}

// Changed in another tab
window.addEventListener("storage", (e) => { if (e.key === KEY || e.key === null) use(read()); });

export const usePreferences = () => useSyncExternalStore((tell) => { listeners.add(tell); return () => listeners.delete(tell); }, () => state);
