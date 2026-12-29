import { useState } from "react";
import { Card, Select, Table, Tabs } from "../components/ui.jsx";
import { Page, PageLink, teamColumn, useCareer, useConference } from "./context.jsx";
import { ConferenceSelect } from "./Standings.jsx";

export default function Media() {
  return (
    <>
      <h1>Top 25 & projected brackets</h1>
      <Tabs tabs={[["Media Top 25", () => <Poll />], ["Conference polls", () => <ConferencePolls />], ["Picks", () => <Picks />],
        ["Projected brackets", () => <Brackets />], ["Consensus & bubble", () => <Consensus />], ["Computer ratings", () => <Computer />]]} />
    </>
  );
}

const move = (r, first) => (first ? "" : r.previous === null ? "NEW" : r.previous === r.rank ? "–"
  : r.previous > r.rank ? `▲ ${r.previous - r.rank}` : `▼ ${r.rank - r.previous}`);
const expertColumns = (experts, of) => experts.map((e) => [e.id, e.name, { title: e.outlet, fixed: true, always: true, show: (_, r) => r[of][e.id] ?? "–" }]);

function Poll() {
  const [at, setAt] = useState(0);
  return (
    <Page path="polls">
      {({ polls, experts }) => {
        const poll = polls[at] ?? polls[0];
        return (
          <Card>
            <Select label="Poll" value={at} options={polls.map((p, i) => [i, p.label])} onChange={setAt} />
            <Table rows={poll.rows} id="team_id" columns={[["rank", "Rank"], ["previous", "Move", { fixed: true, show: (_, r) => move(r, poll.first) }], teamColumn(),
              ["record", "Record"], ["points", "Points"], ["first_place", "1st place"], ...expertColumns(experts, "ballots")]} />
            {poll.others.length > 0 && <p className="quiet">Others receiving votes: {poll.others.map((o) => `${o.team} ${o.points}`).join(", ")}</p>}
            <p className="quiet">A new poll comes out every week. Each expert's column is where they voted the team. Early ballots lean on preseason expectations.</p>
          </Card>
        );
      }}
    </Page>
  );
}

function ConferencePolls() {
  const { shell } = useCareer();
  const [conference, setConference] = useConference();
  const [at, setAt] = useState(0);
  return (
    <Page path={`conference-polls?conference=${conference}`}>
      {(polls) => (!polls.length ? <p>Conference polls start with the next poll.</p> : (
        <Card>
          <div className="row">
            <ConferenceSelect value={conference} onChange={setConference} />
            <Select label="Poll" value={at} options={polls.map((p, i) => [i, p.label])} onChange={setAt} />
          </div>
          <Table rows={(polls[at] ?? polls[0]).rows} id="team_id" columns={[["rank", "Rank"], teamColumn(), ["points", "Points"], ["first_place", "1st place"],
            ["preseason", "Preseason"], shell.has_games && ["standing", "Standings now"], ["conf", "Conference record"]]} />
          <p className="quiet">The preseason poll predicts the regular season order of finish.</p>
        </Card>
      ))}
    </Page>
  );
}

const Pick = ({ p }) => <span className={p.right ? "right" : ""}>{p.team}{p.right && " ✓"}</span>;
const show = { left: true, fixed: true, show: (p) => p && <Pick p={p} /> };

function Picks() {
  const [conference, setConference] = useConference();
  const titles = { preseason: "Preseason picks", bracket: "Selection Sunday picks" };
  return (
    <Page path={`picks?conference=${conference}`}>
      {(d) => (!d ? <p>The experts make their preseason picks before next season starts.</p> : (
        <>
          {Object.entries(d.national).map(([when, rows]) => (
            <Card key={when} title={`National title: ${titles[when]}`}>
              <Table rows={rows} id="expert" columns={[["expert", "Expert", { left: true }], ["champion", "Champion", show],
                ["final_four", "Final Four", { left: true, fixed: true, show: (v) => v.map((p, i) => <span key={p.team}>{i > 0 && ", "}<Pick p={p} /></span>) }]]} />
            </Card>
          ))}
          <Card title="Conference titles">
            <ConferenceSelect value={conference} onChange={setConference} />
            <Table rows={d.conference} id="expert" columns={[["expert", "Expert", { left: true }], ["regular", "Regular season", show],
              ["tournament", "Tournament (preseason)", show], d.conference[0].bracket && ["bracket", "Tournament (bracket out)", show]]} />
            <p className="quiet">✓ marks picks that came true. Everyone picks both tournaments again when the real brackets come out.</p>
          </Card>
        </>
      ))}
    </Page>
  );
}

const Seed = ({ s }) => <><small>({s.seed})</small> {s.teams.map((t) => t.name + (t.auto ? "*" : "")).join(" / ")}</>;

function Brackets() {
  const { shell } = useCareer();
  const [expert, setExpert] = useState(null);
  return (
    <Page path="polls">
      {({ experts }) => (
        <Page path="brackets">
          {(d) => {
            const who = experts.find((e) => e.id === expert) ?? experts[0];
            const p = d.projections[who.id];
            return (
              <>
                {d.selected && (
                  <Card title="How the experts did">
                    <p>The real field is out: see <PageLink to="postseason">Postseason</PageLink>. These are the final projections.</p>
                    <Table rows={d.scorecard} id="expert" columns={[["expert", "Expert", { left: true }], ["teams_right", "Teams right (of 68)"],
                      ["exact_seed", "Exact seed"], ["within_one", "Within one seed"]]} />
                  </Card>
                )}
                <Card>
                  <Select label="Expert" value={who.id} options={experts.map((e) => [e.id, e.name])} onChange={setExpert} />
                  <p><b>{who.name}</b>, <i>{who.outlet}</i>. {who.style}. {who.bio}</p>
                  <p>Your team: <b>{p.seed ? `${p.seed} seed` : "not in the field"}</b> <span className="quiet">as of {d.date}</span></p>
                  {[["Last four in", "last_four_in"], ["First four out", "first_four_out"], ["Next four out", "next_four_out"]].map(([title, key]) => (
                    <p key={key}><b>{title}:</b> {p[key].join(", ")}</p>
                  ))}
                </Card>
                <div className="halves">
                  {p.regions.map((r) => (
                    <Card key={r.name} title={r.name}>
                      <Table rows={r.games.map((g) => ({ ...g, id: g.high.seed }))} columns={[["high", "Higher seed", { left: true, fixed: true, show: (s) => <Seed s={s} /> }],
                        ["low", "Lower seed", { left: true, fixed: true, show: (s) => <Seed s={s} /> }]]} />
                    </Card>
                  ))}
                </div>
                <p className="quiet">* projected conference champion (automatic bid). Two teams with a slash meet in the First Four. The {shell.league} committee seeds the real field by SRS.</p>
              </>
            );
          }}
        </Page>
      )}
    </Page>
  );
}

function Consensus() {
  return (
    <Page path="polls">
      {({ experts }) => (
        <Page path="brackets">
          {(d) => {
            const you = d.consensus.find((r) => r.you);
            return (
              <Card>
                <p>{you ? <>You're in <b>{you.brackets} of {experts.length}</b> brackets, average seed <b>{you.average_seed.toFixed(1)}</b>.</> : "You aren't in any expert's bracket."}</p>
                <Table tall rows={d.consensus} id="team_id" columns={[teamColumn(), ["conference", "Conference", { left: true }], ["record", "Record"], ["brackets", "Brackets"],
                  ["average_seed", "Average seed", { digits: 1 }], ...expertColumns(experts, "seeds")]} />
              </Card>
            );
          }}
        </Page>
      )}
    </Page>
  );
}

function Computer() {
  const { shell } = useCareer();
  const [conference, setConference] = useState("");
  return (
    <Page path={`computer?conference=${conference}`}>
      {(d) => (
        <Card>
          {d.systems.map((s) => <p key={s.id}><b>{s.name}.</b> {s.about}</p>)}
          <ConferenceSelect value={conference} onChange={setConference} all="All conferences" />
          <Table tall rows={d.rows} id="team_id" columns={[["rank", "Rank"], teamColumn(), ["conference", "Conference", { left: true }], ["record", "Record"],
            ["average", "Average rank", { digits: 1 }],
            ...d.systems.flatMap((s) => [[`${s.id}_rank`, `${s.name} #`], [s.id, s.name, { digits: 1 }]]),
            ["sos_rank", "Schedule rank", { title: "1 = hardest opponents so far" }]]} />
          {!shell.has_games && <p className="quiet">Before the first game only Projected Power tells teams apart. The other two need results.</p>}
          <p className="quiet">The selection committee still seeds the {shell.league} field by SRS (margin adjusted for schedule), shown in Standings and on Home.</p>
        </Card>
      )}
    </Page>
  );
}
