import { useState } from "react";
import { Card, Select, Table, Tabs } from "../components/ui.jsx";
import { Page, teamColumn, useConference } from "./context.jsx";
import { ConferenceSelect } from "./Standings.jsx";

/** Winners or candidates. Columns nobody has a value for are left out. */
function Winners({ rows, first = ["award", "Award", { left: true }], empty }) {
  const columns = [first, first[0] === "season" && ["award", "Award", { left: true }], ["name", "Name", { left: true }], teamColumn(), ["class", "Class"], ["position", "Pos"],
    ...["PPG", "RPG", "APG", "SPG", "BPG"].map((k) => [k, k, { digits: 1 }]), ["record", "Record"], ["last_season", "Last season"]];
  return <Table rows={rows.map((r, i) => ({ ...r, key: i }))} id="key" empty={empty} columns={columns.filter(Boolean).filter(([k]) => rows.some((r) => r[k] !== null && r[k] !== undefined))} />;
}

export default function Awards() {
  const [conference, setConference] = useConference();
  const [race, setRace] = useState(null);
  const [preseason, setPreseason] = useState("national");
  return (
    <>
      <h1>Awards</h1>
      <Page path={`awards?conference=${conference}`}>
        {(d) => {
          const leaders = d.race.find((r) => r.award === race) ?? d.race[0];
          const pick = <ConferenceSelect value={conference} onChange={setConference} />;
          return (
            <Tabs start={d.decided ? "National" : d.race.length ? "The race" : "Preseason"} tabs={[
              ["National", () => <Card><Winners rows={d.national}
                empty="National awards are announced on Selection Sunday, and the Final Four's Most Outstanding Player after the title game. See The race for who leads." /></Card>],
              ["Conference", () => <Card>{pick}<Winners rows={d.conference} empty="Conference awards are announced when the regular season ends." /></Card>],
              ["The race", () => (
                <Card>
                  {!leaders ? <p>{d.decided ? "The votes are in. See National." : "The races start with the first games."}</p> : (
                    <>
                      <p className="quiet">Leaders if the season ended today.</p>
                      <Select label="Award" value={leaders.award} options={d.race.map((r) => r.award)} onChange={setRace} />
                      <Winners rows={leaders.rows} first={["rank", "Rank"]} />
                    </>
                  )}
                </Card>)],
              ["Preseason", () => (
                <Card>
                  {!d.preseason ? <p>Preseason awards come out before next season starts.</p> : (
                    <>
                      <div className="row">
                        <Select label="Teams" value={preseason} options={[["national", "National"], ["conference", "Conference"]]} onChange={setPreseason} />
                        {preseason === "conference" && pick}
                      </div>
                      <Winners rows={d.preseason[preseason]} />
                      <p className="quiet">Predicted before the first game from talent, last season and the strength of the team.</p>
                    </>
                  )}
                </Card>)],
              ["My program", () => (
                <>
                  <Card title="This season"><Winners rows={d.mine} empty="Nothing yet." /></Card>
                  {d.past.length > 0 && <Card title="Past seasons"><Winners rows={d.past} first={["season", "Season", { left: true }]} /></Card>}
                </>)],
            ]} />
          );
        }}
      </Page>
    </>
  );
}
