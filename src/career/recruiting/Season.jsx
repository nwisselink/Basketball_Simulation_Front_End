import { useRef, useState } from "react";
import { query } from "../../api.js";
import { Card, Check, Metrics, NumberCell, Select, Several, Table, Tabs, useNumbers } from "../../components/ui.jsx";
import { money } from "../../format.js";
import { ConfirmButton, Page, teamColumn, useCareer } from "../context.jsx";
import { Cards } from "./Board.jsx";
import { AutoToggle, heightColumn, NilBudget, nilColumns, POSITIONS, Positions, RecruitingNews, scoutColumns, Scouts, starColumn, STARS, useDrafts,
  useScouting } from "./shared.jsx";

const INTEREST = ["Favorite", "Strong", "In the mix", "Long shot"];

export function Season() {
  const [yearsOut, setYearsOut] = useState(0);
  return <Class key={yearsOut} yearsOut={yearsOut} setYearsOut={setYearsOut} />;
}

function Class({ yearsOut, setYearsOut }) {
  const [filter, setFilter] = useState({ stars: [], position: [], interest: [], limit: 150, mine: false });
  const change = (x) => setFilter((f) => ({ ...f, ...x }));
  const drafts = useDrafts();
  const scouting = useScouting();
  return (
    <Page path={`recruiting${query({ years_out: yearsOut, ...filter })}`}>
      {(d) => (d.stage !== "season" ? <p>Recruiting opens with the next season.</p> : (
        <>
          <AutoToggle auto={d.auto} />
          {d.classes.length > 1 && <Select label="Class" value={yearsOut} onChange={setYearsOut} options={d.classes.map((c) => [c.years_out, c.label])} />}
          <Card>
            <Metrics items={[["Scholarships to fill", d.spots, `${d.committed} committed`], ["Weekly hours used", `${Math.round(d.hours)} / ${d.weekly_hours}`],
              ["Targets", `${d.targets} / ${d.max_targets}`], ["Week", `${d.week} / ${d.total_weeks}`]]} />
            <p className="quiet">{yearsOut === 0
              ? `Each recruit considers 10 to 20 schools, and you see the ones considering yours. Give them weekly hours: that offers a scholarship and wins them over
                a bit more each week. The plan repeats every week until you change it. Rivals are working them too, and the best ones mostly commit early. You must be
                giving a recruit hours when they decide.`
              : `This class arrives in ${d.class_year}. Few recruits commit this early, but most of the interest you build carries over. Ratings and rankings change every
                offseason, and verbals can back out. All classes share your weekly hours.`}</p>
            {yearsOut === 0 && <Positions d={d} />}
          </Card>
          {d.nil && <Card><NilBudget nil={d.nil} auto={d.auto} /></Card>}
          <Tabs tabs={[
            ["Board", () => <Board d={d} filter={filter} change={change} drafts={drafts} scouting={scouting} yearsOut={yearsOut} />],
            [`My class (${d.mine.length})`, () => <Mine d={d} yearsOut={yearsOut} />],
            ["News", () => <News news={d.news} />],
            ["Class rankings", () => (
              <Card><Table rows={d.rankings} id="team_id" empty="No commitments yet."
                columns={[["rank", "Rank"], teamColumn(), ["commits", "Commits"], ["points", "Points"], ["best", "Best recruit's rank"]]} /></Card>)],
          ]} />
        </>
      ))}
    </Page>
  );
}

function Board({ d, filter, change, drafts, scouting, yearsOut }) {
  const { act, shell } = useCareer();
  const [numbers, button] = useNumbers("recruiting");
  // What is saved for everybody seen so far: a filter can hide a recruit whose hours were just changed
  const saved = useRef({});
  for (const r of d.rows) saved.current[r.id] = r.hours;
  const planned = Object.entries(drafts.hours).map(([id, h]) => [h, saved.current[id] ?? 0]);
  const hours = d.hours + planned.reduce((sum, [now, before]) => sum + now - before, 0);
  const targets = d.targets + planned.reduce((n, [now, before]) => n + (now > 0) - (before > 0), 0);
  const over = hours > d.weekly_hours || targets > d.max_targets;
  const levels = filter.interest.length ? INTEREST.filter((x) => filter.interest.includes(x)) : INTEREST;
  async function save() {
    if (await act("PATCH", "recruiting/plan", { years_out: yearsOut, hours: drafts.hours, nil: drafts.nil })) drafts.clear();
  }
  return (
    <Card>
      <Scouts scouts={d.scouts} scouting={scouting} yearsOut={yearsOut} />
      <div className="row filters">
        <Several label="Stars" options={STARS} value={filter.stars} onChange={(stars) => change({ stars })} />
        <Several label="Position" options={POSITIONS} value={filter.position} onChange={(position) => change({ position })} />
        <Several label="Interest" options={INTEREST} value={filter.interest} onChange={(interest) => change({ interest })} />
        <Select label="Show" value={filter.limit} options={[50, 150, 300, 600].map((n) => [n, `Top ${n}`])} onChange={(limit) => change({ limit })} />
        <Check label="Only my targets" value={filter.mine} onChange={(mine) => change({ mine })} />
        {button}
      </div>
      {!numbers ? (
        <>
          <div className="budget">
            <span className={hours > d.weekly_hours ? "bad" : ""}><strong>{Math.round(hours)} of {d.weekly_hours}</strong> hours a week</span>
            <i className="track" aria-hidden="true"><b style={{ width: `${Math.min(100, (100 * hours) / d.weekly_hours)}%` }} /></i>
            <span className={targets > d.max_targets ? "bad" : ""}>{targets} of {d.max_targets} targets</span>
          </div>
          <Cards d={d} levels={levels} drafts={drafts} scouting={scouting} />
        </>
      ) : <Table tall rows={d.rows} empty="No recruits match." columns={[
        ["name", "Recruit", { left: true }],
        ["hours", "Hours / week", { show: (v, r) => (
          <NumberCell label={`Hours for ${r.name}`} max={d.max_hours} disabled={d.auto} value={drafts.hours[r.id] ?? v}
            onChange={(x) => drafts.set("hours", r.id, Math.min(d.max_hours, x), v)} />) }],
        ...(d.nil ? nilColumns(drafts) : []), ["position", "Pos"], starColumn, ["rank", "Rank"], ["interest", "Interest", { left: true, show: (v) => <Interest label={v} /> }],
        ["stage", "Stage", { left: true }], ...scoutColumns(scouting, shell.hide_ratings), heightColumn, ["weight_lb", "Weight"], ["hometown", "Home"],
        ["cares_about", "Cares about", { left: true }], ["schools", "Schools", { title: "How many schools he is considering, yours included" }],
        ["invested", "Hours so far", { digits: 0 }], ["rivals", "Top rivals", { left: true }]]} />}
      <div className="row bar save-bar">
        <button type="button" className="main" disabled={!drafts.count} onClick={save}>{d.auto ? "Save NIL offers" : "Save plan"}</button>
        {drafts.count > 0 && <button type="button" onClick={drafts.clear}>Undo {drafts.count} changes</button>}
        {!d.auto && (
          <>
            <button type="button" onClick={async () => { if (await act("POST", "recruiting/staff-plan", { years_out: yearsOut })) drafts.clear(); }}>
              Ask the assistants for a plan</button>
            <ConfirmButton disabled={!d.targets} sure="Drop every target?" onConfirm={async () => {
              if (await act("DELETE", `recruiting/plan?years_out=${yearsOut}`)) drafts.clear();
            }}>Clear plan</ConfirmButton>
            <span className={over ? "bad" : "quiet"}>{Math.round(hours)} of {d.weekly_hours} hours, {targets} of {d.max_targets} targets</span>
          </>
        )}
      </div>
    </Card>
  );
}

export function Interest({ label }) {
  const level = 4 - INTEREST.indexOf(label);
  return <span className="interest"><i aria-hidden="true">{[1, 2, 3, 4].map((n) => <b key={n} className={n <= level ? "on" : ""} />)}</i>{label}</span>;
}

function Mine({ d, yearsOut }) {
  const { act, shell } = useCareer();
  const versus = shell.hide_ratings ? " vs same stars" : "";
  const rating = (v) => (typeof v === "number" ? v.toFixed(1) : v ?? "–");
  return (
    <Card>
      <Table rows={d.mine} empty="No commitments yet." columns={[["name", "Name", { left: true }], ["position", "Pos"], starColumn, ["rank", "Rank"],
        ["ovr", `OVR${versus}`, { show: rating }], ["potential", `POT${versus}`, { show: rating }], ["week", "Week", { show: (v) => v || "last season" }],
        ["nil", "NIL", { show: money }],
        yearsOut > 0 && ["id", "", { fixed: true, show: (id) => (
          <ConfirmButton sure="Take it back?" onConfirm={() => act("DELETE", `recruiting/verbals/${id}?years_out=${yearsOut}`)}>Take back the offer</ConfirmButton>) }]]} />
      {yearsOut > 0 && d.mine.length > 0 && <p className="quiet">Verbals aren't binding. If one stops improving, you can take the scholarship back.</p>}
    </Card>
  );
}

function News({ news }) {
  const [mine, setMine] = useState(false);
  return (
    <Card>
      <p><Check label="Only recruits I was after" value={mine} onChange={setMine} /></p>
      <RecruitingNews news={mine ? news.filter((x) => x.kind !== "other") : news} />
    </Card>
  );
}
