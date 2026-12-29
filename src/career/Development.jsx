import { useState } from "react";
import { Card, Metrics, Select, Table, Tabs } from "../components/ui.jsx";
import { signed, words } from "../format.js";
import { Page, teamColumn, useCareer } from "./context.jsx";

const NAMES = { perimeter_defense: "perimeter defense", interior_defense: "inside defense", ball_handling: "handle" };
const best = (gains, n = 2) => Object.entries(gains).filter(([, v]) => v >= 0.05).sort((a, b) => b[1] - a[1]).slice(0, n)
  .map(([k, v]) => `${NAMES[k] ?? k} ${signed(v)}`).join(", ") || "–";
const LEVEL = [["ovr", "OVR", { digits: 1 }], ["potential", "POT", { digits: 1 }]];
const WHO = [["name", "Name", { left: true }], ["position", "Pos"], ["class", "Class"]];

function Trend({ gains, high, low }) {
  const y = (v) => 21 - (18 * (v - low)) / (high - low);
  const x = (i) => 3 + (84 * i) / Math.max(1, gains.length - 1);
  const last = gains[gains.length - 1];
  return (
    <svg className="spark" width="92" height="24" role="img" aria-label={`Gain by week, now ${signed(last)}`}>
      <title>{gains.map((g, i) => `Week ${i}: ${signed(g)}`).join("\n")}</title>
      <polyline points={gains.map((g, i) => `${x(i)},${y(g)}`).join(" ")} />
      <circle cx={x(gains.length - 1)} cy={y(last)} r="2.5" />
    </svg>
  );
}

export default function Development() {
  return (
    <>
      <h1>Player development</h1>
      <Page path="development">
        {(d) => {
          const mine = d.schools.find((s) => s.you);
          return (
            <>
              <Card>
                <Metrics items={[["Development rating", Math.round(mine.rating), mine.grade], ["National rank", `#${mine.rank}`],
                  ["Growth compared with average", signed(mine.growth, 0) + "%"]]} />
                <p className="quiet">How well your program develops players. 50 is average. It moves a little every year, and players taken in the NBA Draft help it.</p>
              </Card>
              <Tabs tabs={[["Your players", () => <Players d={d} />], ["Last summer", () => <Summer rows={d.report} />],
                ["Every program", () => (
                  <Card>
                    <Table tall rows={d.schools} id="team_id" columns={[["rank", "Rank"], teamColumn(), ["conference", "Conference", { left: true }],
                      ["rating", "Rating", { digits: 0 }], ["grade", "Grade", { left: true }], ["growth", "Growth", { signed: true, digits: 0 }],
                      ["drafted", "NBA picks", { title: "In this career" }]]} />
                  </Card>)]]} />
            </>
          );
        }}
      </Page>
    </>
  );
}

function Players({ d }) {
  const { act, shell } = useCareer();
  const [programs, setPrograms] = useState({}); // only what changed
  const [extra, setExtra] = useState(null); // the players with extra time
  const [practice, setPractice] = useState(null);
  const intensity = practice ?? d.intensity;
  const priority = extra ?? d.players.filter((p) => p.priority).map((p) => p.id);
  const weeks = d.players.flatMap((p) => p.trend);
  const [low, high] = [Math.min(0, ...weeks), Math.max(0.5, ...weeks)];
  const toggle = (id) => setExtra(priority.includes(id) ? priority.filter((x) => x !== id) : [...priority, id]);
  async function save(body) {
    if (await act("PUT", "training", body)) { setPrograms({}); setExtra(null); setPractice(null); }
  }
  if (d.mode === "simple") {
    return (
      <Card>
        <p className="quiet">Players improve once a year, in the offseason. For weekly practice and training programs, turn on detailed player development in Settings.</p>
        <Table rows={d.players} columns={[...WHO, ...LEVEL, ["ethic", "Work ethic", { left: true }]]} />
      </Card>
    );
  }
  const now = d.intensities[intensity];
  return (
    <Card>
      <p className="quiet">{shell.phase === "recruiting" ? "The summer's work is done: see Last summer. Next season's plan can be set after signing day." : d.editable
        ? `Pick what everybody works on and up to ${d.max_priority} players who get extra time with the staff. Players improve every week of the season, more if they play,
          and again over the summer. A program moves growth toward some ratings, it doesn't add any. Nobody grows past his potential.`
        : "Your staff runs training. Set player development to manual in Settings to do it yourself."}</p>
      {d.editable && (
        <Select label="Practice during the season" value={intensity} options={Object.keys(d.intensities)} onChange={setPractice}
          hint={`${now.text} Growth x${now.growth}, ${signed(now.points)} points per game.`} />
      )}
      <Table rows={d.players} columns={[...WHO, ...LEVEL, ["ethic", "Work ethic", { left: true }],
        ["program", "Training program", { left: true, show: (v, r) => (d.editable
          ? <Select bare label={`Program for ${r.name}`} value={programs[r.id] ?? v} options={Object.keys(d.programs)} onChange={(p) => setPrograms((x) => ({ ...x, [r.id]: p }))} />
          : v) }],
        ["priority", "Extra time", { show: (v, r) => (
          <input type="checkbox" aria-label={`Extra time for ${r.name}`} checked={priority.includes(r.id)}
            disabled={!d.editable || (!priority.includes(r.id) && priority.length >= d.max_priority)} onChange={() => toggle(r.id)} />) }],
        ["gain", "This season", { signed: true }], ["gains", "Improved most", { left: true, fixed: true, show: (v) => best(v) }],
        ["trend", "Gain by week", { fixed: true, show: (v) => <Trend gains={v} low={low} high={high} /> }]]} />
      {d.editable && (
        <div className="row bar">
          <button type="button" className="main" disabled={!Object.keys(programs).length && !extra && !practice}
            onClick={() => save({ programs: Object.fromEntries(d.players.map((p) => [p.id, programs[p.id] ?? p.program])), priority, intensity })}>Save training plan</button>
          <button type="button" title="Replaces your plan with theirs." onClick={() => save({})}>Ask the staff</button>
        </div>
      )}
      <details>
        <summary>What the programs work on</summary>
        <ul>{Object.entries(d.programs).map(([name, p]) => (
          <li key={name}><b>{name}:</b> {p.text}{p.focus.length > 0 && ` Extra: ${p.focus.map((k) => NAMES[k] ?? words(k).toLowerCase()).join(", ")}.`}</li>
        ))}</ul>
      </details>
    </Card>
  );
}

function Summer({ rows }) {
  if (!rows.length) return <p>After your first offseason, this shows how much everybody improved.</p>;
  const plus = { signed: true };
  return (
    <Card>
      <p className="quiet">Everybody who had eligibility left and didn't go pro, including players who then transferred. Class is the year he had just finished.</p>
      <Table rows={rows} id="name" columns={[...WHO, ["program", "Program", { left: true }], ["start", "A year ago", { digits: 1 }], ["season", "Season", plus],
        ["summer", "Summer", plus], ["total", "Total", plus], ["now", "After", { digits: 1 }],
        ["gains", "Improved most", { left: true, fixed: true, show: (v) => best(v, 3) }]]} />
    </Card>
  );
}
