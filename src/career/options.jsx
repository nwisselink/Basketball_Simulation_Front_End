// Shared by a new career and the settings page: how much to manage and how good the others are.
import { useRef, useState } from "react";
import { api } from "../api.js";
import { Download } from "../components/Download.jsx";
import { Notice } from "../components/Notice.jsx";
import { Select, Slider, Table } from "../components/ui.jsx";
import { signed } from "../format.js";

const NOTES = {
  Casual: "Just coach. Your assistants recruit, players improve once a year, and there is no NIL money to worry about.",
  Standard: "You also recruit next year's class. Your staff spends the NIL money and runs training.",
  Advanced: "You also make the NIL deals, run training and recruit two classes at once. Your games follow every pass, with floor maps in the analytics lab.",
  "Full coach": "Everything is yours: three recruiting classes at once, and you only call plays and defenses from your own playbook.",
};
export const FOG = `You see height, weight, class and stats instead of overall, potential and the other ratings, for your own players too. Scouting a recruit tells you if he is
  above or below average for recruits with as many stars, not his rating.`;
const PARTS = {
  auto_recruiting: ["Recruiting", [[false, "I do it"], [true, "Assistants do it"]]],
  nil: ["NIL", [["off", "Off"], ["auto", "On, staff spends the money"], ["manual", "On, I make the deals"]]],
  future_classes: ["How far ahead you recruit", [[0, "Next year's class only"], [1, "Up to 2 years ahead"], [2, "Up to 3 years ahead"]]],
  engine: ["Game engine", [["simple", "Simple"], ["mid_mine", "Intermediate for my games"], ["mid_all", "Intermediate for every game"], ["mine", "Advanced for my games"],
    ["all", "Advanced for every game"]]],
  development: ["Player development", [["simple", "Simple, once a year"], ["auto", "Detailed, staff runs training"], ["manual", "Detailed, I run training"]]],
};

const CALLING = ["simple", "advanced"];
const calling = (options) => options.play_calling ?? "simple";
export const sameOptions = (a, b) => Object.keys(PARTS).every((k) => a[k] === b[k]) && calling(a) === calling(b);
export const modeOf = (modes, options) => Object.keys(modes).find((name) => sameOptions(modes[name], options));

export function Radios({ name, options, value, onChange }) {
  return (
    <div className="radios" role="radiogroup" aria-label={name}>
      {options.map((o) => <label key={o} className="check"><input type="radio" name={name} checked={o === value} onChange={() => onChange(o)} />{o}</label>)}
    </div>
  );
}

/** From casual to full coach. Nothing is picked when the options are a mix of their own. */
export function ModePicker({ modes, value, onChange }) {
  const now = modeOf(modes, value);
  return (
    <>
      <div className="modes" role="radiogroup" aria-label="Mode">
        {Object.keys(modes).map((name) => (
          <label key={name}><input type="radio" name="mode" checked={name === now} onChange={() => onChange(modes[name])} /><b>{name}</b><small>{NOTES[name]}</small></label>
        ))}
      </div>
      {!now && <p className="quiet">You have your own mix of settings. Pick a mode to replace it, or change the parts under Advanced settings.</p>}
    </>
  );
}

/** Every part of a mode on its own. */
export function FineTune({ value, onChange }) {
  return (
    <>
      <div className="row">{Object.entries(PARTS).map(([key, [label, options]]) => (
        <Select key={key} label={label} options={options} value={value[key]} onChange={(v) => onChange({ ...value, [key]: v })} />
      ))}</div>
      <PlayCalling value={calling(value)} off={value.engine === "simple"} onChange={(play_calling) => onChange({ ...value, play_calling })} />
    </>
  );
}

/** Opens and closes the settings most people never need. */
export const MoreButton = ({ open, onClick }) => (
  <button type="button" aria-expanded={open} onClick={onClick}>{open ? "Hide advanced settings" : "Advanced settings"}</button>
);

function PlayCalling({ value, off, onChange }) {
  return (
    <div className="calling">
      <label htmlFor="play-calling">Play calling</label>
      <div>
        <span className={value === "simple" ? "now" : ""}>Simple</span>
        <input id="play-calling" type="range" min={0} max={1} step={1} value={CALLING.indexOf(value)} disabled={off} aria-valuetext={value} onChange={(e) => onChange(CALLING[e.target.value])} />
        <span className={value === "advanced" ? "now" : ""}>Advanced</span>
      </div>
      <small>{off ? "Needs the intermediate or advanced game engine." : value === "simple" ? "You pick a base offense and defense, such as Horns and man to man."
          : "You only call plays and defenses from your playbook. Your assistants fill it for your roster to start with, and you change what you like."}</small>
    </div>
  );
}

/** The sliders for all CPU teams, or what one of them gets on top (extra). value: {planning, recruiting} */
export function DifficultySliders({ choices, value, onChange, extra, plays = true }) {
  const steps = choices.planning;
  const most = steps.length - 1;
  return (
    <div className="row">
      <Slider label={extra ? "Extra gameplanning" : "Gameplanning against you"} value={value.planning} min={extra ? -most : 0} max={most} step={1} disabled={!plays}
        show={(v) => (extra ? `${signed(v, 0)} ${Math.abs(v) === 1 ? "step" : "steps"}` : steps[v].name)} onChange={(planning) => onChange({ ...value, planning })}
        hint={!plays ? "Needs the intermediate or advanced game engine, which every mode has." : extra ? "Steps on the slider for all CPU teams." : steps[value.planning].text} />
      <Slider label={extra ? "Extra recruiting" : "Rival recruiting"} value={value.recruiting} min={-choices.max_recruiting} max={choices.max_recruiting} step={5}
        show={(v) => `${signed(v, 0)}%`} onChange={(recruiting) => onChange({ ...value, recruiting })} hint="More or fewer hours on every recruit, and more or less pull." />
    </div>
  );
}

/** value: {level, planning, recruiting}. A level moves both sliders. plays: the engine has gameplans. */
export function OpponentsPicker({ choices, value, onChange, plays }) {
  return (
    <>
      <Radios name="Difficulty" options={Object.keys(choices.levels)} value={value.level} onChange={(level) => onChange({ level, ...choices.levels[level] })} />
      <DifficultySliders choices={choices} value={value} onChange={onChange} plays={plays} />
    </>
  );
}

const feel = (v) => (v === 0 ? "Off" : v < 35 ? "A few more upsets" : v <= 65 ? "Like the real tournament" : v < 90 ? "Wild" : "Anything can happen");

/** How often underdogs win. upsets: difficulty.UPSETS, measured at a few settings; in between is a straight line. */
export function VolatilityPicker({ upsets, value, onChange }) {
  const { at, chances } = upsets;
  const right = Math.max(1, at.findIndex((x) => x >= value));
  const share = (value - at[right - 1]) / (at[right] - at[right - 1]);
  const chance = (list) => list[right - 1] + share * (list[right] - list[right - 1]);
  return (
    <>
      <Slider label="Cinderella volatility" value={value} min={0} max={100} step={5} show={(v) => `${v}, ${feel(v).toLowerCase()}`} onChange={onChange}
        hint="How far teams stray from their talent on any night. It counts in every game, yours too, and works both ways: more upsets and more blowouts." />
      <Table rows={chances.map(([name, list]) => ({ name, off: list[0], now: chance(list) }))} id="name" columns={[["name", "On a neutral floor", { left: true }],
        ["off", "Volatility 0", { digits: 0, unit: "%" }], ["now", `Volatility ${value}`, { digits: 0, unit: "%" }]]} />
    </>
  );
}

/** A file with names of schools, conferences and tournaments. onAdded gets all there are now, {key: title}, and the key of the new ones. */
export function UploadNames({ onAdded }) {
  const file = useRef(null);
  const [state, setState] = useState({});
  async function add() {
    if (!file.current.files.length) return;
    try {
      const { key, names } = await api.uploadNames(file.current.files[0]);
      onAdded(names, key);
      setState({ added: names[key] });
    } catch (e) {
      setState({ error: e.message });
    }
    file.current.value = "";
  }
  return (
    <>
      <label className="field"><span>Names file (.json)</span>
        <input ref={file} type="file" accept=".json,application/json" onChange={add} /></label>
      <Notice error={state.error} />
      {state.added && <p role="status">Added {state.added}.</p>}
      <details>
        <summary>Make your own file</summary>
        <p className="quiet">Download the default file, change the names and colors, and upload it. Keep the ids. Teams you leave out keep their default names.</p>
        <p><Download className="" path="/names">Download the default file</Download></p>
      </details>
    </>
  );
}

/** Names of schools and conferences, with a way to add your own. packs: {key: title} */
export function NamesPicker({ packs, value, onChange, onAdded, now }) {
  return (
    <>
      <Select label="Team names" value={value} options={[...(now ? [["", `Now: ${now}`]] : []), ...Object.entries(packs)]} onChange={onChange}
        hint="Schools, conferences, tournaments, the league and colors. Every set has the same teams, ratings and prestige." />
      <details>
        <summary>Upload other names</summary>
        <UploadNames onAdded={(names, key) => { onAdded(names); onChange(key); }} />
      </details>
    </>
  );
}
