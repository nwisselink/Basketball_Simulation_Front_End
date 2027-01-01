// The top of Home: the next game, and what to expect from the rest of the season.
import { useMemo } from "react";
import { apart, away, textOn } from "./colors.js";
import { PageLink, TeamLink, usePage, useCareer } from "./context.jsx";
import { forecast, percent, winsFrom } from "./predict.js";

const REGULAR = ["conference", "non_conference"];
const SITE = { H: "on your floor", A: "on their floor", N: "on a neutral floor" };
const day = (date, options) => new Date(`${date}T12:00`).toLocaleDateString("en-US", options);
const record = (text) => text?.replace("-", "–");
const vs = (game) => (game.site === "A" ? "at" : "vs");

/** The home team's floor, from above. */
function Floor({ team }) {
  const [first, second] = team.colors;
  const end = (
    <>
      <rect y="95" width="95" height="60" fill={first} />
      <path d="M0 95h95v60H0M95 95a30 30 0 0 1 0 60M0 17h30A110 110 0 0 1 30 233H0" />
      <circle className="rim" cx="26" cy="125" r="5" />
    </>
  );
  return (
    <svg className="arena" viewBox="-14 -14 498 278" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect x="-300" y="-200" width="1100" height="700" fill={first} />
      <rect className="maple" width="470" height="250" />
      {Array.from({ length: 13 }, (_, i) => <rect key={i} className="board" y={i * 20} width="470" height="10" />)}
      <g className="paint">
        <rect width="470" height="250" />
        {end}
        <g transform="translate(470 250) rotate(180)">{end}</g>
        <path d="M235 0v250" />
        <circle cx="235" cy="125" r="42" fill={first} style={apart(first, second) ? { stroke: second } : undefined} strokeWidth="5" />
      </g>
      <text x="235" y={team.abbreviation.length > 3 ? 133 : 136} fontSize={team.abbreviation.length > 3 ? 22 : 29} fill={textOn(first)}>{team.abbreviation}</text>
    </svg>
  );
}

function Side({ team, color, line, id }) {
  return (
    <div className="corner" style={{ background: color, color: textOn(color) }}>
      <h2><TeamLink id={id}>{team.name}<br />{team.mascot}</TeamLink></h2>
      <strong>{line ?? "–"}</strong>
    </div>
  );
}

/** games: what is left of the schedule, the next one first. */
export function NextGame({ games, event }) {
  const { shell } = useCareer();
  const game = games[0];
  const { data: ratings } = usePage("computer?conference=");
  const them = shell.teams.find((t) => t.id === game?.opponent_id);
  if (!them) return null;
  const us = shell.team;
  const theirs = ratings?.rows.find((r) => r.team_id === them.id)?.record;
  const sides = [
    <Side key="us" team={us} color={us.colors[0]} line={record(shell.summary.record)} />,
    <Side key="them" team={them} id={them.id} color={away(us.colors, them.colors)} line={record(theirs)} />,
  ];
  return (
    <section className="next-game" aria-label="Next game">
      {game.site === "A" ? sides[0] : sides[1]}
      <Floor team={game.site === "A" ? them : us} />
      {game.site === "A" ? sides[1] : sides[0]}
      <p><b>{day(game.date, { weekday: "long", month: "long", day: "numeric" })}</b><span>{event(game)}, {SITE[game.site]}</span></p>
    </section>
  );
}

export function Forecast({ games }) {
  const { shell } = useCareer();
  const { data: ratings, error } = usePage("computer?conference=");
  const { data: schedule } = usePage("schedule");
  const { data: brackets } = usePage("brackets");
  const us = shell.team.id;
  const power = useMemo(() => Object.fromEntries((ratings?.rows ?? []).map((r) => [r.team_id, r.power])), [ratings]);
  if (error) return <p className="quiet">The forecast can't be read right now: {error}</p>;
  if (!ratings || !schedule) return <p className="quiet">Working out the forecast…</p>;

  const expect = (list) => list.map((g) => ({ ...g, ...forecast(power, us, g) })).filter((g) => g.chance !== undefined);
  const [next] = expect(games.slice(0, 1));
  const coming = expect(games.slice(0, 6));
  const left = expect(schedule.filter((g) => !g.result && REGULAR.includes(g.type)));
  const done = schedule.filter((g) => g.result && REGULAR.includes(g.type));
  const season = (conference) => {
    const mine = (g) => !conference || g.type === "conference";
    const [won, all] = [done.filter((g) => mine(g) && g.result[0] === "W").length, [...done, ...left].filter(mine).length];
    const more = winsFrom(left.filter(mine).map((g) => g.chance));
    const wins = won + Math.round(more.expected);
    return { text: `${wins}–${all - wins}`, low: won + more.low, high: won + more.high };
  };
  const [total, conference] = [season(false), season(true)];
  const experts = Object.keys(brackets?.projections ?? {}).length;
  const field = brackets?.consensus.find((r) => r.you);
  if (!next && !left.length && (!experts || brackets.selected)) return null;
  const close = next && Math.abs(next.margin) < 1;
  return (
    <section className="ahead">
      <h2>What to expect</h2>
      <div className="outlook">
        {next && (
          <div>
            <span>Chance to win the next game</span><strong>{percent(next.chance)}</strong>
            <small>{close ? "Too close to call" : `${next.margin > 0 ? "You're favored" : `${next.opponent} is favored`} by ${Math.abs(next.margin).toFixed(0)}`}</small>
          </div>
        )}
        {left.length > 0 && (
          <div>
            <span>Projected regular season</span><strong>{total.text}</strong>
            <small>{total.low === total.high ? `${total.low} wins` : `Most likely ${total.low} to ${total.high} wins`}, {conference.text} in the conference</small>
          </div>
        )}
        {experts > 0 && !brackets.selected && (
          <div>
            <span>{shell.league} Tournament</span><strong>{field?.brackets ?? 0} of {experts}</strong>
            <small>{field ? `experts have you in, average seed ${field.average_seed.toFixed(1)}` : "experts have you in the field"}. <PageLink to="polls">Brackets</PageLink></small>
          </div>
        )}
      </div>
      {coming.length > 1 && (
        <ol className="chances" aria-label="Chance to win each of the next games">
          {coming.map((g) => (
            <li key={g.date}>
              <span className="quiet">{day(g.date, { month: "short", day: "numeric" })}</span>
              <span>{vs(g)} <TeamLink id={g.opponent_id}>{g.opponent}</TeamLink></span>
              <i aria-hidden="true"><b style={{ width: percent(g.chance) }} /></i>
              <strong>{percent(g.chance)}</strong>
            </li>
          ))}
        </ol>
      )}
      <p className="quiet"><small>From Projected Power, home court and how much luck one game has. It moves with every result.</small></p>
    </section>
  );
}

/** The last games as bars: up for a win, as tall as the margin. rows: newest first. */
export function LastGames({ rows }) {
  const { shell } = useCareer();
  const list = rows.slice(0, 5).reverse().map((g) => { const [a, b] = g.score.split("-").map(Number); return { ...g, margin: a - b }; });
  const most = Math.max(10, ...list.map((g) => Math.abs(g.margin)));
  return (
    <ol className="last-games">
      {list.map((g) => {
        const team = shell.teams.find((t) => t.id === g.opponent_id);
        return (
          <li key={g.game_index} className={g.margin < 0 ? "lost" : ""}>
            <div aria-hidden="true"><i style={{ height: `${Math.max(3, (48 * Math.abs(g.margin)) / most)}%` }} /></div>
            <PageLink to={`schedule?box=${g.game_index}`}><b>{g.result[0]} {record(g.score)}</b></PageLink>
            <span title={g.opponent}>{vs(g)} {team?.abbreviation ?? g.opponent}</span>
          </li>
        );
      })}
    </ol>
  );
}
