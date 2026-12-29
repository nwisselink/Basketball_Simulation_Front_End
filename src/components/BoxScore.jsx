import { firstLast, percent } from "../format.js";

const COLUMNS = ["MIN", "PTS", "FG", "3PT", "FT", "REB", "AST", "STL", "BLK", "TOV", "PF"];
const cells = (s) => [Math.round(s.MIN), s.PTS, `${s.FGM}-${s.FGA}`, `${s["3PM"]}-${s["3PA"]}`, `${s.FTM}-${s.FTA}`,
  s.REB, s.AST, s.STL, s.BLK, s.TOV, s.FOULS];
const COMPARED = [
  ["Field goals", (s) => `${s.FGM}-${s.FGA} (${percent(s.FGM, s.FGA)})`],
  ["Threes", (s) => `${s["3PM"]}-${s["3PA"]} (${percent(s["3PM"], s["3PA"])})`],
  ["Free throws", (s) => `${s.FTM}-${s.FTA} (${percent(s.FTM, s.FTA)})`],
  ["Rebounds", (s) => s.REB], ["Offensive rebounds", (s) => s.OREB], ["Assists", (s) => s.AST],
  ["Steals", (s) => s.STL], ["Blocks", (s) => s.BLK], ["Turnovers", (s) => s.TOV], ["Fouls", (s) => s.FOULS],
  ["Flagrants", (s) => s.FLAGRANT],
];

export function LineScore({ result, teams }) {
  const names = result.periods.map((_, i) => (i < 2 ? ["1st", "2nd"][i] : i === 2 ? "OT" : `${i - 1}OT`));
  return (
    <div className="scroll">
      <table className="line-score">
        <thead><tr><th>Final</th>{names.map((n) => <th key={n}>{n}</th>)}<th>Total</th></tr></thead>
        <tbody>
          {["away", "home"].map((side) => (
            <tr key={side} className={result.winner === teams[side].id ? "won" : ""}>
              <th scope="row"><i className="chip" style={{ background: teams[side].colors[0] }} />{teams[side].name}</th>
              {result.periods.map((p) => <td key={p.period}>{p[side]}</td>)}
              <td><b>{result.final[side]}</b></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TeamBox({ team, rows, totals }) {
  return (
    <section className="card">
      <h3><i className="chip" style={{ background: team.colors[0] }} />{team.name}</h3>
      <div className="scroll">
        <table>
          <thead><tr><th>Player</th>{COLUMNS.map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>
            {rows.filter((r) => r.MIN > 0).sort((a, b) => b.MIN - a.MIN).map((r) => (
              <tr key={r.player_id}>
                <th scope="row">{firstLast(r.name)}{r.FLAGRANT > 0 && <small> flagrant foul</small>}</th>
                {cells(r).map((v, i) => <td key={COLUMNS[i]}>{v}</td>)}
              </tr>
            ))}
          </tbody>
          <tfoot><tr><th scope="row">Total</th>{cells(totals).map((v, i) => <td key={COLUMNS[i]}>{v}</td>)}</tr></tfoot>
        </table>
      </div>
    </section>
  );
}

export function BoxScore({ result, teams }) {
  return (
    <>
      {["away", "home"].map((s) => (
        <TeamBox key={s} team={teams[s]} rows={result.box_score[s]} totals={result.team_stats[s]} />
      ))}
      <section className="card">
        <h3>Team stats</h3>
        <div className="scroll">
          <table className="compare">
            <thead><tr><th>Stat</th><th>{teams.away.name}</th><th>{teams.home.name}</th></tr></thead>
            <tbody>
              {COMPARED.map(([label, value]) => (
                <tr key={label}>
                  <th scope="row">{label}</th><td>{value(result.team_stats.away)}</td><td>{value(result.team_stats.home)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
