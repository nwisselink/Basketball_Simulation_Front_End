import { useState } from "react";
import { Card, Check, Select, Table, Tabs } from "../components/ui.jsx";
import { height } from "../format.js";
import { Page, teamColumn, useCareer } from "./context.jsx";

const PLAYER = [["class", "Class"], ["position", "Pos"], ["height_in", "Height", { show: height }], ["ovr", "OVR", { digits: 1 }], ["potential", "POT", { digits: 1 }],
  ["ppg", "PPG", { digits: 1 }]];
const NAME = ["name", "Name", { left: true }];

export default function Draft() {
  return (
    <>
      <h1>NBA Draft</h1>
      <Page path="draft">
        {(d) => (
          <Tabs tabs={[d.projecting && ["Projected draft", () => <Projections board={d.board} />], ["Results", () => <Results drafts={d.drafts} />],
            ["By program", () => (
              <Card><Table tall rows={d.programs} id="team_id" empty="Picks by program show up here after the first draft of your career."
                columns={[teamColumn(), ...Object.keys(d.programs[0] ?? {}).filter((k) => !["team", "team_id", "you"].includes(k))
                  .map((k) => [k, k[0].toUpperCase() + k.slice(1).replaceAll("_", " "), { left: typeof d.programs[0][k] === "string" }])]} /></Card>)]]} />
        )}
      </Page>
    </>
  );
}

function Projections({ board }) {
  const { shell } = useCareer();
  const columns = [["projected", "Projected pick", { title: "Players can share a number, because not everybody ahead of them will leave." }], NAME,
    teamColumn("school", "School"), ...PLAYER, ["rpg", "RPG", { digits: 1 }], ["apg", "APG", { digits: 1 }],
    ["chance", "Chance to be in it", { show: (v) => <span className="meter"><i style={{ width: `${100 * v}%` }} />{Math.round(100 * v)}%</span> }]];
  return (
    <>
      <p className="quiet">If the draft were today. Scouts look at talent, upside, youth, size, scoring and national awards. The higher an underclassman is projected, the
        likelier he leaves after the season; players out of eligibility are always available. {shell.nil && "NIL deals keep your players around longer. "}Projections change
        every week.</p>
      <Card title="Your prospects">
        <Table rows={board.filter((r) => r.you && r.projected <= 90).map((r) => ({ ...r, you: false }))} columns={columns} empty="Nobody on your team is on the scouts' lists." />
      </Card>
      <Card title="Top prospects"><Table tall rows={board.filter((r) => r.projected <= 60)} columns={columns} /></Card>
    </>
  );
}

function Results({ drafts }) {
  const [picked, setYear] = useState(null);
  const [mine, setMine] = useState(false);
  if (!drafts.length) return <p>The draft is held when you start the offseason.</p>;
  const draft = drafts.find((d) => d.year === picked) ?? drafts[0];
  return (
    <Card>
      <div className="row">
        <Select label="Year" value={draft.year} options={drafts.map((d) => d.year)} onChange={setYear} />
        <Check label="Only my program" value={mine} onChange={setMine} />
      </div>
      <Table tall rows={draft.picks.filter((p) => !mine || p.you)} id="pick" empty={`Nobody from your program was picked in ${draft.year}.`}
        columns={[["pick", "Pick"], ["round", "Round"], ["nba_team", "Team", { left: true }], NAME, ["school", "School", { left: true }], ...PLAYER,
          ["projected", "Was projected"]]} />
    </Card>
  );
}
