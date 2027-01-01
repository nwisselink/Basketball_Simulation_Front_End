// The parts every page is made of.
import { useMemo, useState } from "react";
import { DASH, number, signed } from "../format.js";

export function Card({ title, children, className = "", actions }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && <div className="heading">{title && <h2>{title}</h2>}{actions}</div>}
      {children}
    </section>
  );
}

/** items: [[label, value, small print], ...] */
export function Metrics({ items }) {
  return (
    <div className="tiles">
      {items.filter(Boolean).map(([label, value, note]) => (
        <div key={label}><span>{label}</span><strong>{value}</strong>{note && <small>{note}</small>}</div>
      ))}
    </div>
  );
}

/** tabs: [[name, function that draws it], ...]. Only the open one is drawn. */
export function Tabs({ tabs, start }) {
  const shown = tabs.filter(Boolean);
  const [open, setOpen] = useState(start ?? shown[0][0]);
  const now = shown.find(([name]) => name === open) ?? shown[0];
  return (
    <>
      <div className="tabs" role="tablist">
        {shown.map(([name]) => (
          <button type="button" key={name} role="tab" aria-selected={name === now[0]} onClick={() => setOpen(name)}>{name}</button>
        ))}
      </div>
      <div role="tabpanel" key={now[0]}>{now[1]()}</div>
    </>
  );
}

/** options: names, or [value, name] pairs. Numbers stay numbers. */
export function Select({ label, value, options, onChange, disabled, hint, bare }) {
  const pairs = options.map((o) => (Array.isArray(o) ? o : [o, o]));
  const at = pairs.findIndex(([v]) => v === value);
  return (
    <label className={bare ? "" : "field"}>
      <span className={bare ? "hidden" : ""}>{label}</span>
      <select value={at} disabled={disabled} onChange={(e) => onChange(pairs[Number(e.target.value)][0])}>
        {at < 0 && <option value={-1}>{DASH}</option>}
        {pairs.map(([v, name], i) => <option key={String(v)} value={i}>{name}</option>)}
      </select>
      {hint && <small>{hint}</small>}
    </label>
  );
}

/** Any number of the options. */
export function Several({ label, options, value, onChange }) {
  return (
    <fieldset className="several">
      <legend>{label}</legend>
      {options.map((o) => {
        const [v, name] = Array.isArray(o) ? o : [o, o];
        const on = value.includes(v);
        return (
          <button type="button" key={v} aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== v) : [...value, v])}>{name}</button>
        );
      })}
    </fieldset>
  );
}

export function Check({ label, value, onChange, disabled }) {
  return (
    <label className="check">
      <input type="checkbox" checked={value} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />{label}
    </label>
  );
}

export function Slider({ label, value, min, max, step, onChange, show = String, hint, disabled }) {
  return (
    <label className="field slider">
      <span>{label}: <b>{show(value)}</b></span>
      <input type="range" value={value} min={min} max={max} step={step} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} />
      {hint && <small>{hint}</small>}
    </label>
  );
}

/** A number typed into a table. Empty counts as 0. */
export function NumberCell({ label, value, onChange, max, step = 1, disabled }) {
  return (
    <input type="number" className="cell" aria-label={label} min={0} max={max} step={step} disabled={disabled} value={value || ""} placeholder="0"
      onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))} />
  );
}

/** A small number with buttons to change it, or to type in. */
export function Stepper({ label, value, onChange, max, disabled }) {
  const to = (v) => onChange(Math.min(max, Math.max(0, v)));
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" aria-label={`${label}: one less`} disabled={disabled || value <= 0} onClick={() => to(Math.ceil(value) - 1)}>−</button>
      <NumberCell label={label} value={value} max={max} disabled={disabled} onChange={to} />
      <button type="button" aria-label={`${label}: one more`} disabled={disabled || value >= max} onClick={() => to(Math.floor(value) + 1)}>+</button>
    </div>
  );
}

/** Whether a page shows its picture or the full table. Remembered in this browser. */
export function useNumbers(page) {
  const key = `numbers:${page}`;
  const [on, setOn] = useState(() => { try { return localStorage.getItem(key) === "1"; } catch { return false; } });
  const button = (
    <button type="button" className="numbers" aria-pressed={on} onClick={() => {
      setOn(!on);
      try { localStorage.setItem(key, on ? "0" : "1"); } catch { /* only for this visit */ }
    }}>{on ? "Back to the picture" : "All numbers"}</button>
  );
  return [on, button];
}

function text(row, column) {
  const v = row[column.key];
  if (column.show) return column.show(v, row);
  if (v === null || v === undefined || v === "") return DASH;
  if (column.pct) return number(100 * v, 1);
  if (column.signed) return signed(v, column.digits ?? 1);
  if (column.digits !== undefined) return number(v, column.digits) + (column.unit ?? "");
  return String(v);
}

function compare(a, b) {
  const empty = (v) => v === null || v === undefined || v === "";
  if (empty(a) || empty(b)) return empty(a) - empty(b); // nothing goes last, whatever the direction
  return null;
}

/**
 * columns: [key, label, {digits, signed, unit, pct (a share, shown in %), show(value, row), left, wrap (long text), always, title}]. A column no row
 * knows about is left out: that is how ratings disappear while a career hides them. Press a heading to sort.
 */
export function Table({ columns, rows, id = "id", tall, empty = "Nothing yet.", start, onRow }) {
  const [sort, setSort] = useState(start ?? null); // [key, 1 up or -1 down]
  const shown = columns.filter(Boolean).map(([key, label, more]) => ({ key, label, ...more }))
    .filter((c) => c.always || rows.some((r) => c.key in r));
  const order = useMemo(() => {
    if (!sort) return rows;
    const [key, way] = sort;
    return [...rows].sort((a, b) => {
      const known = compare(a[key], b[key]);
      if (known !== null) return known;
      const [x, y] = [Number(a[key]), Number(b[key])];
      return way * (Number.isNaN(x) || Number.isNaN(y) ? String(a[key]).localeCompare(String(b[key]), undefined, { numeric: true }) : x - y);
    });
  }, [rows, sort]);
  if (!rows.length) return <p className="quiet">{empty}</p>;
  const press = (key) => setSort((s) => {
    const first = rows.some((r) => typeof r[key] === "number") && !/rank|place|^pick$|projected/.test(key) ? -1 : 1;
    return s?.[0] !== key ? [key, first] : s[1] === first ? [key, -first] : null;
  });
  return (
    <div className={tall ? "scroll tall" : "scroll"}>
      <table className="data">
        <thead>
          <tr>
            {shown.map((c) => (
              <th key={c.key} className={c.left ? "left" : ""} title={c.title}
                aria-sort={sort?.[0] === c.key ? (sort[1] > 0 ? "ascending" : "descending") : undefined}>
                {c.fixed ? c.label : (
                  <button type="button" onClick={() => press(c.key)}>{c.label}{sort?.[0] === c.key && (sort[1] > 0 ? " ▲" : " ▼")}</button>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {order.map((r, i) => (
            <tr key={r[id] ?? i} className={r.you === true ? "you" : ""} onClick={onRow && (() => onRow(r))}>
              {shown.map((c) => <td key={c.key} className={(c.left ? "left" : "") + (c.wrap ? " wrap" : "")}>{text(r, c)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
