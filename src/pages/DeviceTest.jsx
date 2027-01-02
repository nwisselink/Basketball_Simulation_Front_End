import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import { LineScore } from "../components/BoxScore.jsx";
import { Notice } from "../components/Notice.jsx";
import { Card, Metrics, Table } from "../components/ui.jsx";
import { openDevice } from "../device/device.js";
import { words } from "../format.js";

const GAMES = 5; // of every engine
const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const ms = (v) => `${v < 10 ? v.toFixed(1) : Math.round(v)} ms`;
const seconds = (v) => `${(v / 1000).toFixed(1)} s`;

/** An experiment: the same games in this browser and on the server, with the time they take. Nothing links here. */
export default function DeviceTest({ league, options }) {
  const device = useRef(null);
  const [step, setStep] = useState(null);
  const [start, setStart] = useState(null);
  const [rows, setRows] = useState([]);
  const [game, setGame] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => () => device.current?.close(), []);
  const [home, away] = league.teams;

  async function run() {
    setError(null);
    setRows([]);
    setGame(null);
    setStart(null);
    device.current?.close();
    const here = openDevice();
    device.current = here;
    try {
      setStep("Downloading the game");
      const began = performance.now();
      const zip = await api.device();
      const size = zip.byteLength / 1e6;
      const download = performance.now() - began;
      setStep("Starting Python");
      setStart({ size, download, ...await here.ask("start", { zip }) });
      for (const engine of Object.keys(options.engines)) {
        setStep(`Playing with the ${engine} engine`);
        const times = { device: [], server: [] };
        let same = 0;
        for (let seed = 1; seed <= GAMES; seed++) {
          const matchup = { home: home.id, away: away.id, engine, seed };
          const mine = await here.ask("play", { matchup });
          const asked = performance.now();
          const theirs = await api.simulate(matchup);
          times.server.push(performance.now() - asked);
          times.device.push(mine.ms);
          same += JSON.stringify(mine.result) === JSON.stringify(theirs);
          setGame(mine.result);
        }
        setRows((r) => [...r, { id: engine, engine: words(engine), device: middle(times.device), first: times.device[0], server: middle(times.server), same: `${same} of ${GAMES}` }]);
      }
    } catch (e) {
      if (device.current === here) setError(e.message);
    }
    if (device.current === here) setStep(null);
  }

  return (
    <>
      <h1>Games on this device</h1>
      <Card>
        <p>Plays {away.name} at {home.name} {GAMES} times with every engine, in this browser and on the server, and compares them. The first time downloads about 7 MB.</p>
        <button type="button" className="main" disabled={step !== null} onClick={run}>Run the test</button>
        {step && <p role="status">{step}…</p>}
      </Card>
      <Notice error={error} />
      {start && (
        <Card title="Getting ready">
          <Metrics items={[["Code and teams", seconds(start.download), `${start.size.toFixed(1)} MB from the server`], ["Python", seconds(start.python), "about 6 MB, kept by the browser"],
            ["Reading the teams", seconds(start.game)]]} />
        </Card>
      )}
      {rows.length > 0 && (
        <Card title="One game">
          <Table rows={rows} columns={[["engine", "Engine", { left: true }], ["device", "This device", { show: ms }], ["first", "Its first game", { show: ms }],
            ["server", "Server, with the trip", { show: ms }], ["same", "Exactly the same game"]]} />
          <p className="quiet">The middle of {GAMES} games.</p>
        </Card>
      )}
      {game && <Card title="The last game, played here"><LineScore result={game} teams={game.teams} /></Card>}
    </>
  );
}
