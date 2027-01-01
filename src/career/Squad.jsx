// The roster as a picture: the starting five on the floor, everybody's minutes, and a card of who is picked.
import { useState } from "react";
import { Card, Stepper } from "../components/ui.jsx";
import { height, number, RATINGS } from "../format.js";
import { textOn } from "./colors.js";
import { useCareer } from "./context.jsx";

const MINUTES = 200; // in a game, for the whole team
const SPOTS = [[260, 90], [88, 165], [432, 165], [150, 325], [372, 325]]; // on the floor, from the smallest starter to the tallest
const round = (v) => Math.round(v * 10) / 10;
const short = (name) => (name.length > 14 ? `${name[0]}. ${name.split(" ").slice(1).join(" ")}` : name);

/** In units of 100 by 110. */
function Shirt({ number: digits, color }) {
  return (
    <>
      <path className="shirt" d="M24 4h13q13 22 26 0h13q-1 25 17 35v67H7V39Q25 29 24 4Z" fill={color} />
      <text className="digits" x="50" y="83" fill={textOn(color)}>{digits}</text>
    </>
  );
}

/** What is changed but not applied yet: minutes {id: minutes}, starters [ids] or null. */
export function useRotation(players) {
  const { act } = useCareer();
  const [draft, setDraft] = useState({ minutes: {}, starters: null });
  const saved = Object.fromEntries(players.map((p) => [p.id, round(p.minutes_target)]));
  const minutes = { ...saved, ...draft.minutes };
  const starters = draft.starters ?? players.filter((p) => p.starter).map((p) => p.id);
  async function save(body) {
    if (await act("PUT", "rotation", body)) setDraft({ minutes: {}, starters: null });
  }
  return {
    minutes, starters, changed: draft.starters !== null || Object.keys(draft.minutes).length > 0,
    total: round(Object.values(minutes).reduce((a, b) => a + b, 0)),
    give: (id, value) => setDraft((d) => {
      const { [id]: _, ...others } = d.minutes;
      return { ...d, minutes: value === saved[id] ? others : { ...others, [id]: value } };
    }),
    swap: (out, come) => setDraft((d) => ({ ...d, starters: starters.map((id) => (id === out ? come : id)) })),
    undo: () => setDraft({ minutes: {}, starters: null }),
    apply: () => save({ minutes, starters }),
    automatic: () => save({}),
  };
}

export function Squad({ players, rotation }) {
  const { shell } = useCareer();
  const { minutes, starters } = rotation;
  const [picked, setPicked] = useState(null);
  const color = shell.team.colors[0];
  const five = players.filter((p) => starters.includes(p.id)).sort((a, b) => a.height_in - b.height_in);
  const player = players.find((p) => p.id === picked) ?? [...players].sort((a, b) => b.PPG - a.PPG)[0];
  // By what is saved, so nobody moves away from under the buttons
  const list = [...players].sort((a, b) => b.starter - a.starter || b.minutes_target - a.minutes_target);
  const share = Object.values(minutes).filter((m) => m > 0).length;
  return (
    <>
      <div className="squad">
        <svg className="home-floor" viewBox="0 0 520 490" role="group" aria-label="Your starting five">
          <rect className="maple" width="520" height="490" />
          {Array.from({ length: 13 }, (_, i) => <rect key={i} className="board" x={i * 40} width="20" height="490" />)}
          <g className="paint">
            <rect x="200" y="290" width="120" height="190" fill={color} />
            <path d="M200 290a60 60 0 0 1 120 0M43 480V382A222 222 0 0 1 477 382V480M200 10a60 60 0 0 0 120 0M230 440h60" />
            <rect x="10" y="10" width="500" height="470" />
          </g>
          <circle className="rim" cx="260" cy="427" r="9" />
          {five.map((p, i) => {
            const [x, y] = SPOTS[i];
            return (
              <g key={p.id} className={p === player ? "starter on" : "starter"} tabIndex="0" role="button" aria-pressed={p === player}
                aria-label={`${p.name}, ${p.position}, ${minutes[p.id]} minutes`} onClick={() => setPicked(p.id)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPicked(p.id); } }}>
                <rect className="ring" x={x - 42} y={y - 50} width="84" height="90" />
                <g transform={`translate(${x - 36} ${y - 45}) scale(.72)`}><Shirt number={p.jersey} color={color} /></g>
                <rect className="plate" x={x - 68} y={y + 43} width="136" height="42" />
                <text x={x} y={y + 61} fontSize="18">{short(p.name)}</text>
                <text x={x} y={y + 79} fontSize="15">{p.position}, {minutes[p.id]} min</text>
              </g>
            );
          })}
        </svg>
        <PlayerCard key={player.id} p={player} color={color} five={five} starts={starters.includes(player.id)} onSwap={(out) => rotation.swap(out, player.id)} />
      </div>
      <Card title="Minutes" actions={<span className={rotation.total === MINUTES ? "quiet" : "bad"}>{rotation.total} of {MINUTES}</span>}>
        <p className="quiet">Other totals are scaled to {MINUTES}. Players without minutes only play if others foul out or tire.</p>
        <ul className="minutes">
          {list.map((p) => (
            <li key={p.id} className={p === player ? "on" : ""}>
              <span className="digits">{p.jersey}</span>
              <button type="button" className="who" onClick={() => setPicked(p.id)}>{p.name} <small>{p.position}{starters.includes(p.id) && ", starter"}</small></button>
              <i className="track" aria-hidden="true"><b style={{ width: `${Math.min(100, minutes[p.id] * 2.5)}%` }} /></i>
              <Stepper label={`Minutes for ${p.name}`} value={minutes[p.id]} max={40} onChange={(v) => rotation.give(p.id, v)} />
            </li>
          ))}
        </ul>
        <div className="row bar">
          <button type="button" className="main" disabled={!rotation.changed || share < 5} onClick={rotation.apply}>Apply rotation</button>
          {rotation.changed && <button type="button" onClick={rotation.undo}>Undo changes</button>}
          <button type="button" onClick={rotation.automatic}>Reset to automatic rotation</button>
          {share < 5 && <span className="bad">Give minutes to at least 5 players.</span>}
        </div>
      </Card>
    </>
  );
}

function PlayerCard({ p, color, five, starts, onSwap }) {
  const [out, setOut] = useState(five.at(-1)?.id);
  const facts = [["OVR", p.ovr, 0], ["POT", p.potential, 0], ["points", p.PPG, 1], ["rebounds", p.RPG, 1], ["assists", p.APG, 1]];
  const rated = RATINGS.filter(([key]) => key in p);
  const about = [p.position, height(p.height_in), `${p.weight_lb} lb`, p.class, p.transfer_from && `from ${p.transfer_from}`].filter(Boolean).join(", ");
  return (
    <section className="card player-card" aria-live="polite">
      <div className="top-line">
        <svg viewBox="0 0 100 110" aria-hidden="true"><Shirt number={p.jersey} color={color} /></svg>
        <div>
          <h2>{p.name}</h2>
          <p className="quiet">{about}</p>
          <div className="facts">{facts.filter(([, v]) => v !== undefined).map(([label, v, digits]) => <span key={label}><strong>{number(v, digits)}</strong>{label}</span>)}</div>
        </div>
      </div>
      {p.honors && <p>{p.honors}</p>}
      {rated.length > 0 && (
        <ul className="rated">
          {rated.map(([key, label]) => <li key={key}><span>{label}</span><i className="track" aria-hidden="true"><b style={{ width: `${p[key]}%` }} /></i><b>{number(p[key])}</b></li>)}
        </ul>
      )}
      {starts ? <p className="quiet">In the starting five.</p> : (
        <div className="ask">
          <label>Start in place of{" "}
            <select value={out} onChange={(e) => setOut(e.target.value)}>{five.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
          </label>
          <button type="button" onClick={() => onSwap(five.some((x) => x.id === out) ? out : five.at(-1).id)}>Swap</button>
        </div>
      )}
    </section>
  );
}
