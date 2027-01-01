// A school's own colors, and what goes with them. Moved lighter or darker only where they could not be seen.
const WALL = ["#eceFee", "#131618"]; // the page, light and dark: --page in styles.css
const INK = "#14181a";

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function luminance(hex) {
  const [r, g, b] = rgb(hex).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}
const blend = (a, b, part) => `#${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * part).toString(16).padStart(2, "0")).join("")}`;

/** Whether two colors can be told apart next to each other. */
export const apart = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i])) > 90;
export const textOn = (color) => (contrast(color, "#ffffff") >= 4.5 ? "#ffffff" : INK);

/** The color, as far from it as it takes to stand out from a background. */
function seen(color, background, need) {
  const to = luminance(background) > 0.3 ? "#000000" : "#ffffff";
  let part = 0;
  while (part < 1 && contrast(blend(color, to, part), background) < need) part += 0.05;
  return blend(color, to, Math.min(part, 1));
}

/** The CSS variables that dress a page in a school's colors. */
export function dress([first, second]) {
  const text = textOn(first);
  // On a dark page a dark school is known by its other color
  const night = contrast(first, WALL[1]) < 2.2 && contrast(second, WALL[1]) >= 2.2 ? second : first;
  return {
    "--team": first, "--team-text": text, "--team-2": apart(first, second) ? second : "#ffffff",
    "--go": text === "#ffffff" ? "#ffffff" : INK, "--go-text": text === "#ffffff" ? seen(first, "#ffffff", 4.5) : "#ffffff",
    "--mark-day": seen(first, "#eceFee", 4.5), "--mark-night": seen(night, "#1d2124", 4.5),
  };
}

/** What the opponent wears next to us: their second color if the first looks like ours. */
export function away(us, them) {
  if (apart(us[0], them[0])) return them[0];
  return apart(us[0], them[1]) ? them[1] : blend(them[0], luminance(them[0]) > 0.3 ? "#000000" : "#ffffff", 0.4);
}
