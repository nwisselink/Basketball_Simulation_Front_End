import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Route, Routes, useLocation, useParams } from "react-router-dom";
import { call, finish } from "../api.js";
import { Notice } from "../components/Notice.jsx";
import { CareerContext, PageLink, usePage } from "./context.jsx";
import { dress } from "./colors.js";
import Awards from "./Awards.jsx";
import Development from "./Development.jsx";
import Draft from "./Draft.jsx";
import Gameplan from "./Gameplan.jsx";
import History from "./History.jsx";
import Home, { CoachButton } from "./Home.jsx";
import Lab from "./CareerLab.jsx";
import Live from "./Live.jsx";
import Media from "./Media.jsx";
import { Milestone } from "./Moment.jsx";
import News from "./News.jsx";
import Nil from "./Nil.jsx";
import Playbook from "./Playbook.jsx";
import Postseason from "./Postseason.jsx";
import Recruiting from "./Recruiting.jsx";
import Roster from "./Roster.jsx";
import Schedule from "./Schedule.jsx";
import Settings from "./Settings.jsx";
import Standings from "./Standings.jsx";
import Stats from "./Stats.jsx";
import Teams from "./Teams.jsx";
import Tour from "./Tour.jsx";
import { getTour, setTour } from "./tour.js";

const PAGES = [
  ["", "Home", Home], ["news", "League news", News], ["live", "Live game", Live], ["roster", "Roster & strategy", Roster],
  ["development", "Player development", Development], ["playbook", "Playbook", Playbook, (s) => s.plays], ["gameplan", "Gameplan", Gameplan, (s) => s.plays], ["schedule", "Schedule", Schedule],
  ["teams", "Teams", Teams], ["standings", "Standings", Standings], ["polls", "Top 25 & brackets", Media], ["postseason", "Postseason", Postseason],
  ["stats", "Stats", Stats], ["awards", "Awards", Awards], ["draft", "NBA Draft", Draft], ["recruiting", "Recruiting", Recruiting],
  ["nil", "NIL", Nil, (s) => s.nil], ["lab", "Analytics lab", Lab], ["history", "History", History], ["settings", "Settings", Settings],
];
// What a casual coach needs. The other pages of a section are under More.
const CASUAL = ["", "news", "live", "roster", "schedule", "teams", "standings", "postseason", "recruiting", "settings"];
// The navigation: sections, and the pages in them. The first page is the one a section opens.
const SECTIONS = [
  ["Home", [""]], ["Team", ["roster", "development", "nil", "history"]], ["Games", ["schedule", "gameplan", "playbook", "live"]], ["Recruiting", ["recruiting"]],
  ["League", ["standings", "news", "polls", "postseason", "stats", "awards", "draft", "teams"]], ["Lab", ["lab"]],
];
const PHASES = { regular_season: "Regular season", postseason: "Postseason", season_complete: "Season complete", recruiting: "Offseason" };

export default function Career() {
  const { slug } = useParams();
  return <Open key={slug} slug={slug} />;
}

function Working({ job }) {
  return (
    <div className="working" role="status">
      <div className="card">
        <b>{job.label ?? "Working"}…</b>
        {job.progress === null || job.progress === undefined ? <progress /> : <progress value={job.progress} />}
        <small>You can leave this open. It keeps going if you close the page.</small>
      </div>
    </div>
  );
}

/** The one thing to do next, whatever the time of year. */
function NextStep({ shell, job }) {
  const { data: postseason } = usePage(shell.phase === "postseason" && !shell.live ? "postseason" : null);
  if (shell.live) return <PageLink className="go" to="live">Back to the game</PageLink>;
  if (shell.phase === "season_complete") return <button type="button" className="go" onClick={() => job("offseason")}>Start the offseason</button>;
  if (shell.phase === "recruiting") return <PageLink className="go" to="recruiting">Sign your class</PageLink>;
  if (shell.phase === "postseason" && !postseason?.state?.alive) return <PageLink className="go" to="postseason">See the brackets</PageLink>;
  return <CoachButton className="go" />;
}

function TeamBar({ shell, job, now }) {
  const s = shell.summary;
  return (
    <header className="team-bar">
      <strong className="school">{shell.team.name}<br />{shell.team.mascot}</strong>
      <dl>
        <div><dd>{s.record.replace("-", "–")}</dd><dt>season</dt></div>
        <div><dd>{s.conf_record.replace("-", "–")}</dd><dt>conference</dt></div>
        <div><dd>{s.poll_rank ? `No. ${s.poll_rank}` : "Unranked"}</dd><dt>media poll</dt></div>
        <div><dd>{s.season}</dd><dt>{PHASES[shell.phase].toLowerCase()}</dt></div>
      </dl>
      <NextStep shell={shell} job={job} />
      <PageLink className={`gear${now === "settings" ? " active" : ""}`} to="settings">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.4" /><circle cx="12" cy="12" r="7" />
          <path d="M12 1.5V5M12 19v3.5M1.5 12H5M19 12h3.5M4.6 4.6l2.5 2.5M16.9 16.9l2.5 2.5M4.6 19.4l2.5-2.5M16.9 7.1l2.5-2.5" /></svg>
        <span className="hidden">Settings</span>
      </PageLink>
    </header>
  );
}

function Open({ slug }) {
  const [shell, setShell] = useState(null);
  const [version, setVersion] = useState(0);
  const [working, setWorking] = useState(null);
  const [message, setMessage] = useState(null); // {kind, text, at}
  const [error, setError] = useState(null); // the career can't be opened
  const [step, setStep] = useState(() => getTour(slug)); // of the walkthrough, null: not on
  const busy = useRef(false);
  const { pathname } = useLocation();

  const tour = useCallback((id) => { setTour(slug, id); setStep(id); window.scrollTo(0, 0); }, [slug]);
  const say = useCallback((m) => setMessage(m?.text ? { ...m, at: Date.now() } : null), []);

  const refresh = useCallback(async () => {
    let now = await call("GET", `/careers/${slug}`);
    if (now.job) { // the page was opened while something slow is still going on
      try {
        say(await finish(now.job, setWorking));
      } catch (e) {
        say({ kind: "error", text: e.message });
      } finally {
        setWorking(null);
      }
      now = await call("GET", `/careers/${slug}`);
    }
    if (now.job) return refresh();
    setShell(now);
    setVersion((v) => v + 1);
    return now;
  }, [slug, say]);

  useEffect(() => { refresh().catch((e) => setError(e.message)); }, [refresh]);
  // What was said stays until the next page
  useEffect(() => setMessage((m) => (m && Date.now() - m.at > 1500 ? null : m)), [pathname]);

  const change = useCallback(async (work, quiet) => {
    if (busy.current) return null;
    busy.current = true;
    try {
      const result = await work();
      if (!quiet) say(result);
      return result ?? {};
    } catch (e) {
      say({ kind: "error", text: e.message });
      return null;
    } finally {
      busy.current = false;
      setWorking(null);
      await refresh().catch((e) => setError(e.message));
    }
  }, [refresh, say]);

  const value = useMemo(() => ({
    slug, shell, version, refresh, startTour: () => tour("home"),
    act: (method, path, body) => change(() => call(method, `/careers/${slug}/${path}`, body)),
    job: (path, body, { quiet } = {}) => change(async () => {
      setWorking({ label: "Starting" });
      return finish(await call("POST", `/careers/${slug}/${path}`, body), setWorking);
    }, quiet),
  }), [slug, shell, version, refresh, change, tour]);

  if (error) return <><Notice error={error} /><Link className="button" to="/careers">All careers</Link></>;
  if (!shell) return working ? <Working job={working} /> : <p className="quiet">Opening the career…</p>;
  const now = pathname.split("/")[3] ?? "";
  const pages = new Map(PAGES.filter(([, , , shown]) => !shown || shown(shell)).map(([path, name]) => [path, name]));
  const sections = SECTIONS.map(([name, paths]) => [name, paths.filter((p) => pages.has(p))]);
  const here = sections.find(([, paths]) => paths.includes(now));
  const inMain = (path) => shell.mode !== "Casual" || CASUAL.includes(path) || here[1].length === 1;
  const to = (path) => `/careers/${slug}${path && `/${path}`}`;
  const links = (list) => list.map((path) => (
    <NavLink key={path} to={to(path)} end={!path}>{pages.get(path)}{path === "live" && shell.live && " •"}</NavLink>
  ));
  const [main, rest] = here ? [here[1].filter(inMain), here[1].filter((p) => !inMain(p))] : [[], []];
  const inside = here?.[1].length > 1 && (
    <>
      {links(main)}
      {rest.length > 0 && <details open={rest.includes(now)} key={rest.includes(now)}><summary>More</summary>{links(rest)}</details>}
    </>
  );
  return (
    <CareerContext.Provider value={value}>
      <div className="wears" style={dress(shell.team.colors)}>
      <TeamBar shell={shell} job={value.job} now={now} />
      <div className="career">
        <nav className="rail" aria-label="Career">
          {sections.map(([name, paths]) => (
            <div key={name}>
              <Link className={here?.[0] === name ? "section active" : "section"} to={to(paths[0])} aria-current={now === paths[0] ? "page" : undefined}>{name}</Link>
              {here?.[0] === name && inside && <div className="inside">{inside}</div>}
            </div>
          ))}
        </nav>
        <div className="page">
          {inside && <nav className="inside across" aria-label={here[0]}>{links(here[1])}</nav>}
          {step && <Tour step={step} onStep={tour} />}
          <Milestone wait={Boolean(step || working)} />
          {message && (
            <div className={`message ${message.kind}`} role={message.kind === "error" ? "alert" : "status"}>
              <p>{message.text}</p>
              <button type="button" aria-label="Close" onClick={() => setMessage(null)}>×</button>
            </div>
          )}
          <Routes>
            {PAGES.map(([path, , Element]) => <Route key={path} path={path ? `${path}/*` : "/"} element={<Element />} />)}
            <Route path="*" element={<p>There is no such page.</p>} />
          </Routes>
        </div>
      </div>
      {working && <Working job={working} />}
      </div>
    </CareerContext.Provider>
  );
}
