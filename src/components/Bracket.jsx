// A tournament bracket: boxes for the games, lines from every game to the next one.
import { TeamLink, useCareer } from "../career/context.jsx";

// In rem, so it grows with the size of the text. tight: the whole national bracket on one screen
const SIZE = { full: { box: 12.6, high: 3.5, gap: 1.6, row: 4.3 }, tight: { box: 5.25, high: 2.7, gap: .75, row: 3.05 } };

/**
 * Where every game goes: {id: {column, row}}. A game sits in the middle of the games that lead to it.
 * sides: the two halves grow from the left and the right, and meet in the middle.
 */
function layout(games, sides) {
  const ids = new Set(games.map((g) => g.id));
  const before = {};
  for (const g of games) if (ids.has(g.next)) (before[g.next] ??= [])[g.slot] = g;
  const roots = games.filter((g) => !ids.has(g.next));
  const depth = (g) => 1 + Math.max(0, ...(before[g.id] ?? []).filter(Boolean).map(depth));
  const deepest = Math.max(...roots.map(depth));
  const at = {};
  const next = [0, 0]; // the first free row, on each side
  const place = (g, column, step, side) => {
    const rows = (before[g.id] ?? []).filter(Boolean).map((b) => place(b, column - step, step, side));
    const row = rows.length ? rows.reduce((a, b) => a + b, 0) / rows.length : next[side]++;
    at[g.id] = { column, row, step };
    return row;
  };
  if (sides && before[roots[0].id]?.length === 2) {
    const [left, right] = before[roots[0].id];
    const middle = deepest - 1;
    const row = Math.max(place(left, middle - 1, 1, 0), place(right, middle + 1, -1, 1));
    at[roots[0].id] = { column: middle, row: row - 2, step: 0 };
    return { at, columns: 2 * deepest - 1, rows: Math.max(...next) };
  }
  for (const g of roots) place(g, deepest - 1, 1, 0);
  return { at, columns: deepest, rows: next[0] };
}

function Team({ team, color, tight, decided }) {
  if (!team || team.name === "TBD") return <div className="slot open" />;
  const name = tight ? team.short ?? team.name : team.name;
  const state = [team.won && "won", decided && !team.won && "lost", team.you && "you"].filter(Boolean).join(" ");
  return (
    <div className={`slot ${state}`} style={{ "--stripe": color ?? "transparent" }}>
      <small>{team.seed ?? ""}</small>
      <span title={team.name}><TeamLink id={team.id}>{name}{team.auto && "*"}</TeamLink></span>
      <b>{team.score ?? ""}</b>
    </div>
  );
}

/** games: [{id, round, next, slot, teams: [{id, name, short, seed, score, won, you}]}]. guess: nothing was played, somebody predicted it. */
export function Bracket({ games, sides = false, tight = false, guess = false, label }) {
  const { shell } = useCareer();
  if (!games.length) return <p className="quiet">No games.</p>;
  const colors = Object.fromEntries(shell.teams.map((t) => [t.id, t.colors[0]]));
  const { at, columns, rows } = layout(games, sides);
  const { box, high, gap, row } = SIZE[tight ? "tight" : "full"];
  const x = (column) => column * (box + gap);
  const y = (r) => r * row + 2;
  const rem = (v) => `${v}rem`;
  const headings = {};
  for (const g of games) headings[at[g.id].column] = g.round;
  return (
    <div className="scroll bracket-scroll" tabIndex={0} role="group" aria-label={label ?? "Bracket"}>
      <div className={`bracket${tight ? " tight" : ""}${guess ? " guess" : ""}`} style={{ width: rem(x(columns - 1) + box), height: rem(y(rows - 1) + high + .2) }}>
        {Object.entries(headings).map(([column, round]) => <h3 key={column} style={{ left: rem(x(column)), width: rem(box) }}>{tight ? SHORT[round] ?? round : round}</h3>)}
        {games.filter((g) => at[g.next]).map((g) => {
          const [a, b] = [at[g.id], at[g.next]];
          const top = b.step === 0; // the final hangs above the two semifinals
          const [from, to] = [y(a.row) + high / 2, top ? y(b.row) + high : y(b.row) + high / 2];
          const right = a.step > 0;
          const reach = top ? gap + box / 2 : gap / 2;
          const left = right ? x(a.column) + box : x(a.column) - reach;
          return (
            <i key={g.id} aria-hidden="true">
              <i className={`${right ? "right" : "left"} ${to > from ? "down" : "up"}`} style={{ left: rem(left), width: rem(reach), top: rem(Math.min(from, to)), height: rem(Math.abs(to - from)) }} />
              {!top && <i className="into" style={{ left: rem(right ? left + reach : left - gap / 2), width: rem(gap / 2), top: rem(to) }} />}
            </i>
          );
        })}
        {sides && games.filter((g) => g.round === "Elite Eight").map((g) => (
          <h4 key={g.id} style={{ left: rem(x(at[g.id].column) - 1), width: rem(box + 2), top: rem(y(at[g.id].row) - 1.9) }}>{g.region}</h4>
        ))}
        {games.map((g) => (
          <div key={g.id} className={`match${g.teams.some((t) => t?.you) ? " mine" : ""}`} title={g.date}
            style={{ left: rem(x(at[g.id].column)), top: rem(y(at[g.id].row)), width: rem(box), height: rem(high) }}>
            {g.teams.map((t, i) => <Team key={i} team={t} color={colors[t?.id]} tight={tight} decided={g.teams.some((s) => s?.won)} />)}
          </div>
        ))}
      </div>
    </div>
  );
}

const SHORT = { "Round of 64": "64", "Round of 32": "32", "Elite Eight": "Elite 8", "Final Four": "Final 4", Championship: "Final" };

/** The national bracket: all of it at once, or one region. games: the ones from the Round of 64 on. */
export function regionTabs({ games, regions, guess }) {
  return [
    ["Full bracket", () => <Bracket games={games} sides tight guess={guess} label="The full bracket" />],
    ...regions.map((r) => [r, () => <Bracket games={games.filter((g) => g.region === r)} guess={guess} label={r} />]),
  ];
}
