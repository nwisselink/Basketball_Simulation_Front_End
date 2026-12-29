import { height, playerTag } from "../format.js";
import { Select } from "./ui.jsx";

const PLAIN = { attention: "Normal", coverage: "Team rule", defender: null };

/** plans without the ones that are just the usual, after one of them changed */
export function changePlan(plans, id, change) {
  const plan = { ...PLAIN, ...plans[id], ...change };
  const { [id]: _, ...others } = plans;
  return Object.keys(PLAIN).every((k) => plan[k] === PLAIN[k]) ? others : { ...others, [id]: plan };
}

export const byName = (players, nobody) => [[null, nobody], ...players.map((p) => [p.id, `${p.name} (${playerTag(p)})`])];

/** How each opponent is guarded. scouting: show what the scouts know about them. */
export function PlayerPlans({ players, ours, plans, playbook, busy, onChange, scouting }) {
  const defenders = byName(ours, "By size");
  const set = (id, change) => onChange(changePlan(plans, id, change));
  return (
    <>
      <div className="scroll">
        <table className="plans">
          <thead>
            <tr><th>Player</th><th>Attention</th><th>On ball screens</th><th>Defender</th>
              {scouting && <><th>Minutes</th><th>Points</th><th>Assists</th><th>3PA</th><th>3P%</th><th>Scouting</th></>}</tr>
          </thead>
          <tbody>
            {players.map((p) => {
              const plan = { ...PLAIN, ...plans[p.id] };
              return (
                <tr key={p.id}>
                  <th scope="row">{p.name}<small> {playerTag(p)}{scouting && p.ovr !== undefined && `, ${height(p.height_in)}`}</small></th>
                  <td><Select bare label={`Attention on ${p.name}`} value={plan.attention} disabled={busy}
                    options={Object.keys(playbook.attention)} onChange={(attention) => set(p.id, { attention })} /></td>
                  <td><Select bare label={`Screens for ${p.name}`} value={plan.coverage} disabled={busy}
                    options={playbook.player_coverages} onChange={(coverage) => set(p.id, { coverage })} /></td>
                  <td><Select bare label={`Defender on ${p.name}`} value={plan.defender} disabled={busy}
                    options={defenders} onChange={(defender) => set(p.id, { defender })} /></td>
                  {scouting && (
                    <><td>{Math.round(p.minutes)}</td><td>{p.PPG.toFixed(1)}</td><td>{p.APG.toFixed(1)}</td><td>{p["3PA"].toFixed(1)}</td>
                      <td>{p["3P%"] === null ? "–" : Math.round(p["3P%"])}</td><td>{p.scouting}</td></>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <ul className="quiet">
        {Object.entries(playbook.attention).filter(([k]) => k !== "Normal").map(([k, about]) => <li key={k}><b>{k}:</b> {about}</li>)}
        <li>You can double at most {playbook.max_doubles} players. Assigned defenders and pick coverages need a man or press defense.</li>
      </ul>
    </>
  );
}
