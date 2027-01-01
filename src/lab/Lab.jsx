import { useState } from "react";
import { Download } from "../components/Download.jsx";
import { Notice } from "../components/Notice.jsx";
import { Card, Select, Several, Tabs } from "../components/ui.jsx";
import { Advanced, Floor, Gravity, Lineups, Matchups, Opponent, Playbook, Possessions, Results, Shots } from "./tabs.jsx";
import { useLab } from "./useLab.js";

/** url: where to ask, for a career or a dataset. exportPath(team). opponent({ask, info}): another way to draw Opponent prep, or null.
 *  remember: a name to keep the chosen team under, for the next visit. */
export function Lab({ url, version, exportPath, opponent, remember }) {
  const [team, choose] = useState(() => (remember && localStorage.getItem(remember)) || "");
  const setTeam = (t) => {
    choose(t);
    if (remember) localStorage.setItem(remember, t);
  };
  return <Dynasty key={team} url={url} version={version} team={team} setTeam={setTeam} exportPath={exportPath} opponent={opponent} />;
}

function Dynasty({ url, version, team, setTeam, exportPath, opponent }) {
  const [left, setLeft] = useState([]); // seasons that are left out
  const [all, error] = useLab({ url, version, body: { team } }, "overview");
  if (error) {
    // The remembered team can be gone, after a file was removed
    return <><Notice error={error} />{team && <button type="button" onClick={() => setTeam("")}>Start with another team</button>}</>;
  }
  if (!all) return <p className="quiet">Opening the lab…</p>;
  const own = all.team === all.own;
  const { uploaded, has } = all;
  const seasons = all.seasons.filter((s) => !left.includes(s));
  const ask = { url, version, body: { team, seasons } };
  const info = { ...all, own };
  return (
    <>
      <Card>
        <div className="row">
          <Select label={uploaded ? "Team" : "Program"} value={all.team} hint={uploaded ? "Study any team in the data." : "Study any team in the country."} onChange={(t) => setTeam(t === all.own ? "" : t)}
            options={Object.entries(all.teams).sort((a, b) => a[1].localeCompare(b[1])).map(([id, name]) => [id, name + (id === all.own && !uploaded ? " (your team)" : "")])} />
          {all.seasons.length > 1 && <Several label="Seasons" options={all.seasons} value={seasons} onChange={(now) => setLeft(all.seasons.filter((s) => !now.includes(s)))} />}
          {exportPath && all.seasons.length > 0 && <Download className="export" path={exportPath(team)}>Export dynasty file</Download>}
        </div>
        {(uploaded || !own) && <p>You're studying {all.team_name}. Everywhere below, "you" and "your" mean {all.team_name}.</p>}
        {!uploaded && all.tracked < all.games && <p className="quiet">{all.tracked} of {all.games} games have possession data. The rest were played before the lab kept them, or by a
          team whose games don't keep it.</p>}
      </Card>
      {!all.seasons.length ? <p>{all.team_name} hasn't played a game yet.</p> : !seasons.length ? <p>Pick at least one season.</p> : (
        <Tabs key={uploaded} tabs={uploaded ? [
          has.games && ["Results and averages", () => <Results ask={ask} />], has.boxes && ["Advanced stats", () => <Advanced ask={ask} />],
          has.possessions && ["Possessions", () => <Possessions ask={ask} />], has.shots && ["Shots", () => <Shots ask={ask} />],
          has.lineups && ["Lineups", () => <Lineups ask={ask} />], has.games && ["Matchups", () => <Matchups ask={ask} uploaded />],
          has.games && Object.keys(all.opponents).length > 0 && ["Opponent prep", () => <AnyOpponent ask={ask} info={info} />],
        ] : [["Possessions", () => <Possessions ask={ask} />], ["Floor maps", () => <Floor ask={ask} />], ["Gravity maps", () => <Gravity ask={ask} />], ["Advanced stats", () => <Advanced ask={ask} />],
          ["Playbook", () => <Playbook ask={ask} />], ["Lineups", () => <Lineups ask={ask} />], ["Matchups", () => <Matchups ask={ask} />],
          ["Opponent prep", () => opponent?.({ ask, info }) || <AnyOpponent ask={ask} info={info} />]]} />
      )}
    </>
  );
}

function AnyOpponent({ ask, info }) {
  const names = Object.entries(info.opponents).sort((a, b) => a[1].localeCompare(b[1]));
  const [id, setId] = useState(names[0][0]);
  return <Opponent ask={ask} opponents={names} value={id} onChange={setId} more={!info.uploaded && <p className="quiet">Gameplans are built and tested in the career they are for.</p>} />;
}
