import { useState } from "react";
import { Link } from "react-router-dom";

export default function Teams({ league }) {
  const [search, setSearch] = useState("");
  const [conference, setConference] = useState("");
  const conferences = Object.fromEntries(league.conferences.map((c) => [c.id, c.name]));
  const wanted = search.trim().toLowerCase();
  const teams = league.teams
    .map((t, i) => ({ ...t, rank: i + 1 }))
    .filter((t) => (!conference || t.conference === conference) && `${t.name} ${t.mascot} ${t.abbreviation}`.toLowerCase().includes(wanted));
  return (
    <>
      <h1>Teams</h1>
      <p className="quiet">{league.league.short_name}, {league.season}. Overall is the average of a team&apos;s best nine players.</p>
      <div className="row">
        <label className="field"><span>Search</span>
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <label className="field"><span>Conference</span>
          <select value={conference} onChange={(e) => setConference(e.target.value)}>
            <option value="">All conferences</option>
            {league.conferences.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
      </div>
      <section className="card scroll">
        <table className="teams">
          <thead><tr><th className="rank">#</th><th>Team</th><th>Conference</th><th>Overall</th></tr></thead>
          <tbody>
            {teams.map((t) => (
              <tr key={t.id}>
                <td className="rank">{t.rank}</td>
                <th scope="row"><i className="chip" style={{ background: t.colors[0] }} />
                  <Link to={`/teams/${t.id}`}>{t.name} {t.mascot}</Link></th>
                <td>{conferences[t.conference]}</td>
                <td>{t.overall.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!teams.length && <p className="quiet">No team matches.</p>}
      </section>
    </>
  );
}
