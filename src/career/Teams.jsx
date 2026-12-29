import { useMemo, useState } from "react";
import { useNavigate, useParams, Route, Routes } from "react-router-dom";
import { Card, Metrics, Select, Table, Tabs } from "../components/ui.jsx";
import { DASH, height, signed } from "../format.js";
import { Page, useCareer } from "./context.jsx";
import { schemeText } from "./GameplanEditor.jsx";
import { starColumn } from "./recruiting/shared.jsx";
import { PLAYER, ratingColumns } from "./Roster.jsx";
import { Games } from "./Schedule.jsx";
import { ConferenceSelect } from "./Standings.jsx";

export default function Teams() {
  return <Routes><Route index element={<Team />} /><Route path=":team" element={<Team />} /></Routes>;
}

function boost({ power, recruiting }) {
  const parts = [power && `${signed(power)} points a game`, recruiting && `${signed(recruiting, 0)}% recruiting`].filter(Boolean);
  return parts.length ? `Difficulty settings: ${parts.join(", ")}. The player ratings don't include this.` : "";
}

function Team() {
  const { shell, slug } = useCareer();
  const go = useNavigate();
  const id = useParams().team ?? shell.team.id;
  const [conference, setConference] = useState("");
  const choices = useMemo(() => shell.teams.filter((t) => !conference || t.conference === conference || t.id === id), [shell.teams, conference, id]);
  return (
    <>
      <h1>Teams</h1>
      <div className="row">
        <ConferenceSelect value={conference} onChange={setConference} all="All conferences" />
        <Select label="Team" value={id} options={choices.map((t) => [t.id, t.name])} onChange={(t) => go(`/careers/${slug}/teams/${t}`)} />
      </div>
      <Page path={`teams/${id}`}>
        {(d) => (
          <>
            <Card>
              <h2 className="team-title" style={{ "--team": d.team.colors[0] }}>{d.team.name} {d.team.mascot}</h2>
              <p>{d.city}, {d.state} · {d.conference}</p>
              <Metrics items={[["Record", d.record], ["Conference", d.conf_record, `${d.conf_place} of ${d.conference_size}`],
                ["Media poll", d.poll_rank ? `#${d.poll_rank}` : "Unranked"], ["Computer average", `#${d.ratings.rank}`],
                ["Projected Power", signed(d.ratings.power), `#${d.ratings.power_rank}`], ["Prestige", d.prestige === null ? DASH : Math.round(d.prestige)]]} />
              {d.scheme && <p>{schemeText(d.scheme)}</p>}
              {d.prepares && <p><b>Prepares for you:</b> {d.prepares}</p>}
              {boost(d.boost) && <p className="quiet">{boost(d.boost)}</p>}
              {d.margin !== null && (
                <p><b>If you played them on a neutral floor:</b> {Math.abs(d.margin) < 0.5 ? "even game"
                  : d.margin > 0 ? `you by ${Math.round(d.margin)}` : `${d.team.name} by ${Math.round(-d.margin)}`}</p>
              )}
            </Card>
            <Tabs tabs={[
              ["Roster", () => (
                <Card><Table rows={d.players} columns={[...PLAYER, ["starter", "Starter", { show: (v) => (v ? "Yes" : "") }], ["GP", "GP"], ["MPG", "MPG", { digits: 1 }],
                  ["PPG", "PPG", { digits: 1 }], ["RPG", "RPG", { digits: 1 }], ["APG", "APG", { digits: 1 }], ["stars", "Stars"],
                  ["transfer_from", "Transfer from", { left: true }], ["honors", "Honors", { left: true }], ...ratingColumns]} /></Card>)],
              ["Schedule", () => <Card><Games rows={d.schedule} /></Card>],
              ["Team stats", () => (
                <Card>
                  <Table rows={d.stats ?? []} id="stat" empty="No games yet." columns={[["stat", "Stat", { left: true }],
                    ["value", "Value", { show: (v) => (v > 0 && v < 1 ? `${(100 * v).toFixed(1)}%` : v.toFixed(1)) }], ["rank", "National rank"]]} />
                  <p className="quiet">Rank 1 is the best, except pace and share of threes, where it is simply the most.</p>
                </Card>)],
              ["Program", () => <Program d={d} />],
            ]} />
          </>
        )}
      </Page>
    </>
  );
}

function Program({ d }) {
  return (
    <>
      <Card title="Recruits committed for next season">
        <Table rows={d.commits} empty="None yet." columns={[["name", "Name", { left: true }], ["position", "Pos"], starColumn, ["rank", "Rank"], ["hometown", "Home"]]} />
      </Card>
      <Card title="Awards this season">
        <Table rows={d.awards} id="award" empty="None yet." columns={[["award", "Award", { left: true }], ["name", "Name", { left: true }]]} />
      </Card>
      {d.all_time && <Card title="All-time in this career"><AllTime row={d.all_time} /></Card>}
    </>
  );
}

const SKIP = ["team", "name", "conference"];
/** Any row of a table as it is, with its own names for the columns. */
export function AllTime({ row }) {
  return <Table rows={[row]} columns={plainColumns([row])} />;
}
export const plainColumns = (rows, skip = SKIP) => Object.keys(rows[0] ?? {}).filter((k) => !skip.includes(k))
  .map((k) => [k, k.replaceAll("_", " "), { left: rows.some((r) => r[k] && Number.isNaN(Number(r[k]))), ...(k === "height_in" && { show: height }) }]);
