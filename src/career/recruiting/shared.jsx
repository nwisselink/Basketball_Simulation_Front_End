import { useState } from "react";
import { Check, Metrics, NumberCell, Table } from "../../components/ui.jsx";
import { height, money } from "../../format.js";
import { useCareer } from "../context.jsx";

export const STARS = [5, 4, 3, 2].map((n) => [n, `${n}★`]);
export const POSITIONS = ["PG", "SG", "SF", "PF", "C"];
const RESULT = { signed: "You got him", lost: "You lost him", other: "", decommit: "Backed out" };
export const starColumn = ["stars", "Stars", { show: (v) => (v ? "★".repeat(v) : "–") }];
export const heightColumn = ["height_in", "Height", { show: height }];

export function RecruitingNews({ news }) {
  return (
    <Table rows={news} columns={[["week", "Week"], ["name", "Recruit", { left: true }], ["position", "Pos"], starColumn, ["rank", "Rank"], ["class", "Class"],
      ["team", "News", { left: true, show: (v, x) => `${x.kind === "decommit" ? "Backed out of" : "Committed to"} ${v}` }],
      ["kind", "Your class", { left: true, show: (v) => RESULT[v] }]]} />
  );
}

export function Signing({ report }) {
  return (
    <>
      <p>{report.class_rank ? <>Class rank: <b>#{report.class_rank}</b></> : "No high school signees, so no class ranking."}</p>
      <Table rows={report.signed} empty="No offers signed." columns={[["name", "Name", { left: true }], ["transfer_from", "From", { left: true }], ["when", "Signed", { left: true }],
        ["class", "Class"], ["position", "Pos"], starColumn, ["rank", "Rank"], ["ovr", "OVR", { digits: 1 }], ["potential", "POT", { digits: 1 }], heightColumn,
        ["nil", "NIL", { show: money }]]} />
      {report.missed > 0 && <p className="quiet">{report.missed} offered players signed elsewhere or went unsigned.</p>}
      {report.walk_ons > 0 && <p className="quiet">{report.walk_ons} walk-ons filled the remaining scholarships.</p>}
    </>
  );
}

export function AutoToggle({ auto }) {
  const { act } = useCareer();
  return (
    <p><Check label="Automatic recruiting: the assistants pick targets, spend the hours and make the offers" value={auto}
      onChange={(on) => act("PUT", "recruiting/automatic", { on })} /></p>
  );
}

/** How many players next season's team has at each position so far. */
export function Positions({ d }) {
  const all = Object.keys(d.positions);
  return (
    <p>
      <b>Next season's roster so far:</b>{" "}
      {all.map((p) => <span key={p} className={d.missing[p] ? "need" : "have"}>{p} {d.positions[p]}{d.missing[p] ? ` (needs ${d.missing[p]} more)` : ""}</span>)}
      <br />
      <small>Minimum: {all.map((p) => `${d.minimums[p]} ${p}`).join(", ")}. {d.auto
        ? "Your assistants hold scholarships for the positions below it."
        : "You can sign anyone, but walk-ons fill what's missing if you have scholarships left."}</small>
    </p>
  );
}

export function NilBudget({ nil, auto }) {
  const { act } = useCareer();
  if (!nil) return null;
  return (
    <>
      <Metrics items={[["NIL budget", money(nil.budget)], ["Keeping players", money(nil.retention)], ["Signed recruits", money(nil.signed)],
        ["Offers out", money(nil.offers)], ["Left", money(nil.left)]]} />
      {auto ? <p className="quiet">Your assistants make the NIL offers. Turn off automatic recruiting to make them all yourself. You can still change any of them in the table.</p> : (
        <p>
          <Check label="Make the NIL offers myself" value={nil.mode === "manual"} onChange={(on) => act("PATCH", "settings/options", { nil: on ? "manual" : "auto" })} />
          <small>{nil.mode === "manual" ? "You set every offer, and the deals that keep your own players (NIL page)."
            : "Your staff spends the money, but you can change any offer in the table. What you set stays."} Interest from money tops out at 125% of market value.</small>
        </p>
      )}
    </>
  );
}

export function useDrafts() {
  const [drafts, setDrafts] = useState({ hours: {}, nil: {}, offers: {} });
  return {
    ...drafts,
    count: Object.values(drafts).reduce((n, d) => n + Object.keys(d).length, 0),
    /** now: what is saved. Typing that again is no change. */
    set: (kind, id, value, now) => setDrafts((d) => {
      const { [id]: _, ...others } = d[kind];
      return { ...d, [kind]: value === now ? others : { ...others, [id]: value } };
    }),
    clear: () => setDrafts({ hours: {}, nil: {}, offers: {} }),
  };
}

export const nilColumns = (drafts) => [
  ["nil_offer", "NIL offer ($K)", { show: (v, r) => (
    <NumberCell label={`NIL offer to ${r.name}`} step={5} value={drafts.nil[r.id] ?? v} onChange={(x) => drafts.set("nil", r.id, x, v)} />) }],
  ["nil_market", "Market value", { show: (v, r) => (
    <button type="button" className="link" title="Offer him his market value" onClick={() => drafts.set("nil", r.id, v, r.nil_offer)}>{money(v)}</button>) }],
];

export function useScouting() {
  const [ticked, setTicked] = useState({ ovr: [], potential: [] });
  return {
    ticked,
    toggle: (what, id) => setTicked((t) => ({ ...t, [what]: t[what].includes(id) ? t[what].filter((x) => x !== id) : [...t[what], id] })),
    clear: () => setTicked({ ovr: [], potential: [] }),
  };
}

/** The two ratings of a recruit: what the scouts found, or a box to send them. */
export function scoutColumns({ ticked, toggle }, fog) {
  const versus = fog ? "Above or below the average of the recruits in his class with as many stars. Transfers: of all transfers." : undefined;
  return [["ovr", fog ? "OVR vs same stars" : "OVR"], ["potential", fog ? "POT vs same stars" : "POT"]].map(([key, label]) => [key, label, {
    title: versus,
    show: (v, r) => (v !== null ? (typeof v === "number" ? v.toFixed(1) : v) : (
      <label className="scout"><input type="checkbox" checked={ticked[key].includes(r.id)} onChange={() => toggle(key, r.id)}
        aria-label={`Scout ${r.name}: ${key === "ovr" ? "overall" : "potential"}`} /> scout</label>)),
  }]);
}

export function Scouts({ scouts, scouting, yearsOut = 0 }) {
  const { act, shell } = useCareer();
  const { ticked, clear } = scouting;
  const cost = ticked.ovr.length * scouts.ovr + ticked.potential.length * scouts.potential;
  return (
    <div className="scouts">
      <p><b>Scouting points: {scouts.points}</b> · {scouts.weekly} more every week<br />
        <small>Ratings are hidden until you scout them. Overall costs {scouts.ovr} points, potential {scouts.potential}. {shell.hide_ratings
          && "Scouting tells you if a recruit is above or below average for his class and star level. "}Bigger programs get more points, and points you
          don't spend are kept until the season is over.</small></p>
      <button type="button" disabled={!cost || cost > scouts.points}
        onClick={async () => { if (await act("POST", "recruiting/scout", { years_out: yearsOut, ...ticked })) clear(); }}>
        {cost > scouts.points ? `Costs ${cost} points` : cost ? `Scout ticked ratings (${cost} points)` : "Scout ticked ratings"}</button>
      <button type="button" onClick={async () => { if (await act("POST", "recruiting/staff-scouting", { years_out: yearsOut })) clear(); }}>Let the assistants scout</button>
    </div>
  );
}

