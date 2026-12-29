import { Link, useParams } from "react-router-dom";
import { api, useLoad } from "../api.js";
import { Notice } from "../components/Notice.jsx";
import { height, RATINGS } from "../format.js";

export default function Team() {
  const { id } = useParams();
  const { data: team, error } = useLoad(() => api.team(id), id);
  if (!team) return error ? <Notice error={error} /> : <p className="quiet">Loading…</p>;
  return (
    <>
      <p><Link to="/teams">All teams</Link></p>
      <h1 className="team-title" style={{ "--team": team.colors[0] }}>{team.name} {team.mascot}</h1>
      <p className="quiet">{team.conference_name} · Overall {team.overall.toFixed(1)}</p>
      <div className="row">
        <Link className="button main" to={`/live?home=${team.id}`}>Coach a game</Link>
        <Link className="button" to={`/simulate?home=${team.id}`}>Simulate a game</Link>
      </div>
      <section className="card scroll">
        <table>
          <thead>
            <tr><th>Player</th><th>Pos</th><th>Class</th><th>Height</th><th>Weight</th><th>Min</th><th>Overall</th><th>Potential</th>
              {RATINGS.map(([k, label]) => <th key={k}>{label}</th>)}</tr>
          </thead>
          <tbody>
            {team.players.map((p) => (
              <tr key={p.id}>
                <th scope="row">{p.name}</th><td>{p.position}</td><td>{p.class}</td><td>{height(p.height_in)}</td><td>{p.weight_lb}</td>
                <td>{Math.round(p.minutes)}</td><td><b>{Math.round(p.overall)}</b></td>
                <td>{p.potential == null ? "–" : Math.round(p.potential)}</td>
                {RATINGS.map(([k]) => <td key={k}>{Math.round(p.ratings[k])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
