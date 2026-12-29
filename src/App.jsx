import { Link, NavLink, Route, Routes } from "react-router-dom";
import { api, useLoad } from "./api.js";
import Career from "./career/Career.jsx";
import { Notice } from "./components/Notice.jsx";
import Careers from "./pages/Careers.jsx";
import Dataset from "./pages/Dataset.jsx";
import Datasets from "./pages/Datasets.jsx";
import LiveGame from "./pages/LiveGame.jsx";
import LiveStart from "./pages/LiveStart.jsx";
import NewCareer from "./pages/NewCareer.jsx";
import Simulate from "./pages/Simulate.jsx";
import Team from "./pages/Team.jsx";
import Teams from "./pages/Teams.jsx";

export default function App() {
  return (
    <>
      <header className="top">
        <Link to="/" className="brand">Basketball Simulation</Link>
        <nav aria-label="Main">
          <NavLink to="/careers">Careers</NavLink>
          <NavLink to="/simulate">Single game</NavLink>
          <NavLink to="/live">Coach one game</NavLink>
          <NavLink to="/teams">Starting teams</NavLink>
          <NavLink to="/lab">Analytics lab</NavLink>
        </nav>
      </header>
      <main>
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
          <Route path="/teams" element={<WithLeague page={Teams} />} />
          <Route path="/teams/:id" element={<Team />} />
          <Route path="*" element={<p>There is no such page. <Link to="/">Go to your careers</Link></p>} />
        </Routes>
      </main>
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
