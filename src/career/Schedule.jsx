import { useSearchParams } from "react-router-dom";
import { BoxScore, LineScore } from "../components/BoxScore.jsx";
import { PlayByPlay } from "../components/live/PlayByPlay.jsx";
import { ShotMap } from "../components/live/ShotMap.jsx";
import { Card, Table, Tabs } from "../components/ui.jsx";
import { words } from "../format.js";
import { Page, teamColumn, useCareer } from "./context.jsx";
import NextSeason from "./NextSeason.jsx";

export function Games({ rows, onBox }) {
  return (
    <Table rows={rows} id="date" empty="No games scheduled." columns={[
      ["date", "Date", { left: true }], ["type", "Type", { left: true, show: (v, r) => words(v) + (r.round ? `, ${r.round}` : "") }],
      teamColumn("opponent", "Opponent", "opponent_id"), ["site", "Site", { title: "H: home, A: away, N: neutral" }], ["result", "Result"], ["score", "Score"],
      onBox && ["game_index", "", { fixed: true, show: (v) => v !== null && <button type="button" className="link" onClick={() => onBox(v)}>Box score</button> }],
    ]} />
  );
}

export default function Schedule() {
  const [params, setParams] = useSearchParams(); // ?box=<game> so Back closes it
  const { shell } = useCareer();
  const box = params.get("box");
  if (box) {
    return (
      <>
        <button type="button" onClick={() => setParams({})}>← Schedule</button>
        <Page path={`box/${box}`}>
          {(r) => (
            <>
              <h1>{r.teams.away.name} at {r.teams.home.name}</h1>
              <Card><LineScore result={r} teams={r.teams} /></Card>
              <BoxScore result={r} teams={r.teams} />
              {r.plays?.some((p) => p.shot) && <ShotMap plays={r.plays} teams={r.teams} coach={r.teams.home.id === shell.team.id ? "home" : "away"} />}
              {r.plays?.length > 0 && <details><summary>Play-by-play (you coached this one)</summary><PlayByPlay plays={r.plays} teams={r.teams} /></details>}
            </>
          )}
        </Page>
      </>
    );
  }
  return (
    <>
      <h1>Schedule</h1>
      <Tabs start={params.get("season") === "next" ? "Next season" : undefined} tabs={[
        ["This season", () => <Page path="schedule">{(rows) => <Card><Games rows={rows} onBox={(i) => { setParams({ box: i }); window.scrollTo(0, 0); }} /></Card>}</Page>],
        ["Next season", () => <NextSeason />]]} />
    </>
  );
}
