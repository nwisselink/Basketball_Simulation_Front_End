// The recruits as cards, in a column for how interested they are.
import { useState } from "react";
import { Stepper } from "../../components/ui.jsx";
import { height, money } from "../../format.js";
import { useCareer } from "../context.jsx";
import { nilColumns, scoutColumns } from "./shared.jsx";

const AT_FIRST = 6; // cards in a column
const Stars = ({ n }) => (n ? <span role="img" aria-label={`${n} stars`}>{"★".repeat(n)}</span> : null);

function Recruit({ r, d, drafts, scouting }) {
  const { shell } = useCareer();
  const hours = drafts.hours[r.id] ?? r.hours;
  // The same boxes as in the table
  const extra = [...(d.nil ? nilColumns(drafts) : []), ...scoutColumns(scouting, shell.hide_ratings)];
  const waiting = r.id in drafts.nil || scouting.ticked.ovr.includes(r.id) || scouting.ticked.potential.includes(r.id);
  return (
    <li className={hours > 0 ? "recruit target" : "recruit"}>
      <h3>{r.name}</h3>
      <p>{r.position}, {height(r.height_in)}, {r.hometown}</p>
      <p><Stars n={r.stars} /> No. {r.rank}</p>
      <p className="quiet">Wants: {r.cares_about?.toLowerCase()}</p>
      <div className="weekly"><span>Hours</span>
        <Stepper label={`Hours for ${r.name}`} value={hours} max={d.max_hours} disabled={d.auto} onChange={(v) => drafts.set("hours", r.id, v, r.hours)} /></div>
      <details>
        <summary>{waiting ? "Details, with changes" : "Details"}</summary>
        <dl>
          <div><dt>Stage</dt><dd>{r.stage}</dd></div>
          <div><dt>Schools</dt><dd>{r.schools}</dd></div>
          <div><dt>Rivals</dt><dd>{r.rivals || "–"}</dd></div>
          <div><dt>Hours so far</dt><dd>{Math.round(r.invested)}</dd></div>
          {extra.map(([key, label, { show }]) => <div key={key}><dt>{label}</dt><dd>{show(r[key], r)}</dd></div>)}
        </dl>
      </details>
    </li>
  );
}

function Column({ name, rows, place, children }) {
  const [all, setAll] = useState(false);
  return (
    <section style={{ "--place": place }}>
      <h2>{name}<span>{rows.length}</span></h2>
      <ul>{(all ? rows : rows.slice(0, AT_FIRST)).map(children)}</ul>
      {!rows.length && <p className="quiet">Nobody.</p>}
      {rows.length > AT_FIRST && <button type="button" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${rows.length}`}</button>}
    </section>
  );
}

/** levels: the kinds of interest, the best first. */
export function Cards({ d, levels, drafts, scouting }) {
  return (
    <div className="scroll">
      <div className="recruits" style={{ "--columns": levels.length + 1 }}>
        {[...levels].reverse().map((level) => (
          // Targets first, by what is saved: nobody moves away from under the buttons
          <Column key={level} name={level} place={levels.indexOf(level)} rows={d.rows.filter((r) => r.interest === level).sort((a, b) => (b.hours > 0) - (a.hours > 0))}>
            {(r) => <Recruit key={r.id} r={r} d={d} drafts={drafts} scouting={scouting} />}
          </Column>
        ))}
        <Column name="Committed" place={levels.length} rows={d.mine}>
          {(r) => (
            <li key={r.id} className="recruit signed">
              <h3>{r.name}</h3>
              <p>{r.position}, <Stars n={r.stars} /> No. {r.rank}</p>
              <p>{r.week ? `Week ${r.week}` : "Last season"}{r.nil > 0 && `, ${money(r.nil)} NIL`}</p>
            </li>
          )}
        </Column>
      </div>
    </div>
  );
}
