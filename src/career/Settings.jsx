import { useEffect, useState } from "react";
import { Card, Check, Select, Table } from "../components/ui.jsx";
import { signed } from "../format.js";
import { Page, useCareer } from "./context.jsx";
import { DifficultySliders, FineTune, FOG, ModePicker, MoreButton, NamesPicker, OpponentsPicker, sameOptions, VolatilityPicker } from "./options.jsx";

const ABOUT = {
  Recruiting: "spend weekly hours on recruits and make offers yourself, or leave it to your assistants.",
  NIL: "pay to sign recruits and transfers and to keep your own players. Rival programs pay too.",
  "Recruiting ahead": "work next year's class plus the one or two after it. In the offseason, new classes open when the next season starts.",
  "Player development": "simple means everybody improves in the offseason. Detailed adds weekly practice, training programs and extra time for a few players.",
  "Play calling": "simple means a base offense and defense from a list, with your own plays on top if you like. Advanced drops the lists: every play and defense comes from your playbook. Each keeps its own call sheet, so you can switch back.",
  "Game engine": `the simple one is quick and light. The intermediate one plays out every possession, and adds a playbook, gameplans and more of the analytics lab. The advanced one
    also follows the ball from player to player, which adds floor maps. For every game, each day takes longer to play. Games already played keep the data they had.`,
};

export default function Settings() {
  const { shell, startTour } = useCareer();
  const [more, setMore] = useState(false);
  return (
    <>
      <h1>Settings</h1>
      <Page path="settings">
        {(d) => (
          <>
            <Options key={JSON.stringify(d.options)} d={d} more={more} />
            <Opponents key={`${d.level}${JSON.stringify(d.now)}`} d={d} />
            <Card title="Walkthrough">
              <p>A short tour of the pages your mode uses. Take it again after you switch to a mode with more to do.</p>
              <button type="button" onClick={startTour}>Start the walkthrough</button>
            </Card>
            <p><MoreButton open={more} onClick={() => setMore(!more)} /></p>
            {more && (
              <>
                <Fog d={d} />
                <Volatility key={`v${d.volatility}`} d={d} />
                <Extras d={d} />
                <Names key={d.names} d={d} />
              </>
            )}
            <p className="quiet path">This career is saved in {shell.file}. The Streamlit dashboard opens the same file.</p>
          </>
        )}
      </Page>
    </>
  );
}

function Options({ d, more }) {
  const { act } = useCareer();
  const [options, setOptions] = useState(d.options);
  return (
    <Card title="How much do you want to manage?">
      <ModePicker modes={d.modes} value={options} onChange={setOptions} />
      {more && <FineTune value={options} onChange={setOptions} />}
      <button type="button" className="main" disabled={sameOptions(options, d.options)} onClick={() => act("PATCH", "settings/options", options)}>Apply</button>
      <p className="quiet">You can switch at any time. Turning NIL off tears up the current deals. Turning later classes off drops the work you put into them.</p>
      {more && <details><summary>What each part does</summary><ul>{Object.entries(ABOUT).map(([k, v]) => <li key={k}><b>{k}:</b> {v}</li>)}</ul></details>}
    </Card>
  );
}

function Names({ d }) {
  const { act } = useCareer();
  const [names, setNames] = useState("");
  const [packs, setPacks] = useState(d.packs);
  useEffect(() => setPacks(d.packs), [d.packs]);
  return (
    <Card title="What is everyone called?">
      <NamesPicker packs={packs} value={names} onChange={setNames} onAdded={setPacks} now={d.names} />
      <button type="button" disabled={!names} onClick={() => act("PUT", "settings/names", { names })}>Use these names</button>
      <p className="quiet">Only names and colors change. Ratings, prestige and results stay. News written before keeps the old names.</p>
    </Card>
  );
}

function Fog({ d }) {
  const { act } = useCareer();
  return (
    <Card title="What can you see?">
      <Check label="Hide ratings on every team" value={d.hide_ratings} onChange={(on) => act("PUT", "settings/hide-ratings", { on })} />
      <p className="quiet">{FOG}</p>
    </Card>
  );
}

function Opponents({ d }) {
  const { act, shell } = useCareer();
  const saved = { level: d.level, planning: d.now.planning, recruiting: d.now.recruiting };
  const [value, setValue] = useState(saved);
  return (
    <Card title="How hard should it be?">
      <OpponentsPicker choices={d} value={value} onChange={setValue} plays={shell.plays} />
      {d.now.power !== 0 && <p className="callout">This career still has an older setting: CPU teams play {signed(d.now.power)} points a game {d.now.power > 0 ? "above" : "below"} their players. Applying the difficulty removes it.</p>}
      <button type="button" className="main" disabled={d.now.power === 0 && Object.keys(saved).every((k) => saved[k] === value[k])}
        onClick={() => act("PUT", "settings/opponents", value)}>Apply difficulty</button>
      <p className="quiet">It counts from the next game and the next week of recruiting.</p>
    </Card>
  );
}

function Volatility({ d }) {
  const { act } = useCareer();
  const [value, setValue] = useState(d.volatility);
  return (
    <Card title="How often do underdogs win?">
      <VolatilityPicker upsets={d.upsets} value={value} onChange={setValue} />
      <button type="button" className="main" disabled={value === d.volatility} onClick={() => act("PUT", "settings/volatility", { volatility: value })}>Apply volatility</button>
      <p className="quiet">It counts from the next game. A game you are coaching finishes as it started.</p>
    </Card>
  );
}

function Extras({ d }) {
  const { shell } = useCareer();
  const [who, setWho] = useState(shell.conferences[0].id);
  const now = d.extra.find((x) => x.id === who);
  return (
    <Card title="One conference or team">
      <p className="quiet">Added to the sliders for all CPU teams. A team gets its own number plus its conference's.</p>
      <Select label="Conference or team" value={who} onChange={setWho}
        options={[...shell.conferences.map((c) => [c.id, `${c.short_name} (conference)`]), ...shell.teams.filter((t) => t.id !== shell.team.id).map((t) => [t.id, t.name])]} />
      <Extra key={`${who}${JSON.stringify(now)}`} d={d} who={who} now={now} />
      {d.extra.length > 0 && <Table rows={d.extra} columns={[["name", "For", { left: true }], ["planning", "Gameplanning", { signed: true, digits: 0 }],
        ["recruiting", "Recruiting", { show: (v) => `${signed(v, 0)}%` }],
        d.extra.some((x) => x.power) && ["power", "Points a game (older setting)", { signed: true }]]} />}
    </Card>
  );
}

function Extra({ d, who, now }) {
  const { act, shell } = useCareer();
  const saved = { planning: now?.planning ?? 0, recruiting: now?.recruiting ?? 0 };
  const [value, setValue] = useState(saved);
  return (
    <>
      <DifficultySliders choices={d} value={value} onChange={setValue} plays={shell.plays} extra />
      <div className="row bar">
        <button type="button" className="main" disabled={!now?.power && saved.planning === value.planning && saved.recruiting === value.recruiting}
          onClick={() => act("PUT", `settings/opponents/${who}`, value)}>Set</button>
        <button type="button" disabled={!now} onClick={() => act("PUT", `settings/opponents/${who}`, { planning: 0, recruiting: 0 })}>Remove</button>
        <button type="button" disabled={!d.extra.length} onClick={() => act("DELETE", "settings/opponents")}>Remove all</button>
      </div>
    </>
  );
}
