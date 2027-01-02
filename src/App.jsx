import { Link, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { api, useLoad } from "./api.js";
import Career from "./career/Career.jsx";
import { Notice } from "./components/Notice.jsx";
import { hasLogin, useLogin } from "./login.js";
import Careers from "./pages/Careers.jsx";
import Dataset from "./pages/Dataset.jsx";
import Datasets from "./pages/Datasets.jsx";
import DeviceTest from "./pages/DeviceTest.jsx";
import { Footer, Terms, Tracking } from "./pages/Legal.jsx";
import LiveGame from "./pages/LiveGame.jsx";
import LiveStart from "./pages/LiveStart.jsx";
import Login, { Account, NewPassword } from "./pages/Login.jsx";
import NewCareer from "./pages/NewCareer.jsx";
import Simulate from "./pages/Simulate.jsx";
import Team from "./pages/Team.jsx";
import Preferences from "./pages/Preferences.jsx";
import Teams from "./pages/Teams.jsx";
import { useTracking } from "./tracking.js";

const OPEN = { "/terms": Terms, "/tracking": Tracking }; // also without a login

export default function App() {
  const { ready, user, recovering } = useLogin();
  const Open = OPEN[useLocation().pathname.replace(/\/+$/, "")];
  useTracking();
  if (hasLogin && !(user && !recovering)) {
    return (
      <>
        <header className="top"><Link to="/" className="brand">Basketball Simulation</Link></header>
        <main>{Open ? <Open /> : !ready ? <p className="quiet">Loading…</p> : user ? <NewPassword /> : <Login />}</main>
        <Footer />
      </>
    );
  }
  return <Pages key={user?.id} />; // somebody else starts afresh
}

const EXHIBITION = [["/simulate", "Single game"], ["/live", "Coach one game"], ["/teams", "Starting teams"]];

function Pages() {
  const { pathname } = useLocation();
  const exhibition = EXHIBITION.some(([path]) => pathname === path || pathname.startsWith(`${path}/`));
  return (
    <>
      <header className="top">
        <Link to="/" className="brand">Basketball Simulation</Link>
        <nav aria-label="Main">
          <NavLink to="/careers">Careers</NavLink>
          <Link to="/simulate" className={exhibition ? "active" : ""}>Exhibition</Link>
          <NavLink to="/lab">Analytics lab</NavLink>
          <NavLink to="/preferences">Preferences</NavLink>
          {hasLogin && <NavLink to="/account">Account</NavLink>}
        </nav>
      </header>
      <main>
        {exhibition && <nav className="inside-app" aria-label="Exhibition">{EXHIBITION.map(([path, name]) => <NavLink key={path} to={path}>{name}</NavLink>)}</nav>}
        <Routes>
          <Route path="/" element={<Careers />} />
          <Route path="/careers" element={<Careers />} />
          <Route path="/careers/new" element={<NewCareer />} />
          <Route path="/careers/:slug/*" element={<Career />} />
          <Route path="/lab" element={<Datasets />} />
          <Route path="/lab/:slug" element={<Dataset />} />
          <Route path="/simulate" element={<WithLeague page={Simulate} />} />
          <Route path="/live" element={<WithLeague page={LiveStart} />} />
          <Route path="/live/:id" element={<WithLeague page={LiveGame} />} />
          <Route path="/device-test" element={<WithLeague page={DeviceTest} />} />
          <Route path="/teams" element={<WithLeague page={Teams} />} />
          <Route path="/teams/:id" element={<Team />} />
          <Route path="/preferences" element={<Preferences />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/tracking" element={<Tracking />} />
          {hasLogin && <Route path="/account" element={<Account />} />}
          <Route path="*" element={<p>There is no such page. <Link to="/">Go to your careers</Link></p>} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}

/** Pages about single games share the starting rosters. They are read once. */
let loaded = null;
const league = () => {
  loaded ??= Promise.all([api.teams(), api.options()]).catch((e) => { loaded = null; throw e; });
  return loaded;
};

function WithLeague({ page: Page }) {
  const { data, error } = useLoad(league);
  if (!data) return error ? <Notice error={error} /> : <p className="quiet">Loading the league…</p>;
  return <Page league={data[0]} options={data[1]} />;
}
