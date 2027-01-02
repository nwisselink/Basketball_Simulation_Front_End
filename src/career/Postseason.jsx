import { useState } from "react";
import { Bracket, regionTabs } from "../components/Bracket.jsx";
import { Card, Select, Tabs } from "../components/ui.jsx";
import { Page, PageLink, TeamLink, useCareer } from "./context.jsx";
import { PostseasonControls } from "./Home.jsx";
import { Stakes } from "./Moment.jsx";

/** One game as on a scoreboard. */
function Score({ g, event }) {
  const { shell } = useCareer();
  return (
    <li className={g.you ? "mine" : ""}>
      <small>{event}, {g.round}</small>
      {g.teams.map((t, i) => (
        <div key={i} className={`slot ${t.won ? "won" : g.played ? "lost" : ""} ${t.you ? "you" : ""}`} style={{ "--stripe": shell.teams.find((x) => x.id === t.id)?.colors[0] ?? "transparent" }}>
          <small>{t.seed ?? ""}</small><span><TeamLink id={t.id}>{t.name}</TeamLink></span><b>{t.score ?? ""}</b>
        </div>
      ))}
    </li>
  );
}

export function Scores({ games }) {
  const { shell } = useCareer();
  const names = Object.fromEntries(shell.conferences.map((c) => [c.id, c.tournament]));
  const mine = (g) => (g.you ? 0 : g.conference === shell.team.conference ? 1 : 2);
  return <ul className="scores">{[...games].sort((a, b) => mine(a) - mine(b)).map((g) => <Score key={g.id} g={g} event={g.region ?? names[g.conference]} />)}</ul>;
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
            <Stakes s={d.stakes} />
            {d.games.length === 0 ? <p className="quiet">No day-by-day record for this postseason.</p> : (
              <Tabs key={String(d.selected)} start={d.selected ? shell.tournament : "Conference tournaments"} tabs={[[shell.tournament, () => <National d={d} />],
                ["Conference tournaments", () => <Conferences d={d} />], ["Scores by day", () => <Days games={d.games} />]]} />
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
    <>
      <Select label="Date" value={day} options={days.map((d) => [d, played.includes(d) ? d : `${d} (upcoming)`])} onChange={setDay} />
      <Scores games={games.filter((g) => g.date === day)} />
    </>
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
        {now?.champion && <p className="crown"><b>Champion: {now.champion}</b></p>}
        <Bracket games={d.games.filter((g) => g.stage !== "ncaa" && g.conference === id)} label={now?.conference} />
        <p className="quiet">The winner gets an automatic bid to the {shell.tournament}. {now && `Regular season champion: ${now.regular}.`}</p>
      </Card>
      <h2>Automatic bids</h2>
      <ul className="bids">
        {d.conferences.map((c) => (
          <li key={c.id}><button type="button" aria-pressed={c.id === id} className={c.champion ? "won" : ""} onClick={() => { setId(c.id); window.scrollTo(0, 0); }}>
            <small>{c.conference}</small><b>{c.champion ?? "In progress"}</b></button></li>
        ))}
      </ul>
    </>
  );
}

function National({ d }) {
  const { shell } = useCareer();
  if (!d.selected) return <p>The field is announced when every conference tournament has finished. Until then, see what the experts expect in <PageLink to="polls">Top 25 & brackets</PageLink>.</p>;
  const games = d.games.filter((g) => g.stage === "ncaa");
  const first = games.filter((g) => g.round === "First Four");
  return (
    <>
      {d.champion && <h2 className="crown">National champion: {d.champion}</h2>}
      <p>{d.seed ? <>You are the <b>{d.seed.seed} seed</b> in the {d.seed.region}.</> : `You didn't make the ${shell.tournament} field.`}</p>
      <Card><Tabs tabs={[...regionTabs({ games: games.filter((g) => g.round !== "First Four"), regions: d.regions }), ["First Four", () => <Scores games={first} />]]} /></Card>
    </>
  );
}
