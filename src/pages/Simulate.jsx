import { useState } from "react";
import { api } from "../api.js";
import { BoxScore, LineScore } from "../components/BoxScore.jsx";
import { MatchupFields, useMatchup } from "../components/Matchup.jsx";
import { Notice } from "../components/Notice.jsx";
import { tacticLabel, words } from "../format.js";

const SERIES = 50;

function Scheme({ title, choices, value, onChange }) {
  return (
    <fieldset>
      <legend>{title}</legend>
      <div className="row">
        {Object.entries(choices).map(([key, options]) => (
          <label className="field" key={key}>
            <span>{tacticLabel(key)}</span>
            <select value={value[key] ?? ""} onChange={(e) => onChange({ ...value, [key]: e.target.value || undefined })}>
              <option value="">Coach decides</option>
              {options.map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Series({ series }) {
  const { teams, wins, games, average_score: score } = series;
  return (
    <section className="card">
      <h2>{games} games</h2>
      <div className="tiles">
        {["away", "home"].map((s) => (
          <div key={s}>
            <span><i className="chip" style={{ background: teams[s].colors[0] }} />{teams[s].name}</span>
            <strong>{Math.round((100 * wins[s]) / games)}%</strong>
            <small>{wins[s]} wins, {score[s].toFixed(1)} points per game</small>
          </div>
        ))}
        <div>
          <span>Overtime</span>
          <strong>{series.overtime_games}</strong>
          <small>of {games} games</small>
        </div>
      </div>
    </section>
  );
}

export default function Simulate({ league, options }) {
  const [matchup, change] = useMatchup(league);
  const [schemes, setSchemes] = useState({ home: {}, away: {} });
  const [shown, setShown] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const hasSchemes = matchup.engine !== "simple"; // the simple engine only takes calls in live games
  const name = (side) => league.teams.find((t) => t.id === matchup[side]).name;

  async function run(kind) {
    setBusy(true);
    setError(null);
    const body = { ...matchup, ...(hasSchemes && { home_scheme: schemes.home, away_scheme: schemes.away }) };
    try {
      setShown(kind === "game" ? { game: await api.simulate(body) } : { series: await api.series({ ...body, games: SERIES }) });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Simulate a game</h1>
      <section className="card">
        <MatchupFields league={league} matchup={matchup} change={change} />
        {hasSchemes && (
          <details>
            <summary>Tactics</summary>
            {["away", "home"].map((side) => (
              <Scheme key={side} title={name(side)} choices={options.engines[matchup.engine].tactics} value={schemes[side]}
                onChange={(scheme) => setSchemes((s) => ({ ...s, [side]: scheme }))} />
            ))}
          </details>
        )}
        <div className="row">
          <button type="button" className="main" disabled={busy} onClick={() => run("game")}>{busy ? "Playing…" : "Play game"}</button>
          <button type="button" disabled={busy} onClick={() => run("series")}>Play it {SERIES} times</button>
        </div>
      </section>
      <Notice error={error} />
      {shown.series && <Series series={shown.series} />}
      {shown.game && (
        <>
          <section className="card">
            <LineScore result={shown.game} teams={shown.game.teams} />
            <p className="quiet">
              {words(shown.game.engine)} engine · {shown.game.possessions} possessions each{shown.game.neutral_site && " · neutral site"}
            </p>
          </section>
          <BoxScore result={shown.game} teams={shown.game.teams} />
        </>
      )}
    </>
  );
}
