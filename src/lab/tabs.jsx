// What each tab of the lab shows. ask: which dynasty and seasons it is about, see useLab.js.
import { useState } from "react";
import { Notice } from "../components/Notice.jsx";
import { Card, Metrics, Select, Slider, Table } from "../components/ui.jsx";
import { DASH, number, signed } from "../format.js";
import { useLab } from "./useLab.js";
import { AttemptBars, HeatMap, Network, ShotChart } from "./charts.jsx";

const one = { digits: 1 };
const two = { digits: 2 };
const pct = { digits: 1, unit: "%" };
const plus = { signed: true };
const left = { left: true };
const name = (label) => ["name", label, left];

/** Draws children(data), or says why there is nothing. empty: when the answer is null. */
export function Ask({ ask, tab, more, empty, children }) {
  const [data, error, loading] = useLab(ask, tab, more);
  if (error) return <Notice error={error} />;
  if (loading && data === undefined) return <p className="quiet">Working it out…</p>;
  if (data === null) return <p>{empty}</p>;
  return children(data, loading);
}

const Side = ({ ours, onChange }) => (
  <div className="tabs small">
    {[[true, "Your offense"], [false, "Your defense"]].map(([v, label]) => (
      <button type="button" key={label} aria-pressed={ours === v} aria-selected={ours === v} onClick={() => onChange(v)}>{label}</button>
    ))}
  </div>
);
const NO_POSSESSIONS = "No possession data yet. Play a game and come back.";

export const Possessions = ({ ask }) => (
  <Ask ask={ask} tab="possessions" empty={NO_POSSESSIONS}>
    {(d) => (
      <>
        <Card><Metrics items={[["Points per 100 possessions", number(d.offense, 1)], ["Allowed per 100", number(d.defense, 1)], ["Net", signed(d.offense - d.defense)],
          ["Possessions studied", d.possessions.toLocaleString()]]} /></Card>
        <Card title="What each kind of attempt is worth">
          <AttemptBars rows={d.attempts} />
          <p className="quiet">Every shot counts, also misses your team rebounded. Free throws after a made basket count with the basket. Free throws: per trip to the line.</p>
        </Card>
        <Card title="How possessions end">
          <Table rows={d.ends} id="name" columns={[name("Ends with"), ["you", "You", pct], ["opponents", "Opponents", pct]]} />
          <p className="quiet">By the last thing that happened. A miss your team rebounds doesn't end the possession.</p>
        </Card>
        <Card title="Shooting by distance">
          <Table rows={d.zones} id="name" columns={[name("Shot"), ["you_share", "Your share", pct], ["you_made", "Your FG%", pct], ["you_points", "Your points per shot", two],
            ["opp_share", "Opponent share", pct], ["opp_made", "Opponent FG%", pct], ["opp_points", "Opponent points per shot", two]]} />
        </Card>
        <Card title="Who finishes your possessions">
          <Table rows={d.finishers} id="player" columns={[["player", "Player", left], ["possessions", "Possessions"], ["share", "Share", pct], ["points", "Points each", two],
            ["turnovers", "Turnover", pct], ["rim", "Rim", pct], ["mid", "Mid-range", pct], ["three", "Three", pct]]} />
          <p className="quiet">Points each is for possessions he ended. His misses that your team rebounded aren't in it, so it runs higher than his points per shot.</p>
        </Card>
      </>
    )}
  </Ask>
);

const average = [["PTS", "Points", one], ["REB", "Rebounds", one], ["OREB", "Off.", one], ["DREB", "Def.", one], ["AST", "Assists", one], ["STL", "Steals", one], ["BLK", "Blocks", one],
  ["TOV", "Turnovers", one], ["FOULS", "Fouls", one], ["fg_pct", "FG%", pct], ["three_pct", "3P%", pct], ["ft_pct", "FT%", pct]];

/** Uploaded data: the games, and averages. */
export const Results = ({ ask }) => (
  <Ask ask={ask} tab="results">
    {(d) => (
      <>
        <Card><Metrics items={[["Record", `${d.luck.wins}-${d.luck.games - d.luck.wins}`], ["Expected wins", number(d.luck.expected, 1), "from points scored and allowed"],
          ["Games within 5 points", `${d.luck.close_wins}-${d.luck.close - d.luck.close_wins}`],
          ["Average margin", signed(d.games.reduce((sum, g) => sum + g.margin, 0) / Math.max(1, d.games.length))]]} /></Card>
        {d.teams.length > 0 && <Card title="Team averages"><Table rows={d.teams} id="side" columns={[name(""), ["games", "Games"], ...average]} /></Card>}
        {d.players.length > 0 && <Card title="Player averages"><Table rows={d.players} columns={[name("Player"), ["games", "Games"], ["MIN", "Minutes", one], ...average]} /></Card>}
        <Card title="Games">
          <Table tall rows={d.games} id="_" columns={[["season", "Season", left], ["date", "Date", left], ["site", "Site", { left: true, show: (v) => ({ H: "Home", A: "Away", N: "Neutral" })[v] }],
            ["opponent", "Opponent", left], ["us", "Result", { show: (v, g) => `${v > g.them ? "W" : "L"} ${v}-${g.them}` }], ["margin", "Margin", { signed: true, digits: 0 }]]} />
        </Card>
      </>
    )}
  </Ask>
);

/** Uploaded data: where the shots came from. */
export function Shots({ ask }) {
  const [ours, setOurs] = useState(true);
  const [player, setPlayer] = useState("");
  return (
    <>
      <Side ours={ours} onChange={(v) => { setOurs(v); setPlayer(""); }} />
      <Ask ask={ask} tab="shots" more={{ ours, player }} empty="No shots for these seasons.">
        {(d) => (!d.count ? <p>No shots {ours ? "by" : "against"} this team in the files.</p> : (
          <>
            <Card title={ours ? "Shot chart" : "Shots you allow"}>
              {ours && d.players.length > 0 && <Select label="Player" value={player} options={[["", "Everyone"], ...d.players]} onChange={setPlayer} />}
              {d.shots.length > 0 ? <ShotChart shots={d.shots} /> : <p className="quiet">The files don't say where these shots were taken.</p>}
              <p className="quiet">{d.count.toLocaleString()} shots.</p>
            </Card>
            <Card title="By distance">
              <Table rows={d.zones} id="name" columns={[name("Shot"), ["shots", "Shots"], ["share", "Share", pct], ["made", "FG%", pct], ["points", "Points per shot", two], ["quality", "Everybody", two]]} />
              <p className="quiet">Everybody: points per shot from the same kinds of spots, over all shots in the data.</p>
            </Card>
            {d.shooters.length > 0 && (
              <Card title="Shot selection and shot making">
                <Table rows={d.shooters} columns={[name("Player"), ["shots", "Shots"], ["feet", "Distance", { digits: 1, unit: " ft" }], ["quality", "Look quality", two], ["points", "Points per shot", two],
                  ["extra", "Shot making", { signed: true, digits: 2 }], ["error", "± error", two]]} />
                <p className="quiet">Look quality is what everybody scores from the same spots. It only knows the place, not the defender. Shot making is what the player adds to it.</p>
              </Card>
            )}
          </>
        ))}
      </Ask>
    </>
  );
}

const LAYERS = {
  true: [["ball", "The ball"], ["offense", "Your players"], ["defense", "Their defenders"]],
  false: [["defense", "Your defenders"], ["ball", "The ball"], ["offense", "Their players"]],
};

export function Floor({ ask }) {
  const [ours, setOurs] = useState(true);
  const [q, setQ] = useState({ lineup: "", play: "", defense: "", layer: "ball", player: "" });
  const change = (x) => setQ((now) => ({ ...now, ...x }));
  const mine = q.layer === "ball" || LAYERS[ours].find(([k]) => k === q.layer)[1].startsWith("Your");
  const blue = q.layer === "ball" ? ours : mine;
  const list = (options) => [["", "Any"], ...options.map((o) => [o.value, `${o.name} (${o.count})`])];
  return (
    <>
      <Side ours={ours} onChange={(v) => { setOurs(v); setQ({ lineup: "", play: "", defense: "", layer: v ? "ball" : "defense", player: "" }); }} />
      <Ask ask={ask} tab="floor" more={{ ours, ...q }} empty="Floor maps need games played pass by pass with the advanced engine. Turn it on in the career's Settings (for every team's games if you want to study other teams) and play on.">
        {(d) => (
          <>
            <div className="row">
              <Select label="Lineup" value={q.lineup} options={list(d.options.lineup)} onChange={(lineup) => change({ lineup, player: "" })} />
              <Select label={ours ? "Your offensive set" : "Their offensive set"} value={q.play} options={list(d.options.play)} onChange={(play) => change({ play })} />
              <Select label={ours ? "Their defense" : "Your defense"} value={q.defense} options={list(d.options.defense)} onChange={(defense) => change({ defense })} />
            </div>
            {!d.possessions ? <p>No possessions fit all of these choices. Set one of them back to Any.</p> : (
              <>
                <p className="quiet">{d.possessions.toLocaleString()} possessions and {d.touches.toLocaleString()} touches. The numbers in the lists are possessions.
                  {d.possessions < 40 && " That's a small sample."}</p>
                <div className="halves">
                  <Card title={ours ? "Heat map" : "Defensive heat map"}>
                    <div className="row">
                      <Select label="Show" value={q.layer} options={LAYERS[ours]} onChange={(layer) => change({ layer, player: "" })} />
                      {mine && <Select label="Player" value={q.player} options={[["", "Everyone"], ...d.players.map((p) => [p.value, p.name])]} onChange={(player) => change({ player })} />}
                    </div>
                    {d.heat.length ? <HeatMap rows={d.heat} ours={blue} /> : <p className="quiet">Nothing to draw for this choice.</p>}
                    <p className="quiet">{q.layer !== "ball" ? "All five at every touch, with or without the ball." : ours ? "Every catch, start and shot."
                      : "Where they have it. With a player chosen: when he is the closest defender."} The rim is at the bottom.</p>
                  </Card>
                  <Card title={ours ? "Passing network" : "Their passing network"}>
                    <Network nodes={d.nodes} edges={d.edges} ours={ours} />
                    <p className="quiet">Bigger dots: more touches. Thicker lines: more passes, toward the arrow. Everyone is roughly where he usually has it, spread out so you can
                      read it.{!ours && " Their players go by size, because every opponent is in here."}</p>
                  </Card>
                </div>
                <div className="halves">
                  <Card title="Passes from player to player">
                    <Table tall rows={d.edges} id="_" columns={[["passer", "From", left], ["receiver", "To", left], ["passes", "Passes"], ["share", "Share", pct], ["shots", "Quick shot", pct],
                      ["points", "Points per 100", { digits: 0 }]]} />
                  </Card>
                  <Card title="Where passes are caught">
                    <Table rows={d.areas} id="area" columns={[["area", "Place", left], ["passes", "Passes"], ["share", "Share", pct], ["shots", "Quick shot", pct],
                      ["points", "Points per 100", { digits: 0 }]]} />
                    <p className="quiet">Quick shot: shot right after the catch. Points per 100 counts the possessions that had such a pass. A completed pass means no turnover yet, so
                      these run higher than the team's average: compare them with each other.</p>
                  </Card>
                </div>
                <Card title="Who handles it">
                  <Table rows={d.nodes.map((n) => ({ ...n, away: (100 * n.lost) / Math.max(1, n.given + n.lost) }))} id="name" columns={[name("Player"), ["touches", "Touches"],
                    ["given", "Passes made"], ["received", "Passes caught"], ["lost", "Thrown away"], ["away", "Thrown away %", pct]]} />
                </Card>
              </>
            )}
          </>
        )}
      </Ask>
    </>
  );
}

const GRAVITY = [["offense", "Offense: where he attacks", "Where your players attack", "attacks"],
  ["defense", "Defense: where he gets attacked", "Where you get attacked", "attacks against"]];

/** Where a player attacks, next to where the other teams attack him. */
export function Gravity({ ask }) {
  const [player, setPlayer] = useState("");
  return (
    <Ask ask={ask} tab="gravity" more={{ player }} empty="Gravity maps need games from the intermediate or advanced engine. Turn one on in the career's Settings and play on.">
      {(d, loading) => (
        <>
          <Select label="Player" value={player} options={[["", "Everyone"], ...d.players.map((p) => [p.id, p.name])]} onChange={setPlayer} />
          <p className="quiet">An attack is a shot. On defense it counts for the nearest defender. The stronger the color, the more attacks from there. The rim is at the bottom.</p>
          {/* Not the old numbers under the name of the player who was just picked */}
          {loading ? <p className="quiet" role="status">Working it out…</p> : <div className="halves">
            {GRAVITY.map(([side, his, all, what]) => {
              const { attacks, points, heat, areas } = d[side];
              return (
                <Card key={side} title={player ? his : all}>
                  {!attacks ? <p className="quiet">{side === "offense" ? "No shots yet." : "No shots against him yet."}</p> : (
                    <>
                      <p>Most from: <b>{areas[0].area}</b>, {number(areas[0].share, 0)}% of {attacks.toLocaleString()} {what}. {number(points, 2)} points per attack.
                        {attacks < 40 && " That's a small sample."}</p>
                      <HeatMap rows={heat} ours={side === "offense"} what={what} label={`${player ? his : all}. The table below has the numbers.`} />
                      <Table rows={areas} id="area" columns={[["area", "Place", left], ["attacks", "Attacks"], ["share", "Share", pct], player && ["team", "Whole team", pct],
                        ["points", "Points per attack", two]]} />
                    </>
                  )}
                </Card>
              );
            })}
          </div>}
          <Card title="Who attacks, and who gets attacked">
            <Table tall rows={d.players} columns={[name("Player"), ["offense", "Attacks"], ["defense", "Attacks against"]]} />
            <p className="quiet">Pick a player at the top to see his maps. Whole team, in his tables: the share of everybody's attacks from that place.</p>
          </Card>
        </>
      )}
    </Ask>
  );
}

export const Advanced = ({ ask }) => (
  <Ask ask={ask} tab="advanced" empty="No box scores for these seasons.">
    {(d) => (
      <>
        <Card title="Four factors">
          <Table rows={d.factors} id="name" columns={[name("Factor"), ["you", "You", one], ["opponents", "Opponents", one], ["edge", "Edge", plus]]} />
          <p className="quiet">The four things that decide games, most important first, plus true shooting. A plus edge is good for you.</p>
        </Card>
        <Card title="Players">
          <Table rows={d.players} columns={[name("Player"), ["games", "Games"], ["minutes", "Minutes", one], ["usage", "Usage", pct], ["ts", "True shooting", pct],
            ["assist", "Assist", pct], ["turnover", "Turnover", pct], ["oreb", "Off. rebound", pct], ["dreb", "Def. rebound", pct], ["steal", "Steal", pct], ["block", "Block", pct],
            ["three", "Threes", pct], ["ftr", "FT rate", one], ["per40", "Points per 40", one], ["game_score", "Game score", one]]} />
          <p className="quiet">Usage: share of your plays he ends while on the floor. Assist, rebound and steal rates: share of the chances while on the floor. Block rate: share of
            opponents' two-point shots. Threes: share of his shots. FT rate: free throws per 100 shots. Game score sums up a box score; 10 is a solid game.</p>
        </Card>
        {d.impact?.length > 0 && (
          <Card title="Player impact (adjusted plus-minus)">
            <Table rows={d.impact} columns={[name("Player"), ["total", "Total", plus], ["error", "± error", one], ["offense", "Offense", plus], ["defense", "Defense", plus],
              ["possessions", "Possessions"]]} />
            <p className="quiet">Points per 100 possessions compared with your average player, after taking out who he played with and against. Plus is good on both ends. One season
              rarely beats the margin of error.</p>
          </Card>
        )}
        <Card title="Clutch and luck">
          <Metrics items={[["Clutch net rating", d.clutch.possessions ? signed(d.clutch.offense - d.clutch.defense, 0) : DASH,
            `${d.clutch.possessions} possessions, ${d.clutch.wins}-${d.clutch.games - d.clutch.wins}`], ["Games within 5 points", `${d.luck.close_wins}-${d.luck.close - d.luck.close_wins}`],
          ["Expected wins", number(d.luck.expected, 1), `you have ${d.luck.wins}`], ["Luck", `${signed(d.luck.luck)} wins`]]} />
          <p className="quiet">Clutch: the last 5 minutes and overtime with the score within 5. Expected wins come from points scored and allowed.</p>
        </Card>
        {d.deserved.length > 0 && (
          <Card title="Deserved scores">
            <Table tall rows={d.deserved} id="_" columns={[["date", "Date", left], ["opponent", "Opponent", left], ["score", "Score"], ["margin", "Margin", { signed: true, digits: 0 }],
              ["deserved", "Deserved margin", plus], ["luck", "Shot luck", plus]]} />
            <p className="quiet">The margin if every shot had counted for its real chance of going in, given the shooter, the defender and the space. The rest is luck. You won {d.stolen}{" "}
              you'd deserved to lose and lost {d.robbed} you'd deserved to win.</p>
          </Card>
        )}
      </>
    )}
  </Ask>
);

const results = (what, alone) => [name(what), !alone && ["verdict", "Verdict", left], ["possessions", "Possessions"], ["share", "Share", { digits: 0, unit: "%" }],
  ["points", "Points per 100", one], !alone && ["diff", "Difference", plus], !alone && ["error", "± error", one], ["quality", "Look quality", two], ["scored", "Points per shot", two]];
const shooting = (what) => [name(what), ["shots", "Shots"], ["feet", "Distance", { digits: 1, unit: " ft" }], ["space", "Space", { digits: 1, unit: " ft" }], ["quality", "Look quality", two],
  ["points", "Points per shot", two], ["extra", "Shot making", { signed: true, digits: 2 }], ["error", "± error", two]];

export function Playbook({ ask }) {
  const [ours, setOurs] = useState(true);
  const [player, setPlayer] = useState("");
  const [grid, setGrid] = useState("defense");
  const few = (what) => `Not enough possessions by ${what} yet.`;
  return (
    <>
      <Side ours={ours} onChange={(v) => { setOurs(v); setPlayer(""); }} />
      <Ask ask={ask} tab="playbook" more={{ ours, player }} empty="The playbook needs games from the intermediate or advanced engine. Turn one on in the career's Settings and play on.">
        {(d) => (
          <>
            <Card title={ours ? "Your plays" : "Plays run against you"}>
              <Table rows={d.plays} id="name" columns={results("Play")} empty={few("play")} />
              <p className="quiet">Points per 100 possessions, adjusted for the opponent and home court. Look quality is the points per shot an average player would score from the same spots
                with the same space.</p>
            </Card>
            <Card title={ours ? "Against each defense" : "Your defenses"}><Table rows={d.defenses} id="name" columns={results("Defense")} empty={few("defense")} /></Card>
            <Card title={ours ? "Against each way of guarding the pick" : "How you guard the pick"}>
              <Table rows={d.coverages} id="name" columns={results("Coverage")} empty={few("coverage")} />
              <p className="quiet">Switch means the two defenders traded men, whatever the coverage would have been.</p>
            </Card>
            {!ours && (
              <Card title="Your gameplans">
                <Table rows={d.focus} id="name" columns={results("Attention")} empty={few("attention")} />
                <p className="quiet">Possessions with someone on the floor you gave extra attention. You plan for good teams and stars, so compare with care.</p>
              </Card>
            )}
            {(d.grids.defense.rows.length > 0 || d.grids.coverage.rows.length > 0) && (
              <Card title="Points per 100 possessions, play by play">
                <Select label="Plays against" value={grid} options={[["defense", "Defenses"], ["coverage", "Pick coverages"]]} onChange={setGrid} />
                <Table rows={d.grids[grid].rows} id="name" columns={[name("Play"), ...d.grids[grid].columns.map((c) => [c, c, { digits: 0 }])]} />
                <p className="quiet">Empty: fewer than 20 possessions. One cell is a small sample.</p>
              </Card>
            )}
            <Card title={ours ? "Shot chart" : "Shots you allow"}>
              {ours && <Select label="Player" value={player} options={[["", "Everyone"], ...d.shooter_names]} onChange={setPlayer} />}
              {d.shots.length ? <ShotChart shots={d.shots} /> : <p className="quiet">No shots.</p>}
            </Card>
            {ours ? <Card title="Shot quality and shot making"><Table rows={d.shooters} id="name" columns={shooting("Player")} /></Card> : d.defenders.length > 0 && (
              <Card title="Your defenders">
                <Table rows={d.defenders} id="name" columns={[name("Player"), ["shots", "Shots faced"], ["space", "Space given", { digits: 1, unit: " ft" }], ["quality", "Look quality", two],
                  ["points", "Points per shot", two], ["extra", "Above average", { signed: true, digits: 2 }], ["error", "± error", two]]} />
                <p className="quiet">Shots taken with him as the nearest defender. Above average is points per shot beyond what an average shooter would score from those looks, so minus is good.</p>
              </Card>
            )}
            {player && <Card title={`How ${player} gets shots`}><Table rows={d.shot_types} id="name" columns={shooting("Shot")} /></Card>}
            <Card title="By how the shot came about">
              <Table rows={d.actions} id="name" columns={shooting("Shot")} />
              <p className="quiet">Space is the distance to the nearest defender. Shot making is points per shot beyond the look quality.</p>
            </Card>
            {d.pairs.length > 0 && <Card title="Best connections"><Table rows={d.pairs} id="_" columns={[["passer", "Passer", left], ["scorer", "Scorer", left], ["baskets", "Baskets"],
              ["points", "Points"]]} /></Card>}
            <div className="halves">
              {[["Passes", d.passes], ["Tired legs (your five)", d.tired]].map(([title, rows]) => (
                <Card key={title} title={title}><Table rows={rows} id="bucket" columns={[["bucket", "", left], ["possessions", "Possessions"], ["points", "Points per 100", one],
                  ["error", "± error", one]]} /></Card>
              ))}
            </div>
          </>
        )}
      </Ask>
    </>
  );
}

export function Lineups({ ask }) {
  const [size, setSize] = useState(5);
  const [minimum, setMinimum] = useState(100);
  const list = (rows) => rows.map((r) => `${r.players.join(", ")} (${signed(r.estimate, 0)})`).join("; ") || "nothing the sample can prove yet";
  return (
    <>
      <div className="row">
        <Select label="Group" value={size} options={[[5, "Full lineups"], [3, "Trios"], [2, "Pairs"], [1, "One player (on/off)"]]} onChange={setSize} />
        <Slider label="Minimum possessions" value={minimum} min={20} max={600} step={20} onChange={setMinimum} />
      </div>
      <Ask ask={ask} tab="lineups" more={{ size, minimum }} empty={NO_POSSESSIONS}>
        {(rows) => (!rows.length ? <p>No group has played that many possessions together. Lower the minimum.</p> : (
          <Card>
            <p><b>Works:</b> {list(rows.filter((r) => r.verdict === "Works").slice(0, 3))}</p>
            <p><b>Doesn't work:</b> {list(rows.filter((r) => r.verdict === "Doesn't work").slice(-3).reverse())}</p>
            <Table tall rows={rows} id="_" columns={[["players", "Players", { left: true, show: (v) => v.join(", ") }], ["verdict", "Verdict", left], ["estimate", "Best guess", plus],
              ["possessions", "Possessions"], ["offense", "Offense", one], ["defense", "Defense", one], ["net", "Net", plus], ["without", "Without them", plus],
              ["diff", "Difference", plus], ["error", "± error", one]]} />
            <p className="quiet">Per 100 possessions, adjusted for the opponent and home court. Difference compares the group with your team when they weren't all on the floor. A verdict needs
              the difference to clearly beat its margin of error; best guess shrinks small samples and sets the order. With many groups on the list, expect an odd one to look good or
              bad by luck.</p>
          </Card>
        ))}
      </Ask>
    </>
  );
}

const STYLE = { Works: "You match up well", "Doesn't work": "Trouble" };

export function Matchups({ ask, uploaded }) {
  const [group, setGroup] = useState(uploaded ? "everyone" : "conference");
  return (
    <Ask ask={ask} tab="matchups" more={{ group }}>
      {(d) => (
        <>
          <Card title="Results by opponent style">
            <Table rows={d.styles.map((r) => ({ ...r, record: `${r.wins}-${r.games - r.wins}` }))} id="style" empty="Not enough games yet."
              columns={[["style", "Opponents", left], ["verdict", "Verdict", { left: true, show: (v) => STYLE[v] ?? v }], ["games", "Games"], ["record", "Record"],
                ["margin", "Average margin", plus], ["extra", "Better than expected", plus], ["error", "± error", one]]} />
            <p className="quiet">Top and bottom third of all teams in each style. Better than expected takes out how good the opponents were and where you played. One game swings by 14 points
              of luck, so it takes several seasons to be sure of anything here.</p>
          </Card>
          <Card title={`Who you'd beat (${d.season})`}>
            <Select label="Opponents" value={group} onChange={setGroup}
              options={[["conference", uploaded ? "Same conference" : "My conference"], ["top", "Top 25 by rating"], ["played", uploaded ? "Teams they played" : "Teams I played"], ["everyone", "Everyone"]]} />
            <Table tall rows={d.rows} id="team" columns={[name("Team"), ["record", "Record"], ["win", "Chance to win", { digits: 0, unit: "%" }], ["margin", "Projected margin", plus],
              ["met", "This season", left]]} />
            <p className="quiet">Neutral floor, from both teams' ratings at the end of the season (or right now).</p>
          </Card>
        </>
      )}
    </Ask>
  );
}

const SHARES = ["THREE_RATE", "TOV_RATE", "OREB_RATE", "3P_PCT", "OPP_3P_PCT"];
const usual = (rows) => rows.map((r) => `${r.name} ${Math.round(r.share)}%`).join(", ") || "nothing yet";

/** more: what goes under it (the gameplan, in a career). scheme: draws what the career knows they run. */
export function Opponent({ ask, opponents, value, onChange, scheme, more }) {
  return (
    <>
      <Select label="Prepare for" value={value} options={opponents} onChange={onChange} />
      <Ask ask={ask} tab="opponent" more={{ opponent: value }}>
        {(d) => {
          const notes = d.habits.map((h) => h.note).filter(Boolean);
          return (
            <>
              <Card title="Who they are">
                {d.scheme && scheme && <p>{scheme(d.scheme)}</p>}
                {notes.length > 0 && <p><b>What stands out:</b> {notes.map((n, i) => (i ? n[0].toLowerCase() + n.slice(1) : n)).join(", ")}.</p>}
                <Table rows={d.habits} id="key" empty="They haven't played yet." columns={[["stat", "Stat", left],
                  ["value", "Value", { show: (v, r) => (SHARES.includes(r.key) && v <= 1 ? `${(100 * v).toFixed(1)}%` : v.toFixed(1)) }],
                  ["rank", "Rank", { show: (v, r) => `${v} of ${r.teams}` }], ["note", "Note", left]]} />
                {d.habits.length > 0 && <p className="quiet">Rank 1 is the highest number of all teams, good or bad.</p>}
                {d.meetings.length > 0 && (
                  <>
                    <h3>When you played them</h3>
                    <Table rows={d.meetings} id="date" columns={[["date", "Date", left], ["site", "Site"], ["us", "Result", { show: (v, m) => `${v > m.them ? "W" : "L"} ${v}-${m.them}` }],
                      ["offense", "Your points per 100", one], ["defense", "Theirs", one]]} />
                  </>
                )}
                {Object.values(d.seen).some((s) => s.length) && (
                  <p>What they ran against you: {usual(d.seen.play)}. On defense: {usual(d.seen.defense)}. On the pick: {usual(d.seen.coverage)}.</p>
                )}
              </Card>
              {[["Your plays against", d.against_defense, "Play"], ["Your defenses against", d.against_play, "Defense"]].map(([title, x, what]) => x && (
                <Card key={title} title={`${title} ${x.name}`}>
                  <Table rows={x.rows.map((r) => ({ ...r, share: 100 * r.share }))} id="name" empty="Not enough possessions yet." columns={results(what, x.rows.length === 1).filter((c) => !c || c[0] !== "share")} />
                  <p className="quiet">Against every team that did the same, adjusted for how good they were. Few possessions mean big errors.</p>
                </Card>
              ))}
              {more}
            </>
          );
        }}
      </Ask>
    </>
  );
}
