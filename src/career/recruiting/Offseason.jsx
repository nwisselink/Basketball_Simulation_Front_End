import { useState } from "react";
import { query } from "../../api.js";
import { Card, Metrics, Select, Several, Table } from "../../components/ui.jsx";
import { RATINGS, signed } from "../../format.js";
import { ConfirmButton, Page, useCareer } from "../context.jsx";
import { Interest } from "./Season.jsx";
import { AutoToggle, heightColumn, NilBudget, nilColumns, POSITIONS, Positions, scoutColumns, Scouts, starColumn, STARS, useDrafts, useScouting } from "./shared.jsx";

export function Offseason() {
  const [filter, setFilter] = useState({ kind: ["HS", "Transfer"], stars: [], position: [], limit: 150 });
  const drafts = useDrafts();
  const scouting = useScouting();
  const { job } = useCareer();
  return (
    <Page path={`recruiting${query(filter)}`}>
      {(d) => (d.stage !== "offseason" ? null : (
        <>
          <AutoToggle auto={d.auto} />
          <div className="halves">
            <Card title="Leaving the program">
              <Table rows={d.departures} empty="Nobody." columns={[["name", "Name", { left: true }], ["ovr", "OVR", { digits: 1 }], ["reason", "Why", { left: true }]]} />
            </Card>
            <Card title="Scholarships">
              <Metrics items={[["Open", d.open_spots], ["Offers out", `${d.offers} / ${d.max_offers}`],
                ["Prestige", Math.round(d.prestige), signed(d.prestige - d.prestige_before)]]} />
              <p className="quiet">Recruits decide best first. Interest shows where you'd rank with an offer: Favorite, Strong, In the mix, Long shot. You only sign players
                you offer; walk-ons fill any open scholarships left.</p>
              <Positions d={d} />
              {d.early > 0 && <p className="quiet">{d.early} recruits already committed during the season and hold their scholarships.</p>}
            </Card>
          </div>
          {d.nil && <Card><NilBudget nil={d.nil} auto={d.auto} /></Card>}
          <Board d={d} filter={filter} change={(x) => setFilter((f) => ({ ...f, ...x }))} drafts={drafts} scouting={scouting} />
          {d.offered.length > 0 && (
            <Card title="Your offers">
              <Table rows={d.offered} columns={[["name", "Name", { left: true }], ["position", "Pos"], ["type", "Type"], starColumn,
                ["interest", "Interest", { left: true, show: (v) => <Interest label={v} /> }], ["interest_rank", "Your rank"], ["nil_offer", "NIL offer ($K)", { digits: 0 }]]} />
            </Card>
          )}
          <p>
            <ConfirmButton className="main" disabled={drafts.count > 0} sure="Sign your class now?" onConfirm={() => job("signing-day")}>
              Signing day: finish the offseason and start {d.next_season}</ConfirmButton>
            {drafts.count > 0 && <span className="quiet"> Save your offers first.</span>}
          </p>
        </>
      ))}
    </Page>
  );
}

function Board({ d, filter, change, drafts, scouting }) {
  const { act, shell } = useCareer();
  async function save() {
    if (await act("PATCH", "recruiting/offers", { offers: drafts.offers, nil: drafts.nil })) drafts.clear();
  }
  return (
    <Card title="Board">
      <Scouts scouts={d.scouts} scouting={scouting} />
      <div className="row filters">
        <Several label="Type" options={[["HS", "High school"], ["Transfer", "Transfers"]]} value={filter.kind} onChange={(kind) => kind.length && change({ kind })} />
        <Several label="Stars" options={STARS} value={filter.stars} onChange={(stars) => change({ stars })} />
        <Several label="Position" options={POSITIONS} value={filter.position} onChange={(position) => change({ position })} />
        <Select label="Show" value={filter.limit} options={[50, 150, 300, 600].map((n) => [n, `Top ${n}`])} onChange={(limit) => change({ limit })} />
      </div>
      <Table tall rows={d.rows} empty="No prospects match." columns={[
        ["name", "Prospect", { left: true }],
        ["offered", "Offer", { show: (v, r) => (
          <input type="checkbox" aria-label={`Offer ${r.name} a scholarship`} checked={drafts.offers[r.id] ?? v}
            onChange={(e) => drafts.set("offers", r.id, e.target.checked, v)} />) }],
        ...(d.nil ? nilColumns(drafts) : []), ["type", "Type"], ["from", "From", { left: true }], ["class", "Class"], ["position", "Pos"], starColumn, ["rank", "Rank"],
        ["interest", "Interest", { left: true, show: (v) => <Interest label={v} /> }], ["interest_rank", "Your rank", { title: "1 = favorite" }],
        ...scoutColumns(scouting, shell.hide_ratings), heightColumn, ["weight_lb", "Weight"], ["PPG", "PPG", { digits: 1 }], ["RPG", "RPG", { digits: 1 }],
        ["APG", "APG", { digits: 1 }], ["hometown", "Home"], ["cares_about", "Cares about", { left: true }], ["schools", "Schools"],
        ...RATINGS.map(([key, label]) => [key, label, { digits: 0 }])]} />
      <div className="row bar">
        <button type="button" className="main" disabled={!drafts.count} onClick={save}>Save offers</button>
        {drafts.count > 0 && <button type="button" onClick={drafts.clear}>Undo {drafts.count} changes</button>}
        <ConfirmButton disabled={!d.offers} sure="Take back every offer?" onConfirm={async () => { if (await act("DELETE", "recruiting/offers")) drafts.clear(); }}>
          Clear all offers</ConfirmButton>
        <span className="quiet">An NIL amount next to someone new is an offer too.</span>
      </div>
    </Card>
  );
}
