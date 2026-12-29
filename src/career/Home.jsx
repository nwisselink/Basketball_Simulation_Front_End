import { useNavigate } from "react-router-dom";
import { Card, Metrics, Table } from "../components/ui.jsx";
import { DASH, signed, words } from "../format.js";
import { Column } from "./News.jsx";
import { PageLink, Page, teamColumn, useCareer } from "./context.jsx";
import { RecruitingNews, Signing } from "./recruiting/shared.jsx";

export function PlayButtons({ buttons }) {
  const { job } = useCareer();
  return (
    <div className="row controls">
      {buttons.filter(Boolean).map(([what, label, disabled]) => (
        what === "coach" ? <CoachButton key={what} />
          : <button type="button" key={what} disabled={disabled} onClick={() => job("play", { what })}>{label}</button>
      ))}
    </div>
  );
}

function CoachButton() {
  const { job, slug } = useCareer();
  const go = useNavigate();
  return (
    <button type="button" className="main" title="Play up to your next game and coach it live."
      onClick={async () => { if ((await job("live"))?.live) go(`/careers/${slug}/live`); }}>Coach next game</button>
  );
}

/** Where the postseason stands, with the buttons that play it. state: career_views.postseason_state. */
export function PostseasonControls({ state }) {
  const { shell } = useCareer();
  const { seed, day, alive, field_selected: selected } = state;
  const where = seed ? ` as a ${seed.seed} seed in the ${seed.region}` : "";
  const status = alive ? `You're still alive${where}.` : !selected
    ? `Your conference tournament is over. The ${shell.league} field is announced when they all finish.`
    : seed ? "You've been eliminated." : "You didn't make the field.";
  return (
    <Card title={selected ? `${shell.league} Tournament` : "Conference tournaments"}>
      <p>Next games: <b>{day}</b>. {status}</p>
      {shell.live ? <PageLink className="button main" to="live">Back to the game</PageLink> : (
        <PlayButtons buttons={[alive && ["coach"], ["postseason_day", "Play next day"], ["postseason_game", "Play to my next game", !alive],
          !selected && ["selection_sunday", "Sim to Selection Sunday"], ["postseason", "Sim rest of postseason"]]} />
      )}
    </Card>
  );
}

function Recruits({ r }) {
  if (!r) return null;
  const status = `${r.committed} of ${r.scholarships} scholarships filled`;
  if (r.auto) return <p className="quiet">Recruiting: {status}. Your assistants are recruiting for you.</p>;
  if (r.idle) {
    return <p className="callout">Recruiting: {status}, and only {Math.round(r.hours)} of your {r.total} weekly hours are in use.
      {" "}Set targets on the&nbsp;<PageLink to="recruiting">Recruiting</PageLink>&nbsp;page or turn on automatic recruiting.</p>;
  }
  return <p className="quiet">Recruiting: {status}. {Math.round(r.hours)} of {r.total} weekly hours in use on {r.targets} targets.</p>;
}

function Finished({ f }) {
  const { shell, job } = useCareer();
  return (
    <Card title={`National champion: ${f.champion}`}>
      <p>Your season: {shell.summary.record}, {f.result ? f.result : `missed the ${shell.league} Tournament`}.</p>
      {f.awards.length > 0 && (
        <p><b>Awards:</b> {f.awards.slice(0, 6).map((a) => `${a.name}: ${a.award}`).join(" · ")}
          {f.awards.length > 6 && <> · and {f.awards.length - 6} more on the <PageLink to="awards">Awards</PageLink> page</>}</p>
      )}
      {f.open_deals > 0 && (
        <p className="callout">{f.open_deals} returning players have less than they asked for in NIL money. This is your last chance to
          make deals on the&nbsp;<PageLink to="nil">NIL</PageLink>&nbsp;page before they decide.</p>
      )}
      <button type="button" className="main" onClick={() => job("offseason")}>Start the offseason</button>
    </Card>
  );
}

function Now({ d }) {
  const { shell } = useCareer();
  const s = shell.summary;
  if (shell.phase === "postseason") return <PostseasonControls state={d.postseason} />;
  if (shell.phase === "season_complete") return <Finished f={d.finished} />;
  if (shell.phase === "recruiting") {
    return (
      <Card title="Offseason">
        <p>You have {d.open_spots} open scholarships. {shell.options.auto_recruiting ? "Your assistants have made offers. Review them" : "Make offers"} on
          the Recruiting page, then sign your class.</p>
        <PageLink className="button main" to="recruiting">Go to Recruiting</PageLink>
      </Card>
    );
  }
  if (shell.live) {
    const { away, home, score } = shell.live;
    return (
      <Card title="You're coaching a game">
        <p>{away} {score.away}, {home} {score.home}</p>
        <PageLink className="button main" to="live">Back to the game</PageLink>
      </Card>
    );
  }
  return (
    <Card title="Regular season">
      <label className="season-progress">{s.rounds_played} of {s.rounds_total} dates played
        <progress value={s.rounds_played / Math.max(1, s.rounds_total)} /></label>
      <PlayButtons buttons={[["coach"], ["next_game", "Play next game"], ["next_date", "Play next date (all teams)"],
        ["regular_season", "Sim rest of regular season"]]} />
    </Card>
  );
}

const GAME = [["date", "Date", { left: true }], teamColumn("opponent", "Opponent", "opponent_id"), ["site", "Site"]];
const TYPE = ["type", "Type", { left: true, show: (v) => words(v) }];

export default function Home() {
  const { shell } = useCareer();
  const s = shell.summary;
  return (
    <>
      <h1 className="hidden">Home</h1>
      <Card>
        <Metrics items={[["Record", s.record], ["Conference", s.conf_record, `${s.conf_place} of ${s.conf_size}`],
          ["Media poll", s.poll_rank ? `#${s.poll_rank}` : "Unranked"], ["National rank (SRS)", s.srs_rank ? `#${s.srs_rank}` : DASH],
          ["Rating (SRS)", signed(s.srs)], ["Prestige", s.prestige === null ? DASH : Math.round(s.prestige)]]} />
      </Card>
      <Page path="home">
        {(d) => (
          <>
            {d[shell.phase === "postseason" ? "postseason" : shell.phase === "season_complete" ? "finished" : "played"] && <Now d={d} />}
            <Recruits r={d.recruiting} />
            {d.signing && <Card title="Signing day results"><Signing report={d.signing} /></Card>}
            {d.column && (
              <Card title={`Around the league: ${d.column.title}`} actions={<PageLink to="news">All the news</PageLink>}>
                <Column column={d.column} most={4} />
              </Card>
            )}
            <div className="halves">
              <Card title="Recent results">
                <Table rows={d.played} id="game_index" columns={[...GAME, ["result", "Result"], ["score", "Score"], TYPE]} empty="No games yet." />
              </Card>
              <Card title="Up next"><Table rows={d.upcoming} id="date" columns={[...GAME, TYPE]} empty="Nothing scheduled." /></Card>
            </div>
            {d.news.length > 0 && <Card title="Recruiting news"><RecruitingNews news={d.news} /></Card>}
          </>
        )}
      </Page>
    </>
  );
}
