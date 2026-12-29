export const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds) % 60).padStart(2, "0")}`;
export const height = (inches) => `${Math.floor(inches / 12)}'${inches % 12}"`;
export const firstLast = (name) => name.split(", ").reverse().join(" ");
export const percent = (made, tried) => (tried ? `${Math.round((100 * made) / tried)}%` : "–");
// What the calls are named on screen
const TACTICS = { shots: "Shot selection", play: "Offense", switching: "Switching on screens", coverage: "Guarding the pick" };
export const tacticLabel = (key) => TACTICS[key] || words(key);
export const DASH = "–";
export const number = (v, digits = 0) => (v === null || v === undefined || v === "" || Number.isNaN(Number(v)) ? DASH : Number(v).toFixed(digits));
export const signed = (v, digits = 1) => (v === null || v === undefined ? DASH : `${v > 0 ? "+" : ""}${number(v, digits)}`.replace("-", "−"));
/** Thousands of dollars: 1250 -> $1.25M */
export const money = (k) => (!k ? "$0" : Math.abs(k) >= 1000 ? `$${(k / 1000).toFixed(2)}M` : `$${Math.round(k)}K`);
export const RATINGS = [["shooting", "Shoot"], ["finishing", "Finish"], ["ball_handling", "Handle"], ["passing", "Pass"],
  ["perimeter_defense", "Perim D"], ["interior_defense", "Inside D"], ["rebounding", "Reb"], ["speed", "Speed"],
  ["strength", "Strength"], ["stamina", "Stamina"]];
/** "PG, 78", or "PG, 6'2"" while ratings are hidden. */
export const playerTag = (p) => `${p.pos ?? p.position}, ${p.ovr === undefined ? height(p.height_in) : Math.round(p.ovr)}`;
export const words = (key) => (key.charAt(0).toUpperCase() + key.slice(1)).replaceAll("_", " ");
