// Next season's games outside the conference: who you ask for one, and what they would say.
import { useState } from "react";
import { Card, Metrics, Select } from "../components/ui.jsx";
import { money, words } from "../format.js";
import { ConfirmButton, Page, PageLink, TeamLink, useCareer } from "./context.jsx";
import { percent } from "./predict.js";

const SITES = [["A", "On their floor"], ["H", "At home"], ["N", "Neutral floor"]];
const WHERE = { H: "at home", A: "away", N: "neutral floor" };
const SHOWN = 30;

export default function NextSeason() {
  return <Page path="next-schedule">{(d) => <Plan d={d} />}</Page>;
}

function Plan({ d }) {
  const { shell } = useCareer();
  const [site, setSite] = useState("A");
  const [tier, setTier] = useState("");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(true);
  const [most, setMost] = useState(SHOWN);
  const free = d.room - d.games.length;
  const text = search.trim().toLowerCase();
  const rows = d.rows.filter((r) => !r.agreed && (!tier || r.tier === tier) && (!open || !r.closed) && (!text || `${r.team} ${r.conference}`.toLowerCase().includes(text)));
  return (
    <>
      <Card title={`${d.season}: games outside your conference`}>
        <Metrics items={[["Agreed", `${d.games.length} of ${d.room}`], ["Conference games", d.conference_games, "set by the league"],
          d.nil && ["NIL money from these games", money(d.pay)]]} />
        <ol className="slate" aria-label="Your schedule for next season">
          {d.games.map((g) => <Agreed key={g.team_id} g={g} />)}
          {Array.from({ length: free }, (_, i) => <li key={i} className="empty"><span>Open date</span></li>)}
        </ol>
        <p className="quiet">You have until signing day. Your staff fills the dates you leave open.{d.nil && " Play a bigger program on their floor and they pay you: it goes into next season's NIL budget."}</p>
      </Card>
      <Card title="Ask for a game">
        <div className="row filters">
          <label className="field"><span>Find a team</span><input type="search" value={search} onChange={(e) => { setSearch(e.target.value); setMost(SHOWN); }} /></label>
          <Select label="Where you'd play" value={site} options={SITES} onChange={setSite} />
          <Select label="Size of the program" value={tier} onChange={(v) => { setTier(v); setMost(SHOWN); }}
            options={[["", "All"], ...["power", "high_major", "mid_major", "low_major"].map((t) => [t, words(t) + (t === d.tier ? " (like you)" : "")])]} />
          <label className="check"><input type="checkbox" checked={open} onChange={(e) => setOpen(e.target.checked)} />Only teams you can ask</label>
        </div>
        <p className="quiet">Everybody answers once. What they say depends on how much room their schedule has and who is on it already.{shell.phase === "recruiting" && " This is your last chance before signing day."}</p>
        {!rows.length && <p>No team fits.</p>}
        <ul className="foes">{rows.slice(0, most).map((r) => <Foe key={r.team_id} r={r} site={site} />)}</ul>
        {rows.length > most && <button type="button" onClick={() => setMost(most + SHOWN)}>Show more ({rows.length - most} left)</button>}
      </Card>
    </>
  );
}

const useColor = (id) => useCareer().shell.teams.find((t) => t.id === id)?.colors[0];

function Agreed({ g }) {
  const { act } = useCareer();
  return (
    <li style={{ "--stripe": useColor(g.team_id) }}>
      <span><TeamLink id={g.team_id}>{g.team}</TeamLink></span>
      <small>{WHERE[g.agreed.site]}, No. {g.rank} now{g.agreed.pay > 0 && `, pays ${money(g.agreed.pay)}`}</small>
      <ConfirmButton className="link" sure="Call it off?" onConfirm={() => act("DELETE", `next-schedule/${g.team_id}`)}>Call off</ConfirmButton>
    </li>
  );
}

function Foe({ r, site }) {
  const { act } = useCareer();
  const [look, setLook] = useState(false);
  const offer = r.offers[site];
  return (
    <li style={{ "--stripe": useColor(r.team_id) }}>
      <div><b><TeamLink id={r.team_id}>{r.team}</TeamLink></b><small>{r.conference}, {words(r.tier).toLowerCase()}, No. {r.rank} now</small></div>
      <div>
        {r.closed ? <strong>{r.closed}</strong> : (
          <><strong>{percent(offer.chance)} to say yes</strong><i className="track" aria-hidden="true"><b style={{ width: percent(offer.chance) }} /></i></>
        )}
        <small>{r.room - r.open} of {r.room} games set{!r.closed && `. ${offer.why.join(". ")}.`} <button type="button" className="link" aria-expanded={look} onClick={() => setLook(!look)}>{look ? "Hide their schedule" : "Their schedule"}</button></small>
        {look && <Theirs id={r.team_id} />}
      </div>
      <button type="button" className="main" disabled={Boolean(r.closed)} onClick={() => act("POST", `next-schedule/${r.team_id}`, { site })}>
        Ask{offer.pay > 0 && !r.closed && ` (+${money(offer.pay)})`}</button>
    </li>
  );
}

function Theirs({ id }) {
  return (
    <Page path={`next-schedule/${id}`}>
      {(list) => <small>{list.length ? list.map((g) => `${{ H: "vs", A: "at", N: "vs (neutral)" }[g.site]} ${g.team}`).join(", ") : "Nothing is set yet."}</small>}
    </Page>
  );
}

/** A reminder on Home while there are open dates. */
export function NextSeasonLink() {
  return <PageLink to="schedule?season=next">Next season's schedule</PageLink>;
}
