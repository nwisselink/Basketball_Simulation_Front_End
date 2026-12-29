import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Route, Routes, useLocation, useParams } from "react-router-dom";
import { call, finish } from "../api.js";
import { Notice } from "../components/Notice.jsx";
import { CareerContext } from "./context.jsx";
import Awards from "./Awards.jsx";
import Development from "./Development.jsx";
import Draft from "./Draft.jsx";
import Gameplan from "./Gameplan.jsx";
import History from "./History.jsx";
import Home from "./Home.jsx";
import Lab from "./CareerLab.jsx";
import Live from "./Live.jsx";
import Media from "./Media.jsx";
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
// What a casual coach needs. The other pages are under More.
const CASUAL = ["", "news", "live", "roster", "schedule", "teams", "standings", "postseason", "recruiting", "settings"];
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
  const s = shell.summary;
  const pages = PAGES.filter(([, , , shown]) => !shown || shown(shell));
  const main = shell.mode === "Casual" ? pages.filter(([path]) => CASUAL.includes(path)) : pages;
  const rest = pages.filter((p) => !main.includes(p));
  const links = (list) => list.map(([path, name]) => (
    <NavLink key={path} to={`/careers/${slug}${path && `/${path}`}`} end={!path}>{name}{path === "live" && shell.live && " •"}</NavLink>
  ));
  return (
    <CareerContext.Provider value={value}>
      <div className="career" style={{ "--team": shell.team.colors[0] }}>
        <aside>
          <div className="who">
            <strong>{shell.team.name} {shell.team.mascot}</strong>
            <span>{s.record}{s.poll_rank && `, #${s.poll_rank}`}</span>
            <small>{s.season} · {PHASES[shell.phase]}</small>
          </div>
          <nav aria-label="Career">
            {links(main)}
            {rest.length > 0 && <details open={rest.some(([path]) => pathname.split("/")[3] === path)}><summary>More</summary>{links(rest)}</details>}
          </nav>
        </aside>
        <div className="page">
          {step && <Tour step={step} onStep={tour} />}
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
    </CareerContext.Provider>
  );
}
