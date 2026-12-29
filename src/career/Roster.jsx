import { useState } from "react";
import { Link } from "react-router-dom";
import { api, useLoad } from "../api.js";
import { Card, NumberCell, Select, Slider, Table } from "../components/ui.jsx";
import { height, RATINGS, tacticLabel } from "../format.js";
import { Page, useCareer } from "./context.jsx";

export const ratingColumns = RATINGS.map(([key, label]) => [key, label, { digits: 0 }]);
export const PLAYER = [["jersey", "#"], ["name", "Name", { left: true }], ["position", "Pos"], ["class", "Class"], ["height_in", "Height", { show: height }],
  ["ovr", "OVR", { digits: 1 }], ["potential", "POT", { digits: 1 }]];

export default function Roster() {
  const { shell, slug } = useCareer();
  return (
    <>
      <h1>Roster & strategy</h1>
      <Page path="roster">
        {(d) => (
          <>
            <Rotation players={d.players} />
            <Strategy key={`${d.pace} ${d.threes}`} d={d} />
            {shell.plays && d.calling === "advanced" ? (
              <Card title="Offense and defense">
                <p>You call the plays and defenses of your playbook. <Link to={`/careers/${slug}/playbook`}>Open the playbook</Link></p>
              </Card>
            ) : shell.plays ? <Playbook key={Object.values(d.scheme).join()} scheme={d.scheme} />
              : <p className="quiet">Plays, defenses and pick rules come with the intermediate and advanced game engines. Turn one on in Settings.</p>}
            <Card title={shell.hide_ratings ? "Players" : "Ratings"}>
              <Table rows={d.players} columns={[...PLAYER, ["weight_lb", "Weight"], ["stars", "Stars"], ["transfer_from", "Transfer from", { left: true }],
                ["honors", "Honors", { left: true }], ...ratingColumns]} />
            </Card>
          </>
        )}
      </Page>
    </>
  );
}

function Rotation({ players }) {
  const { act } = useCareer();
  const [draft, setDraft] = useState({}); // {player id: {minutes, starter}}
  const now = players.map((p) => ({ id: p.id, minutes: p.minutes_target, starter: p.starter, ...draft[p.id] }));
  const starters = now.filter((p) => p.starter).map((p) => p.id);
  const set = (id, x) => setDraft((d) => ({ ...d, [id]: { ...d[id], ...x } }));
  async function save(body) {
    if (await act("PUT", "rotation", body)) setDraft({});
  }
  return (
    <Card title="Rotation">
      <p className="quiet">Set minutes (they are scaled to 200 per game) and tick up to 5 starters. Players with 0 minutes only play if others foul out or tire.</p>
      <Table rows={players} columns={[...PLAYER,
        ["minutes_target", "Minutes", { show: (v, r) => (
          <NumberCell label={`Minutes for ${r.name}`} max={40} value={Math.round((draft[r.id]?.minutes ?? v) * 10) / 10} onChange={(minutes) => set(r.id, { minutes })} />) }],
        ["starter", "Starter", { show: (v, r) => (
          <input type="checkbox" aria-label={`${r.name} starts`} checked={draft[r.id]?.starter ?? v} onChange={(e) => set(r.id, { starter: e.target.checked })} />) }],
        ["GP", "GP"], ["MPG", "MPG", { digits: 1 }], ["PPG", "PPG", { digits: 1 }], ["RPG", "RPG", { digits: 1 }], ["APG", "APG", { digits: 1 }]]} />
      <div className="row bar">
        <button type="button" className="main" disabled={!Object.keys(draft).length || starters.length > 5}
          onClick={() => save({ minutes: Object.fromEntries(now.map((p) => [p.id, p.minutes])), starters })}>Apply rotation</button>
        <button type="button" onClick={() => save({})}>Reset to automatic rotation</button>
        <span className={starters.length > 5 ? "bad" : "quiet"}>{Math.round(now.reduce((sum, p) => sum + p.minutes, 0))} minutes · {starters.length} starters</span>
      </div>
    </Card>
  );
}

function Strategy({ d }) {
  const { act } = useCareer();
  const [pace, setPace] = useState(d.pace);
  const [threes, setThrees] = useState(d.threes);
  const show = (v) => v.toFixed(2);
  return (
    <Card title="Strategy">
      <div className="row">
        <Slider label="Pace" value={pace} min={0} max={1} step={0.05} show={show} onChange={setPace}
          hint="Higher: more possessions a game. Faster games favor the more talented team less." />
        <Slider label="Three-point emphasis" value={threes} min={0} max={1} step={0.05} show={show} onChange={setThrees}
          hint="0.5 is average. 1 takes about 40% more threes, 0 about 40% fewer." />
      </div>
      <button type="button" disabled={pace === d.pace && threes === d.threes} onClick={() => act("PUT", "strategy", { pace, threes })}>Apply strategy</button>
    </Card>
  );
}

function Playbook({ scheme }) {
  const { act } = useCareer();
  const [parts, setParts] = useState(scheme);
  const { data } = useLoad(api.playbook);
  if (!data) return null;
  return (
    <Card title="Base offense and defense">
      <p className="quiet">Your base offense is about half of your set plays. The rest is a mix. To draw plays of your own and decide how often to call what, go to the Playbook page. Zones don't use the switching and pick rules.</p>
      <div className="row">
        {Object.entries(data.scheme).map(([key, options]) => (
          <Select key={key} label={tacticLabel(key)} value={parts[key]} options={options} hint={data.help[key]?.[parts[key]]}
            onChange={(v) => setParts((p) => ({ ...p, [key]: v }))} />
        ))}
      </div>
      <button type="button" className="main" disabled={Object.keys(scheme).every((k) => scheme[k] === parts[k])}
        onClick={() => act("PUT", "scheme", parts)}>Apply playbook</button>{" "}
      <button type="button" onClick={() => act("PUT", "scheme", {})}>Let the staff pick</button>
    </Card>
  );
}
