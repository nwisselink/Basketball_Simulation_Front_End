// Forecasts from Projected Power: how many points better than an average team somebody should be in the next game
// (basketball_sim/simulation/media/ratings.py in the backend).
const HOME_EDGE = 3; // points, as in ratings.py
// How far real margins were from the forecast, in points: measured on three simulated seasons, rated on the games before a date and
// checked on the games after it
const MISS = 14.5;

/** The chance that a bell curve stays below z (Abramowitz and Stegun 26.2.17). */
function below(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const tail = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI)
    * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z > 0 ? 1 - tail : tail;
}

/** {margin, chance} for us in a game of the schedule, or null without an opponent yet. power: {team id: Projected Power}. */
export function forecast(power, us, game) {
  if (!(us in power) || !(game.opponent_id in power)) return null;
  const margin = power[us] - power[game.opponent_id] + ({ H: HOME_EDGE, A: -HOME_EDGE }[game.site] ?? 0);
  return { margin, chance: below(margin / MISS) };
}

/** How many of these games we win: {expected, low, high}. Fewer than low, or more than high, each happen about one time in ten. */
export function winsFrom(chances) {
  let odds = [1]; // of 0, 1, 2... wins
  for (const p of chances) odds = [...odds, 0].map((v, n) => v * (1 - p) + (n ? odds[n - 1] * p : 0));
  const reach = (share) => { let sum = 0; return odds.findIndex((v) => { sum += v; return sum >= share; }); };
  return { expected: chances.reduce((a, b) => a + b, 0), low: reach(0.1), high: reach(0.9) };
}

/** A percentage that never promises anything. */
export const percent = (chance) => `${Math.min(99, Math.max(1, Math.round(100 * chance)))}%`;
