import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

export const ENGINES = {
  simple: "Shots and turnovers from ratings. Fastest.",
  intermediate: "Every possession is a play against a defense.",
  advanced: "Follows the ball pass by pass.",
};

/** The two teams, the site and the engine. ?home=<team id> in the address picks the home team. */
export function useMatchup(league) {
  const [params] = useSearchParams();
  const best = league.teams.map((t) => t.id);
  const wanted = best.includes(params.get("home")) ? params.get("home") : best[0];
  const [matchup, setMatchup] = useState({
    home: wanted, away: best.find((id) => id !== wanted), neutral: false, engine: "advanced",
  });
  return [matchup, (changes) => setMatchup((m) => ({ ...m, ...changes }))];
}

function TeamSelect({ label, league, value, other, onChange }) {
  const groups = useMemo(() => league.conferences.map((c) => ({
    ...c, teams: league.teams.filter((t) => t.conference === c.id).sort((a, b) => a.name.localeCompare(b.name)),
  })), [league]);
  const team = league.teams.find((t) => t.id === value);
  return (
    <label className="field team-select" style={{ "--team": team.colors[0] }}>
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {groups.map((g) => (
          <optgroup key={g.id} label={g.name}>
            {g.teams.map((t) => (
              <option key={t.id} value={t.id} disabled={t.id === other}>{t.name} ({t.overall})</option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}

export function MatchupFields({ league, matchup, change }) {
  return (
    <>
      <div className="row matchup">
        <TeamSelect label="Away" league={league} value={matchup.away} other={matchup.home} onChange={(away) => change({ away })} />
        <button type="button" className="plain" onClick={() => change({ home: matchup.away, away: matchup.home })}>Swap</button>
        <TeamSelect label="Home" league={league} value={matchup.home} other={matchup.away} onChange={(home) => change({ home })} />
      </div>
      <div className="row">
        <label className="field">
          <span>Engine</span>
          <select value={matchup.engine} onChange={(e) => change({ engine: e.target.value })}>
            {Object.keys(ENGINES).map((e) => <option key={e} value={e}>{e[0].toUpperCase() + e.slice(1)}</option>)}
          </select>
          <small>{ENGINES[matchup.engine]}</small>
        </label>
        <label className="check">
          <input type="checkbox" checked={matchup.neutral} onChange={(e) => change({ neutral: e.target.checked })} />
          Neutral site
        </label>
      </div>
    </>
  );
}
