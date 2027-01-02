import { useEffect, useState } from "react";
import { api, useLoad } from "../api.js";
import { UploadNames } from "../career/options.jsx";
import { Notice } from "../components/Notice.jsx";
import { Card, Check, Select } from "../components/ui.jsx";
import { words } from "../format.js";
import { prefer, usePreferences } from "../preferences.js";

const THEMES = [["auto", "Same as my device"], ["light", "Light"], ["dark", "Dark"]];
const SIZES = [["100", "Normal"], ["115", "Large"], ["130", "Larger"], ["150", "Largest"]];

export default function Preferences() {
  const now = usePreferences();
  return (
    <div className="preferences">
      <h1>Preferences</h1>
      <Card title="Light or dark">
        <Radios name="theme" label="Colors" options={THEMES} value={now.theme} onChange={(theme) => prefer({ theme })} />
      </Card>
      <Card title="Text">
        <Radios name="size" label="Size" options={SIZES} value={now.size} onChange={(size) => prefer({ size })} />
        <Check label="Easier to read" value={now.easy} onChange={(easy) => prefer({ easy })} />
        <p className="quiet">A typeface with letters that are hard to mix up, nothing narrow, and more space between the lines.</p>
        <Check label="Stronger contrast" value={now.contrast} onChange={(contrast) => prefer({ contrast })} />
        <p className="quiet">No gray text, clearer borders and deeper colors.</p>
      </Card>
      <Names chosen={now.names} />
      <p className="quiet">These are kept in this browser.</p>
    </div>
  );
}

function Radios({ name, label, options, value, onChange }) {
  return (
    <fieldset>
      <legend>{label}</legend>
      <div className="radios">
        {options.map(([v, text]) => (
          <label key={v} className="check"><input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} />{text}</label>
        ))}
      </div>
    </fieldset>
  );
}

function Names({ chosen }) {
  const { data, error } = useLoad(api.names);
  const { data: careers } = useLoad(api.careers);
  const [packs, setPacks] = useState(null);
  useEffect(() => setPacks(data), [data]);
  if (!packs) return <Card title="Team names">{error ? <Notice error={error} /> : <p className="quiet">Loading…</p>}</Card>;
  const names = chosen in packs ? chosen : "default";
  return (
    <Card title="Team names">
      <p>Upload a file with your own schools, conferences, tournaments and colors. Only names and colors change: ratings, prestige and results stay.</p>
      <UploadNames onAdded={(all, key) => { setPacks(all); prefer({ names: key }); }} />
      <Select label="Names for new careers" value={names} options={Object.entries(packs)} onChange={(key) => prefer({ names: key })} />
      {names !== "default" && <Remove key={names} id={names} title={packs[names]} onDone={(all) => { setPacks(all); prefer({ names: "default" }); }} />}
      {careers?.length > 0 && (
        <>
          <h3>Use {packs[names]} in a saved career</h3>
          <ul className="saves">{careers.map((c) => <Rename key={`${c.slug} ${names}`} slug={c.slug} names={names} title={packs[names]} />)}</ul>
        </>
      )}
      <p className="quiet">Exhibition games always have the fictional teams.</p>
    </Card>
  );
}

function useTry(run) {
  const [state, setState] = useState({});
  return [state, async () => {
    setState({ working: true });
    try {
      await run();
      setState({ done: true });
    } catch (e) {
      setState({ error: e.message });
    }
  }];
}

function Rename({ slug, names, title }) {
  const [state, run] = useTry(() => api.renameCareer(slug, names));
  return (
    <li>
      <span>{words(slug)}</span>
      <Notice error={state.error} />
      {state.done ? <span role="status">Now uses {title}</span>
        : <button type="button" disabled={state.working} aria-label={`Use ${title} in ${words(slug)}`} onClick={run}>{state.working ? "Changing…" : "Use here"}</button>}
    </li>
  );
}

function Remove({ id, title, onDone }) {
  const [state, run] = useTry(async () => onDone(await api.removeNames(id)));
  return (
    <p>
      <button type="button" className="link" disabled={state.working} onClick={run}>Remove {title}</button> <small>Careers that use these names keep them.</small>
      <Notice error={state.error} />
    </p>
  );
}
