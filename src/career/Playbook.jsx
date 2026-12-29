import { useEffect, useState } from "react";
import { api, call, useLoad } from "../api.js";
import { CallSheetDraft } from "../components/CallSheet.jsx";
import { Notice } from "../components/Notice.jsx";
import { Card, Select, Table } from "../components/ui.jsx";
import { signed } from "../format.js";
import { Page, useCareer } from "./context.jsx";
import { DefenseCourt, DefenseDesigner, NEW_DEFENSE } from "./Defense.jsx";
import { PlayCourt, walk } from "./PlayCourt.jsx";

const PLAYERS = ["1 (has the ball)", "2 (smallest of the rest)", "3", "4", "5 (biggest)"];
const PLACES = [["At the rim", [1, 1.5]], ["Left corner", [-22, 1]], ["Right corner", [22, 1]], ["Left wing", [-19, 16]], ["Right wing", [19, 16]], ["Top", [0, 25]],
  ["Left elbow", [-7, 14]], ["Right elbow", [7, 14]]];
const THEN = { roll: "rolls", pop: "pops", slip: "slips it", read: "reads the defense", stay: "stays" };
const ADD = [["pass", "Pass"], ["pick", "Ball screen"], ["screen", "Off-ball screen"], ["cut", "Cut"], ["handoff", "Handoff"], ["post", "Post up"], ["drive", "Drive"]];
const ACTIONS = { drive: "drives", pullup: "pulls up", roll: "gets it on the roll", pop: "pops for a jumper", spot: "shoots from outside", cut: "gets it going to the rim", post: "scores in the post" };
const NEW = { name: "", spots: [[0, 27], [20, 15], [-20, 15], [-22, 1], [6, 19]], steps: [], first: null };

export default function Playbook() {
  return (
    <>
      <h1>Playbook</h1>
      <Page path="plays">{(d) => <Book d={d} />}</Page>
    </>
  );
}

const SETS = ["Horns", "High pick and roll", "Spanish pick and roll", "Motion", "Triangle", "Isolation", "Post up", "Against a zone"];

function Book({ d }) {
  const { act } = useCareer();
  const playbook = useLoad(api.playbook).data;
  const [open, setOpen] = useState(null); // {design, replaces, defense}
  const [side, setSide] = useState("offense");
  const advanced = d.calling === "advanced";
  if (open) return open.defense ? <DefenseDesigner key={open.key} d={d} start={open.design} replaces={open.replaces} onClose={() => setOpen(null)} />
    : <Designer key={open.key} d={d} start={open.design} replaces={open.replaces} onClose={() => setOpen(null)} />;
  const sheet = playbook && (
    <Card title="Call sheet">
      <p className="quiet">How often you call what, in every game without its own call sheet in the gameplan. The other team learns what it sees again and again:
        a play they expect gets worse shots and more turnovers, and a defense they expect gets picked apart. Mixing it up keeps it working. Two plays that start the
        same way and end differently help each other.</p>
      <CallSheetDraft key={JSON.stringify(d.sheet)} value={d.sheet} playbook={playbook} drawn={d.plays.map((p) => p.name)} defenses={d.defenses.map((p) => p.name)}
        only={advanced} disabled={d.locked} label="Save call sheet" onSave={(x) => act("PUT", "call-sheet", x)}>
        {advanced && <button type="button" disabled={d.locked} title="Replaces this call sheet. Your playbook keeps every play." onClick={() => act("POST", "call-sheet/staff")}>Let the assistants pick</button>}
      </CallSheetDraft>
    </Card>
  );
  const defense = side === "defense";
  return (
    <>
      {d.locked && <p className="callout">You're coaching a game. Plays and the call sheet can be changed again after it.</p>}
      {advanced && <p className="quiet">Everything your team runs comes from here. Your assistants picked what suits your roster. Change how often you call it, open a play to redraw it, or add others.</p>}
      {advanced && sheet}
      <div className="switch" role="group" aria-label="Plays or defenses">
        {[["offense", "Plays"], ["defense", "Defenses"]].map(([key, label]) => <button type="button" key={key} aria-pressed={side === key} onClick={() => setSide(key)}>{label}</button>)}
      </div>
      {defense ? <Shelf key="defense" d={d} kind="defenses" own={d.defenses} library={d.defense_library} group="group" groups={["Man to man", "Zone", "Mixed", "Press"]} start="Man to man"
        blank={NEW_DEFENSE} onOpen={(x) => setOpen({ ...x, defense: true })} />
        : <Shelf key="offense" d={d} kind="plays" own={d.plays} library={d.library} group="set" groups={SETS} start={SETS.includes(d.base) ? d.base : "Horns"} blank={NEW} onOpen={setOpen} />}
      {!advanced && sheet}
    </>
  );
}

/** What is in the playbook, and what can be added to it. kind: plays or defenses. */
function Shelf({ d, kind, own, library, group, groups, start, blank, onOpen }) {
  const { act } = useCareer();
  const [now, setNow] = useState(start);
  const what = kind === "plays" ? "play" : "defense";
  const names = own.map((p) => p.name);
  const full = own.length >= d.most[kind];
  const clean = ({ about, group: _, report, ...design }) => design; // eslint-disable-line no-unused-vars
  const called = d.sheet[kind === "plays" ? "calls" : "looks"];
  return (
    <>
      <Card title={`Your ${kind}`} actions={<button type="button" className="main" disabled={d.locked || full} onClick={() => onOpen({ key: "new", design: blank })}>Draw a new {what}</button>}>
        {!own.length && <p className="quiet">None yet. Draw one, or add some from the library below.</p>}
        <div className="plays-grid">
          {own.map((p) => (
            <div key={p.name}>
              <b>{p.name}{called[p.name] && <span className="tag">on the call sheet</span>}</b>
              {kind === "plays" ? <PlayCourt design={p} /> : <DefenseCourt design={p} />}
              <button type="button" disabled={d.locked} onClick={() => onOpen({ key: p.name, design: clean(p), replaces: p.name })}>Open</button>
            </div>
          ))}
        </div>
      </Card>
      <Card title="Library">
        <div className="switch" role="group" aria-label="Kind">
          {groups.map((g) => <button type="button" key={g} aria-pressed={g === now} onClick={() => setNow(g)}>{g}{g === d.base && kind === "plays" && <small> suits your team</small>}</button>)}
        </div>
        <div className="plays-grid">
          {library.filter((p) => p[group] === now).map((p) => (
            <div key={p.name}>
              <b>{p.name}</b>
              {kind === "plays" ? <PlayCourt design={p} /> : <DefenseCourt design={p} />}
              <small>{p.about}</small>
              <div className="row-buttons">
                <button type="button" disabled={d.locked || full || names.includes(p.name)} onClick={() => act("POST", kind, { design: clean(p) })}>{names.includes(p.name) ? "In your playbook" : "Add"}</button>
                <button type="button" disabled={d.locked || full} onClick={() => onOpen({ key: p.name, design: { ...clean(p), name: names.includes(p.name) ? `${p.name} 2` : p.name } })}>Change it first</button>
              </div>
            </div>
          ))}
        </div>
        {full && <p className="quiet">Your playbook is full: {d.most[kind]} {kind}. Delete one to add another.</p>}
      </Card>
    </>
  );
}

/** A new step that makes sense where the play is now. */
function step(kind, design) {
  const before = walk(design);
  const ball = before.at(-1)?.ball ?? 0;
  const others = [4, 1, 2, 3, 0].filter((i) => i !== ball);
  if (kind === "pass" || kind === "handoff") return { do: kind, to: others[kind === "pass" ? 0 : 1] };
  if (kind === "pick") return { do: kind, by: others[0], then: "roll" };
  if (kind === "screen") return { do: kind, by: others[0], for: others[1], at: [18, 17], then: "stay" };
  if (kind === "cut") return { do: kind, by: others[1], at: [1, 1.5] };
  if (kind === "drive") return { do: kind };
  return { do: kind, by: others[0] };
}

function Designer({ d, start, replaces, onClose }) {
  const { act, job } = useCareer();
  const [design, setDesign] = useState(start);
  const [picked, setPicked] = useState(null);
  const [check, setCheck] = useState({}); // {report} or {error}
  const [tried, setTried] = useState(null);
  const [sure, setSure] = useState(false);
  const text = JSON.stringify({ ...design, name: "A play" });

  useEffect(() => { // what the engine says about it, a moment after the last change
    let current = true;
    const steps = JSON.parse(text).steps.length;
    const timer = setTimeout(() => {
      if (!steps) { setCheck({}); return; }
      call("POST", "/plays/check", { design: JSON.parse(text) }).then((report) => current && setCheck({ report }), (e) => current && setCheck({ error: e.message }));
    }, 250);
    return () => { current = false; clearTimeout(timer); };
  }, [text]);

  const change = (x) => { setDesign((now) => ({ ...now, ...x })); setTried(null); };
  const setStep = (n, x) => change({ steps: design.steps.map((s, i) => (i === n ? { ...s, ...x } : s)) });
  function reorder(steps, first) { change({ steps, first }); setPicked(null); }
  const swap = (n, m) => {
    const steps = [...design.steps];
    [steps[n], steps[m]] = [steps[m], steps[n]];
    reorder(steps, design.first === n ? m : design.first === m ? n : design.first);
  };
  const remove = (n) => reorder(design.steps.filter((_, i) => i !== n), design.first === n ? null : design.first > n ? design.first - 1 : design.first);
  const changed = JSON.stringify(design) !== JSON.stringify(start);
  async function save(as) {
    if (await act("POST", "plays", { design, replaces: as })) onClose();
  }
  const ready = design.name.trim() && design.steps.length > 0 && !check.error && !d.locked;
  return (
    <>
      <div className="row controls">
        <button type="button" onClick={() => (changed && !sure ? setSure(true) : onClose())}>{sure ? "Press again to leave without saving" : "← Playbook"}</button>
        <button type="button" className="main" disabled={!ready || (replaces && !changed)} onClick={() => save(replaces ?? null)}>Save play</button>
        {replaces && design.name !== replaces && <button type="button" disabled={!ready} onClick={() => save(null)}>Save as a new play</button>}
        {replaces && <button type="button" disabled={d.locked} onClick={async () => { if (await act("DELETE", `plays/${encodeURIComponent(replaces)}`)) onClose(); }}>Delete</button>}
      </div>
      <div className="designer">
        <Card>
          <PlayCourt design={design} picked={picked} onPick={setPicked} onChange={change} />
          <p className="quiet">Drag the players to where they start, and the diamonds to where a move ends. Solid lines are moves, dashed ones passes, a bar is a screen.</p>
        </Card>
        <div>
          <Card>
            <label className="field"><span>Name</span>
              <input type="text" value={design.name} maxLength={d.most.name} placeholder="Elbow slip" onChange={(e) => change({ name: e.target.value })} /></label>
            <h3>Steps</h3>
            {!design.steps.length && <p className="quiet">Player 1 has the ball. Add what happens first.</p>}
            <ol className="steps">
              {design.steps.map((s, n) => (
                <li key={n} className={picked === n ? "picked" : ""} onFocus={() => setPicked(n)} onPointerDown={() => setPicked(n)}>
                  <Step s={s} d={d} onChange={(x) => setStep(n, x)} />
                  <div className="step-tools">
                    <label className="check"><input type="radio" name="first" checked={design.first === n} onClick={() => design.first === n && change({ first: null })}
                      onChange={() => change({ first: n })} />Look for this shot first</label>
                    <button type="button" aria-label={`Move step ${n + 1} up`} disabled={!n} onClick={() => swap(n, n - 1)}>↑</button>
                    <button type="button" aria-label={`Move step ${n + 1} down`} disabled={n === design.steps.length - 1} onClick={() => swap(n, n + 1)}>↓</button>
                    <button type="button" aria-label={`Remove step ${n + 1}`} onClick={() => remove(n)}>✕</button>
                  </div>
                </li>
              ))}
            </ol>
            <div className="add">
              {ADD.map(([kind, label]) => (
                <button type="button" key={kind} disabled={design.steps.length >= d.most.steps}
                  onClick={() => { setPicked(design.steps.length); change({ steps: [...design.steps, step(kind, design)] }); }}>+ {label}</button>
              ))}
            </div>
          </Card>
          <Notice error={check.error} />
          {check.report && design.steps.length > 0 && <Report r={check.report} />}
        </div>
      </div>
      {design.steps.length > 0 && (
        <Card title="Practice it">
          <button type="button" disabled={!!check.error || d.locked}
            onClick={async () => setTried(await job("plays/practice", { design: { ...design, name: design.name.trim() || "New play" } }, { quiet: true }))}>Run it against every defense</button>
          {tried?.rows && (
            <>
              <Table rows={tried.rows} id="defense" columns={[["defense", "Against", { left: true }], ["points", "Points per 100", { digits: 0 }], ["error", "± error", { digits: 0 }],
                ["count", "Times run"]]} />
              <p className="quiet">Your own players on both sides, on a neutral floor. The last row is what happens when you call nothing else all game. A difference smaller than the errors
                doesn't mean much.</p>
            </>
          )}
        </Card>
      )}
    </>
  );
}

function Step({ s, d, onChange }) {
  const who = (key, label) => <Select bare label={label} value={s[key]} options={PLAYERS.map((p, i) => [i, `Player ${p}`])} onChange={(v) => onChange({ [key]: v })} />;
  const where = (
    <Select bare label="Where to" value={PLACES.find(([, at]) => at[0] === s.at?.[0] && at[1] === s.at?.[1])?.[0] ?? "drawn"} options={[["drawn", "the spot on the court"], ...PLACES.map(([p]) => p)]}
      onChange={(v) => v !== "drawn" && onChange({ at: PLACES.find(([p]) => p === v)[1] })} />
  );
  const then = (texts) => (
    <><Select bare label="And then the screener" value={s.then} options={Object.keys(texts).map((k) => [k, THEN[k]])} onChange={(v) => onChange({ then: v })} /><small>{texts[s.then]}</small></>
  );
  if (s.do === "pass") return <div className="step">Pass to {who("to", "To")}</div>;
  if (s.do === "handoff") return <div className="step">Hand it off to {who("to", "To")}</div>;
  if (s.do === "pick") return <div className="step">{who("by", "Screener")} screens for the ball, then {then(d.then)}</div>;
  if (s.do === "screen") return <div className="step">{who("by", "Screener")} screens for {who("for", "For")} who comes off it to {where} and the screener {then(d.off_ball_then)}</div>;
  if (s.do === "cut") return <div className="step">{who("by", "Cutter")} cuts to {where}</div>;
  if (s.do === "drive") return <div className="step">The man with the ball goes one on one<small>Pass right after it to kick it out to a shooter.</small></div>;
  return <div className="step">{who("by", "Player")} posts up</div>;
}

const learned = (wear) => (wear <= 0.75 ? "slowly: it can end in many ways" : wear <= 0.95 ? "at a normal pace" : "quickly: it always ends the same way. More options would help");

function Report({ r }) {
  const [good, bad] = [r.reads.filter((x) => x.space >= 0.4), r.reads.filter((x) => x.space <= -0.4)];
  const list = (rows) => rows.map((x) => (
    <li key={x.how + x.defense}>{x.how} against {{ Everything: "a team that switches everything", Never: "a team that never switches", Switch: "a switch", Blitz: "a blitz", Hedge: "a hedge", Drop: "a big who drops", Under: "a defender who goes under", "Like size": "a team that switches some screens",
      "2-3 zone": "a 2-3 zone", "Matchup zone": "a matchup zone", "1-2-1-1 press": "a press" }[x.defense] ?? x.defense} <b>{signed(x.space)} ft</b> of space</li>));
  return (
    <Card title="What it gives you">
      {r.options.slice(0, 6).map((o) => (
        <div key={o.action + o.player} className="option"><span>Player {o.player + 1} {ACTIONS[o.action]}</span><i className="known"><i style={{ width: `${Math.round(100 * o.share)}%` }} /></i>
          <b>{Math.round(100 * o.share)}%</b></div>
      ))}
      {r.notes.map((n) => <p key={n} className="bad">{n}</p>)}
      <p>Defenses learn it <b>{learned(r.wear).split(":")[0]}</b>{learned(r.wear).includes(":") && `:${learned(r.wear).split(":")[1]}`}.</p>
      {good.length > 0 && <><b>Good for</b><ul>{list(good)}</ul></>}
      {bad.length > 0 && <><b>Watch out</b><ul>{list(bad)}</ul></>}
    </Card>
  );
}
