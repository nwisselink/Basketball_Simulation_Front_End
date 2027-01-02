import { useState } from "react";
import { Card, Select, Table, Tabs } from "../components/ui.jsx";
import { Page, PageLink, TeamLink, useCareer } from "./context.jsx";
import { PostseasonControls } from "./Home.jsx";

function Side({ t }) {
  const name = `${t.seed ? `(${t.seed}) ` : ""}${t.name}`;
  const team = <TeamLink id={t.id}>{name}</TeamLink>;
  return t.won ? <b>{team}</b> : team;
}

function Games({ games, date, event }) {
  const { shell } = useCareer();
  const names = Object.fromEntries(shell.conferences.map((c) => [c.id, c.tournament]));
  const rows = games.map((g, i) => ({ ...g, id: i, a: g.teams[0], b: g.teams[1], event: g.region ?? names[g.conference] }));
  return (
    <Table rows={rows} empty="No games." columns={[date && ["date", "Date", { left: true }], event && ["event", "Event", { left: true }], ["round", "Round", { left: true }],
      ["a", "Team", { left: true, fixed: true, show: (t) => <Side t={t} /> }],
      ["b", "Score", { fixed: true, show: (b, r) => (r.a.score === null || b.score === null ? "" : `${r.a.score}–${b.score}`) }],
      ["teams", "Team", { left: true, fixed: true, show: ([, t]) => <Side t={t} /> }]]} />
  );
}

export default function Postseason() {
  const { shell } = useCareer();
  return (
    <>
      <h1>Postseason</h1>
      <Page path="postseason">
        {(d) => (!d ? null : (
          <>
            {d.state && <PostseasonControls state={d.state} />}
            {d.games.length === 0 ? <p className="quiet">No day-by-day record for this postseason.</p> : (
              <Tabs start={d.selected ? shell.tournament : undefined} tabs={[["By day", () => <Days games={d.games} />],
                ["Conference tournaments", () => <Conferences d={d} />], [shell.tournament, () => <National d={d} />]]} />
            )}
          </>
        ))}
      </Page>
      {shell.phase === "regular_season" && (
        <p>The postseason hasn't started yet. See <PageLink to="polls">Top 25 & brackets</PageLink> for projections.</p>
      )}
    </>
  );
}

function Days({ games }) {
  const [picked, setDay] = useState(null);
  const days = [...new Set(games.map((g) => g.date))].sort();
  const played = days.filter((d) => games.every((g) => g.date !== d || g.played));
  const day = picked ?? played[played.length - 1] ?? days[0];
  return (
    <Card>
      <Select label="Date" value={day} options={days.map((d) => [d, played.includes(d) ? d : `${d} (upcoming)`])} onChange={setDay} />
      <Games games={games.filter((g) => g.date === day)} event />
    </Card>
  );
}

function Conferences({ d }) {
  const { shell } = useCareer();
  const [id, setId] = useState(shell.team.conference);
  const now = d.conferences.find((c) => c.id === id);
  return (
    <>
      <Card>
        <Select label="Conference" value={id} onChange={setId}
          options={[...d.conferences].sort((a, b) => a.conference.localeCompare(b.conference)).map((c) => [c.id, c.conference])} />
        {now && <h2>{shell.conferences.find((c) => c.id === id).tournament}</h2>}
        {now?.champion && <p><b>Champion:</b> {now.champion}</p>}
        <Games games={d.games.filter((g) => g.stage !== "ncaa" && g.conference === id)} date />
      </Card>
      <Card title="Champions">
        <Table rows={d.conferences} columns={[["conference", "Conference", { left: true }], ["champion", "Champion", { left: true, show: (v) => v ?? "in progress" }],
          ["regular", "Regular season", { left: true }], ["field", "Field"]]} />
      </Card>
    </>
  );
}

function National({ d }) {
  const { shell } = useCareer();
  if (!d.selected) return <p>The field is announced when every conference tournament has finished.</p>;
  return (
    <>
      {d.champion && <h2>National champion: {d.champion}</h2>}
      <p>{d.seed ? <>You are the <b>{d.seed.seed} seed</b> in the {d.seed.region}.</> : `You didn't make the ${shell.tournament} field.`}</p>
      <Tabs start={d.seed?.region} tabs={d.regions.map((region) => [region, () => <Card><Games games={d.games.filter((g) => g.region === region)} date /></Card>])} />
    </>
  );
}
