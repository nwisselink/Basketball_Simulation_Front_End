import { useState } from "react";

const GROUPS = [
  ["calls", "Plays", "All your set plays, instead of the base offense."],
  ["looks", "Defenses", "Mixed from possession to possession, instead of the base defense. The ones you drew bring their own way of guarding the pick."],
  ["covers", "Guarding the pick", "In man and press. Instead of the switching and pick rules."],
];
const OFTEN = ["Never", "Rarely", "Sometimes", "Regularly", "Often", "All the time"];
export const EMPTY_SHEET = { calls: {}, looks: {}, covers: {} };

/** How often to call each play, defense and pick coverage, 0 to 5. value: {calls, looks, covers}, each {name: how often}. drawn, defenses: the names
 * of what the coach drew. only: he calls nothing else (advanced play calling). */
export function CallSheet({ value, playbook, drawn, defenses = [], only, disabled, onChange }) {
  const [saved] = useState(value); // the most called ones first, without rows jumping around while they change
  const own = { calls: drawn, looks: defenses, covers: [] };
  return (
    <div className="sheet">
      {GROUPS.filter(([key]) => !only || key !== "covers").map(([key, title, about]) => {
        const now = value[key] ?? {};
        const total = Object.values(now).reduce((a, b) => a + b, 0);
        const names = only ? [...own[key]].sort((a, b) => (key in saved ? (saved[key][b] ?? 0) - (saved[key][a] ?? 0) : 0)) : [...own[key], ...playbook[key]];
        const [top, most] = Object.entries(now).sort((a, b) => b[1] - a[1])[0] ?? [];
        const alone = total > 0 && most / total > 0.55 && top !== "Man";
        const set = (name, often) => {
          const { [name]: _, ...others } = now;
          onChange({ ...value, [key]: often ? { ...others, [name]: often } : others });
        };
        return (
          <fieldset key={key} disabled={disabled}>
            <legend>{title}</legend>
            <p className="quiet">{only ? (total ? "What you don't call stays in the playbook." : "Call at least one.") : total ? about : `Nothing set: you use the ${{ calls: "base offense", looks: "base defense", covers: "usual pick rules" }[key]}.`}</p>
            {names.map((name) => (
              <label key={name} className={now[name] ? "often on" : "often"}>
                <span>{name}{!only && own[key].includes(name) && <span className="tag">yours</span>}</span>
                <input type="range" min="0" max="5" step="1" value={Math.min(5, now[name] ?? 0)} aria-valuetext={OFTEN[Math.min(5, Math.round(now[name] ?? 0))]}
                  onChange={(e) => set(name, Number(e.target.value))} />
                <b>{now[name] ? `${Math.round((100 * now[name]) / total)}%` : "–"}</b>
              </label>
            ))}
            {alone && <p className="bad">{top} is {Math.round((100 * most) / total)}% of your calls. They will learn it during the game, and it stops working.</p>}
          </fieldset>
        );
      })}
    </div>
  );
}

const KNOWN = [[0.6, "They know it"], [0.3, "They're catching on"], [0, "Still fresh"]];
const known = (v) => KNOWN.find(([from]) => v >= from)[1];

/** What a team keeps doing, and how well the other one knows it by now. rows: Game.habits. */
export function Habits({ title, rows, theirs }) {
  const shown = rows.filter((r) => r.share >= 0.12 || r.known > 0).slice(0, 6);
  if (!shown.length) return null;
  return (
    <div className="habits">
      <b>{title}</b>
      {shown.map((r) => (
        <div key={r.kind + r.name}>
          <span>{r.name}{r.kind === "cover" && r.name !== "Switch" && " coverage"}</span>
          <i className="known"><i className={r.known >= 0.6 ? "high" : ""} style={{ width: `${Math.round(100 * r.known)}%` }} /></i>
          <small>{theirs ? known(r.known).replace("They know", "You know").replace("They're", "You're") : known(r.known)}</small>
        </div>
      ))}
    </div>
  );
}

/** A call sheet that is only sent when it's done. */
export function CallSheetDraft({ value, playbook, drawn, defenses, only, disabled, label, onSave, children }) {
  const [draft, setDraft] = useState(value);
  const empty = only && ["calls", "looks"].some((k) => !Object.keys(draft[k] ?? {}).length);
  const same = JSON.stringify(draft) === JSON.stringify(value);
  return (
    <>
      <CallSheet value={draft} playbook={playbook} drawn={drawn} defenses={defenses} only={only} disabled={disabled} onChange={setDraft} />
      <div className="row bar">
        <button type="button" className="main" disabled={disabled || same || empty} onClick={() => onSave(draft)}>{label}</button>
        <button type="button" disabled={disabled || same} onClick={() => setDraft(value)}>Undo</button>
        {!only && <button type="button" disabled={disabled || JSON.stringify(draft) === JSON.stringify(EMPTY_SHEET)} onClick={() => setDraft(EMPTY_SHEET)}>Clear</button>}
        {children}
      </div>
    </>
  );
}
