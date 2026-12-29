import { useEffect, useState } from "react";
import { height } from "../../format.js";

const COLUMNS = ["MIN", "PTS", "FG", "3PT", "FT", "REB", "AST", "STL", "BLK", "TOV", "PF"];

/** A team's players. With onSub, tick five of them to change who is on the floor. */
export function Bench({ team, busy, automatic, onSub, onAutomatic }) {
  const floor = team.players.filter((p) => p.on).map((p) => p.id);
  const floorKey = [...floor].sort().join();
  const [five, setFive] = useState(floor);
  // Start over whenever the five on the floor change
  useEffect(() => setFive(floorKey.split(",")), [floorKey]);
  const changed = five.some((id) => !floor.includes(id)) || five.length !== floor.length;
  const toggle = (id) => setFive((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));

  return (
    <section className="card">
      <div className="heading">
        <h2>{team.name}</h2>
        {onSub && (
          <>
            <label className="check">
              <input type="checkbox" checked={automatic} disabled={busy} onChange={(e) => onAutomatic(e.target.checked)} />
              Automatic subs
            </label>
            <button type="button" disabled={busy || !changed || five.length !== 5} onClick={() => onSub(five)}>
              {changed && five.length !== 5 ? `${five.length} of 5 picked` : "Sub"}
            </button>
          </>
        )}
      </div>
      <div className="scroll">
        <table>
          <thead><tr>{onSub && <th className="tick">In</th>}<th>Player</th><th>Energy</th>{COLUMNS.map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>
            {team.players.map((p) => (
              <tr key={p.id} className={p.on ? "on" : p.out ? "out" : ""}>
                {onSub && (
                  <td className="tick">
                    <input type="checkbox" aria-label={`${p.name} in the game`} checked={five.includes(p.id)}
                      disabled={p.out && !five.includes(p.id)} onChange={() => toggle(p.id)} />
                  </td>
                )}
                <th scope="row">{p.name}<small> {p.pos}, {height(p.height_in)}{p.ovr !== undefined && `, ${Math.round(p.ovr)}`}{p.out && ", out of the game"}</small></th>
                <td>{p.energy}%</td>
                {COLUMNS.map((c) => <td key={c}>{p[c]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
