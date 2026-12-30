import { useState } from "react";
import { query } from "../api.js";
import { Download } from "../components/Download.jsx";
import { Card, Check, Select, Several, Table, Tabs } from "../components/ui.jsx";
import { height } from "../format.js";
import { Page, teamColumn, useCareer } from "./context.jsx";
import { POSITIONS } from "./recruiting/shared.jsx";
import { ConferenceSelect } from "./Standings.jsx";
import { plainColumns } from "./Teams.jsx";

const one = { digits: 1 };
const PER_GAME = [["class", "Class"], ["position", "Pos"], ["height_in", "Height", { show: height }], ["ovr", "OVR", one], ["GP", "GP"],
  ...["MPG", "PPG", "RPG", "APG", "SPG", "BPG", "TPG"].map((k) => [k, k, one]),
  ...[["FG_PCT", "FG%"], ["3P_PCT", "3P%"], ["FT_PCT", "FT%"], ["EFG_PCT", "eFG%"], ["TS_PCT", "TS%"]].map(([k, name]) => [k, name, { pct: true }])];
const TOTALS = [["GP", "GP"], ["MIN", "MIN", { digits: 0 }], ...["PTS", "FGM", "FGA", "3PM", "3PA", "FTM", "FTA", "OREB", "DREB", "REB", "AST", "STL", "BLK", "TOV",
  "FOULS", "FLAGRANT"].map((k) => [k, k === "FLAGRANT" ? "FLAG" : k === "FOULS" ? "PF" : k])];
const NAME = ["name", "Name", { left: true }];
const TEAM = [["SRS_RANK", "Rank"], teamColumn("name"), ["conference", "Conference", { left: true }], ["W", "W"], ["L", "L"], ["CONF_W", "Conf W"], ["CONF_L", "Conf L"],
  ["PPG", "PPG", one], ["OPP_PPG", "Opp PPG", one], ["MARGIN", "Margin", { signed: true }], ["SRS", "SRS", { signed: true }], ["PACE", "Pace", one],
  ["OFF_RTG", "Offense", one], ["DEF_RTG", "Defense", one], ["NET_RTG", "Net", { signed: true }], ["FG_PCT", "FG%", { pct: true }], ["3P_PCT", "3P%", { pct: true }],
  ["FT_PCT", "FT%", { pct: true }], ["OPP_FG_PCT", "Opp FG%", { pct: true }], ["TOV_RATE", "TOV%", { pct: true }], ["OREB_RATE", "OREB%", { pct: true }]];
const LEADERS = { PTS: "Points", REB: "Rebounds", AST: "Assists", STL: "Steals", BLK: "Blocks", "3PM": "Threes", FTM: "Free throws" };
const TABLES = [["player_seasons", "Player seasons"], ["team_seasons", "Team seasons"], ["player_careers", "Player careers"], ["team_all_time", "Teams all-time"], ["games", "Games"]];

export default function Stats() {
  const { shell } = useCareer();
  const played = shell.has_games;
  return (
    <>
      <h1>Stats</h1>
      <p className="quiet">{shell.summary.season}, updated after every game. Finished seasons are under Past seasons.</p>
      <Tabs start={played ? undefined : "Past seasons"} tabs={[
        played && ["My team", () => <Mine />], played && ["All players", () => <Players />],
        played && ["Team stats", () => <Page path="team-stats">{(rows) => <Card><Table tall rows={rows} id="team_id" columns={TEAM} start={["SRS_RANK", 1]} /></Card>}</Page>],
        played && ["Leaders", () => <Leaders />], ["Past seasons", () => <Past />],
      ]} />
    </>
  );
}

function Mine() {
  const { shell } = useCareer();
  return (
    <Page path={`players?team=${shell.team.id}&sort=MPG`}>
      {({ rows }) => {
        const mine = rows.map((r) => ({ ...r, you: false }));
        return (
          <>
            <Card title="Per game"><Table rows={mine} id="player_id" columns={[NAME, ...PER_GAME]} /></Card>
            <Card title="Totals"><Table rows={mine} id="player_id" columns={[NAME, ...TOTALS]} /></Card>
          </>
        );
      }}
    </Page>
  );
}

function Players() {
  const { shell } = useCareer();
  const [filter, setFilter] = useState({ conference: "", position: [], min_games: null, sort: "PPG" });
  const change = (x) => setFilter((f) => ({ ...f, ...x }));
  const sorts = [["PPG", "Points"], ["RPG", "Rebounds"], ["APG", "Assists"], ["SPG", "Steals"], ["BPG", "Blocks"], ["MPG", "Minutes"], ["TS_PCT", "True shooting"],
    ["3P_PCT", "3P%"], ...(shell.hide_ratings ? [] : [["ovr", "Overall"]])];
  return (
    <Page path={`players${query(filter)}`}>
      {(d) => (
        <Card>
          <div className="row filters">
            <ConferenceSelect value={filter.conference} onChange={(conference) => change({ conference })} all="All conferences" />
            <Several label="Position" options={POSITIONS} value={filter.position} onChange={(position) => change({ position })} />
            <label className="field short"><span>Min. games</span>
              <input type="number" min={0} max={60} value={filter.min_games ?? d.min_games} onChange={(e) => change({ min_games: Math.max(0, Number(e.target.value) || 0) })} /></label>
            <Select label="Best at" value={filter.sort} options={sorts} onChange={(sort) => change({ sort })} />
          </div>
          <p className="quiet">{d.count} players{d.count > d.rows.length && `, the first ${d.rows.length} are shown`}</p>
          <Table key={filter.sort} tall rows={d.rows} id="player_id" columns={[NAME, teamColumn(), ...PER_GAME]} />
        </Card>
      )}
    </Page>
  );
}

function Leaders() {
  const [stat, setStat] = useState("PTS");
  return (
    <Page path={`leaders/${stat}`}>
      {(d) => (
        <Card>
          <Select label="Per game" value={stat} options={Object.entries(LEADERS)} onChange={setStat} />
          <Table rows={d.rows.map((r, i) => ({ ...r, rank: i + 1 }))} id="player_id" columns={[["rank", "Rank"], NAME, ["team", "Team", { left: true }], ["gp", "GP"],
            ["per_game", LEADERS[stat], one]]} />
          <p className="quiet">At least {d.min_games} games played.</p>
        </Card>
      )}
    </Page>
  );
}

function Past() {
  const { slug } = useCareer();
  const [name, setName] = useState("player_seasons");
  const [mine, setMine] = useState(true);
  return (
    <Card>
      <div className="row">
        <Select label="Table" value={name} options={TABLES} onChange={setName} />
        <Check label="Only my program" value={mine} onChange={setMine} />
      </div>
      <Page path={`tables/${name}?mine=${mine}`}>
        {(d) => (d.rows.length ? (
          <>
            <p className="quiet">{d.count} rows{d.count > d.rows.length && `, the last ${d.rows.length} are shown`}. <Download path={`/careers/${slug}/tables/${name}/csv`}>Download all as CSV</Download></p>
            <Table key={name} tall rows={d.rows} id="_" columns={plainColumns(d.rows, ["player_id"])} />
          </>
        ) : <p className="quiet">These tables get a season's rows when it finishes. Use the other tabs for this season so far.</p>)}
      </Page>
    </Card>
  );
}
