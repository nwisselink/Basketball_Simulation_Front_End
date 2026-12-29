// Drawing a defense: where the five stand, what each of them does, and how they move with the ball. As in engine/looks.py.
import { useEffect, useState } from "react";
import { call } from "../api.js";
import { HalfCourt } from "../components/Court.jsx";
import { Notice } from "../components/Notice.jsx";
import { Card, Check, Select, Table } from "../components/ui.jsx";
import { signed } from "../format.js";
import { useCareer } from "./context.jsx";
import { Handle, point } from "./PlayCourt.jsx";

// The other team, smallest to biggest, spread out with the ball at the top
const FOES = [[0, 27], [20, 16], [-20, 16], [-22, 1], [8, 5]];
const BALL_AT = [["Top", 0], ["Right wing", 1], ["Left wing", 2], ["Left corner", 3], ["Post", 4]];
const MEN = ["1 (smallest)", "2", "3", "4", "5 (biggest)"];
const JOB_NAMES = { man: "Man to man", deny: "Deny the pass", help: "Help in the lane", zone: "Zone", trap: "Trap the ball" };
const SHOTS = { drive: "Drives", pullup: "Pull-ups", roll: "The roll man", pop: "Pick and pop", spot: "Outside shots", cut: "Cuts to the rim", post: "Post moves" };
export const NEW_DEFENSE = { name: "", spots: [[0, 22], [12, 15], [-12, 15], [-12, 6], [5, 9]], jobs: ["man", "man", "man", "man", "man"], ball: "Normal", pick: "Drop", press: false };
const BACK = 0.6; // where a press falls back to

const zoned = (jobs) => {
  const n = (j) => jobs.filter((x) => x === j).length;
  return n("zone") >= 3 || (n("zone") >= 2 && n("zone") + n("trap") >= 4);
};
const toward = (a, b, feet) => {
  const far = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const t = far ? Math.min(1, feet / far) : 0;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
};
const mix = (man, ball, sag) => {
  const away = Math.min(1, Math.hypot(man[0] - ball[0], man[1] - ball[1]) / 40);
  const rim = sag * (0.08 + 0.34 * away);
  const near = 0.1 + 0.12 * away;
  return [man[0] * (1 - rim - near) + ball[0] * near, man[1] * (1 - rim - near) + ball[1] * near];
};

/** Where the five are when the man `holder` has the ball, and who is on it: [spots, defender]. */
function shifted({ spots, jobs, ball: close, press }, holder) {
  const ball = FOES[holder];
  const area = zoned(jobs);
  const at = jobs.map((job, i) => {
    if (job === "zone" || (job === "trap" && area)) return [spots[i][0] + 0.35 * ball[0], spots[i][1] * (press ? BACK : 1) + 0.12 * (ball[1] - 25)];
    if (job === "deny") return [FOES[i][0] * 0.82 + ball[0] * 0.18, FOES[i][1] * 0.82 + ball[1] * 0.18];
    return mix(FOES[i], ball, job === "help" ? 1.9 : 1);
  });
  jobs.forEach((job, i) => {
    if (job !== "trap" || (i === holder && !area)) return;
    const far = Math.hypot(...ball); // next to the man on the ball, on the side he comes from
    const [ux, uy] = [ball[0] / far, ball[1] / far];
    const side = (at[i][0] - ball[0]) * -uy + (at[i][1] - ball[1]) * ux >= 0 ? 1 : -1;
    at[i] = [ball[0] - ux * 2 - uy * 3.6 * side, ball[1] - uy * 2 + ux * 3.6 * side];
  });
  let on = holder;
  if (area) {
    const far = at.map((p, i) => (jobs[i] === "trap" ? 99 : Math.hypot(p[0] - ball[0], p[1] - ball[1])));
    on = far.indexOf(Math.min(...far));
  }
  at[on] = toward(ball, [0, 0], { Tight: 2.5, Loose: 5.5 }[close] ?? 3.5);
  return [at, on];
}

function Sign({ job, at, man, ball }) {
  const [a, b] = [point(at), point(job === "trap" ? ball : man)];
  if (job === "zone") {
    const [x, y] = a;
    return <ellipse className="area" cx={x} cy={y} rx="62" ry="50" />;
  }
  const far = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (far < 34) return null;
  const [ux, uy] = [(b[0] - a[0]) / far, (b[1] - a[1]) / far];
  const end = [b[0] - ux * 17, b[1] - uy * 17];
  const turn = (Math.atan2(uy, ux) * 180) / Math.PI;
  return (
    <g className={`sketch guard ${job}`}>
      <path d={`M${a}L${end}`} />
      {job !== "man" && job !== "help" && <path className="end" d={job === "deny" ? "M0 -10V10" : "M-9 -6L1 0L-9 6"} transform={`translate(${end}) rotate(${turn})`} />}
    </g>
  );
}

/** onChange(design): a defender was dragged. Without it the defense is only shown. */
export function DefenseCourt({ design, onChange }) {
  const [holder, setHolder] = useState(0);
  const [spots, on] = holder ? shifted(design, holder) : [design.spots, null];
  const zone = zoned(design.jobs);
  const ball = point(FOES[holder]);
  return (
    <div className="play-court">
      <HalfCourt label={`${design.name || "The defense"}, drawn on the half court. Blue: your defenders. Orange: the other team.`}>
        {design.jobs.map((job, i) => {
          const sign = job === "trap" && zone && !holder ? "zone" : job;
          return i !== on && <Sign key={i} job={sign} at={spots[i]} man={FOES[i]} ball={FOES[holder]} />;
        })}
        {FOES.map((at, i) => <g key={i} className="foe" transform={`translate(${point(at)})`}><circle r="11" /></g>)}
        <circle className="ball" cx={ball[0] + 11} cy={ball[1] - 11} r="6.5" />
        {spots.map((at, i) => {
          const look = <><circle r="15" /><text y="5.5" textAnchor="middle">{i + 1}</text></>;
          return holder || !onChange ? <g key={i} className="man" transform={`translate(${point(at)})`}>{look}</g> : (
            <Handle key={i} at={at} label={`Defender ${i + 1}`} className="man" onMove={(to) => onChange({ spots: design.spots.map((x, j) => (j === i ? to : x)) })}>{look}</Handle>);
        })}
      </HalfCourt>
      <div className="ball-at">
        <label><span>Ball</span>
          <select value={holder} onChange={(e) => setHolder(Number(e.target.value))}>{BALL_AT.map(([name, i]) => <option key={name} value={i}>{name}</option>)}</select></label>
      </div>
    </div>
  );
}

export function DefenseDesigner({ d, start, replaces, onClose }) {
  const { act, job } = useCareer();
  const [design, setDesign] = useState(start);
  const [check, setCheck] = useState({}); // {report} or {error}
  const [tried, setTried] = useState(null);
  const [sure, setSure] = useState(false);
  const text = JSON.stringify({ ...design, name: "A defense" });

  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      call("POST", "/defenses/check", { design: JSON.parse(text) }).then((report) => current && setCheck({ report }), (e) => current && setCheck({ error: e.message }));
    }, 250);
    return () => { current = false; clearTimeout(timer); };
  }, [text]);

  const change = (x) => { setDesign((now) => ({ ...now, ...x })); setTried(null); };
  const changed = JSON.stringify(design) !== JSON.stringify(start);
  async function save(as) {
    if (await act("POST", "defenses", { design, replaces: as })) onClose();
  }
  const ready = design.name.trim() && !check.error && !d.locked;
  return (
    <>
      <div className="row controls">
        <button type="button" onClick={() => (changed && !sure ? setSure(true) : onClose())}>{sure ? "Press again to leave without saving" : "← Playbook"}</button>
        <button type="button" className="main" disabled={!ready || (replaces && !changed)} onClick={() => save(replaces ?? null)}>Save defense</button>
        {replaces && design.name !== replaces && <button type="button" disabled={!ready} onClick={() => save(null)}>Save as a new defense</button>}
        {replaces && <button type="button" disabled={d.locked} onClick={async () => { if (await act("DELETE", `defenses/${encodeURIComponent(replaces)}`)) onClose(); }}>Delete</button>}
      </div>
      <div className="designer">
        <Card>
          <DefenseCourt design={design} onChange={change} />
          <p className="quiet">Drag your defenders to where they stand with the ball at the top. Move the ball to see how they shift. In a zone the places count: whoever is far from
            everybody gets open shots. Men who guard a man go where he goes.</p>
        </Card>
        <div>
          <Card>
            <label className="field"><span>Name</span>
              <input type="text" value={design.name} maxLength={d.most.name} placeholder="Wing trap" onChange={(e) => change({ name: e.target.value })} /></label>
            <h3>What each of them does</h3>
            <div className="jobs">
              {design.jobs.map((now, i) => (
                <div key={i}><span>Defender {MEN[i]}</span>
                  <Select bare label={`Job of defender ${i + 1}`} value={now} options={Object.keys(d.jobs).map((j) => [j, JOB_NAMES[j]])} onChange={(v) => change({ jobs: design.jobs.map((x, j) => (j === i ? v : x)) })} />
                  <small>{d.jobs[now]}</small></div>
              ))}
            </div>
            <h3>Together</h3>
            <Select label="On the ball" value={design.ball} options={Object.keys(d.ball)} hint={d.ball[design.ball]} onChange={(ball) => change({ ball })} />
            <Select label="Guarding the pick" value={design.pick} options={Object.keys(d.picks)} disabled={zoned(design.jobs)} hint={zoned(design.jobs) ? "A zone just passes the screen on." : d.picks[design.pick]} onChange={(pick) => change({ pick })} />
            <Check label="Pick them up full court" value={design.press} onChange={(press) => change({ press })} />
          </Card>
          <Notice error={check.error} />
          {check.report && <Report r={check.report} />}
        </div>
      </div>
      <Card title="Practice it">
        <button type="button" disabled={!!check.error || d.locked}
          onClick={async () => setTried(await job("defenses/practice", { design: { ...design, name: design.name.trim() || "New defense" } }, { quiet: true }))}>Run every offense against it</button>
        {tried?.rows && (
          <>
            <Table rows={tried.rows} id="defense" columns={[["defense", "They run", { left: true }], ["points", "Points allowed per 100", { digits: 0 }], ["error", "± error", { digits: 0 }], ["count", "Times"]]} />
            <p className="quiet">Your own players on both sides, on a neutral floor. The last row is what happens when you play nothing else all game. A difference smaller than the errors
              doesn't mean much.</p>
          </>
        )}
      </Card>
    </>
  );
}

const share = (v) => `${signed(Math.round(100 * (v - 1)), 0)}%`;

function Report({ r }) {
  const facts = [["They turn it over", r.turnover, true], ["Your defensive rebounds", r.rebounds, true], ["Work for your legs", r.legs, false]].filter(([, v]) => Math.abs(v - 1) >= 0.02);
  const sorted = [...r.shots].sort((a, b) => b.space - a.space);
  return (
    <Card title="What it gives you">
      <Table rows={sorted} id="action" columns={[["action", "Their shots", { left: true, show: (v) => SHOTS[v] }], ["often", "How often", { show: (v) => (Math.abs(v - 1) < 0.005 ? "As usual" : share(v)) }],
        ["space", "Space, feet", { show: (v) => (v ? signed(v) : "As usual") }]]} />
      {facts.length > 0 && <ul>{facts.map(([name, v]) => <li key={name}>{name}: <b>{share(v)}</b></li>)}</ul>}
      {r.break > 0 && <p>{Math.round(100 * r.break)}% of their trips turn into a fast break behind your press.</p>}
      {r.notes.map((n) => <p key={n} className="callout">{n}</p>)}
      <p>Offenses learn it <b>{r.wear <= 0.5 ? "slowly" : r.wear <= 0.75 ? "at a normal pace" : "quickly, so mix it with others"}</b>.</p>
      {r.plays.length > 0 && <><b>Against the standard offenses</b><ul>{r.plays.map((p) => <li key={p.play}>{p.play} <b>{signed(p.space)} ft</b> of space for them</li>)}</ul></>}
      {r.reads.length > 0 && <><b>Against what a play does</b><ul>{r.reads.map((p) => <li key={p.how}>{p.how} <b>{signed(p.space)} ft</b> of space for them</li>)}</ul></>}
    </Card>
  );
}
