import { useEffect, useRef, useState } from "react";
import { BoxScore, LineScore } from "../BoxScore.jsx";
import { LeadChart } from "../LeadChart.jsx";
import { Notice } from "../Notice.jsx";
import { Card, Tabs } from "../ui.jsx";
import { Bench } from "./Bench.jsx";
import { PlayByPlay } from "./PlayByPlay.jsx";
import { Scoreboard } from "./Scoreboard.jsx";
import { ShotMap } from "./ShotMap.jsx";
import { TacticsPanel } from "./TacticsPanel.jsx";

const ADVANCE = [["possession", "Next possession"], ["minute", "One minute"], ["stoppage", "To the next stoppage"],
  ["period", "To the end of the period"], ["end", "To the end"]];
const AUTO_MS = 1200;

/**
 * Coaching a game, wherever it is kept. calls: advance(until), timeout(), tactics(calls), lineup(five) and
 * substitutions(on), each a promise of the game after it. onGame gets that game. after: buttons for when it is over.
 */
export function LiveView({ game, calls, onGame, playbook, after }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [auto, setAuto] = useState(false);
  const calling = useRef(false); // one call at a time, whatever is pressed meanwhile

  async function send(call) {
    if (calling.current) return null;
    calling.current = true;
    setBusy(true);
    try {
      const next = await call();
      onGame(next);
      setError(null);
      return next;
    } catch (e) {
      setError(e.message);
      setAuto(false);
      return null;
    } finally {
      calling.current = false;
      setBusy(false);
    }
  }

  // Auto-play: one possession at a time, until something stops the game
  useEffect(() => {
    if (!auto || busy) return undefined;
    const timer = setTimeout(async () => {
      const next = await send(() => calls.advance("possession"));
      if (next && (next.stop_reason || next.finished)) setAuto(false);
    }, AUTO_MS);
    return () => clearTimeout(timer);
  });

  const us = game.teams[game.coach];
  const them = game.teams[game.coach === "home" ? "away" : "home"];
  return (
    <>
      <h1 className="hidden">{game.teams.away.name} at {game.teams.home.name}, live</h1>
      <Scoreboard game={game} />
      <div className="row controls">
        {game.finished ? after : (
          <>
            <button type="button" className="main" onClick={() => setAuto(!auto)}>{auto ? "Pause" : "Auto-play"}</button>
            {ADVANCE.map(([until, label]) => (
              <button type="button" key={until} disabled={busy || auto} onClick={() => send(() => calls.advance(until))}>{label}</button>
            ))}
            <button type="button" disabled={busy || !us.timeouts} onClick={() => send(calls.timeout)}>Timeout ({us.timeouts} left)</button>
          </>
        )}
      </div>
      <Notice error={error} />
      <div className="columns">
        <div>
          <ShotMap plays={game.plays} teams={game.teams} coach={game.coach} />
          {game.finished ? <Card><LineScore result={game.result} teams={game.teams} /></Card> : (
            <>
              <Tabs tabs={[
                [us.name, () => (
                  <Bench team={us} busy={busy} automatic={game.automatic_subs} onSub={(five) => send(() => calls.lineup(five))}
                    onAutomatic={(on) => send(() => calls.substitutions(on))} />)],
                [them.name, () => <Bench team={them} />],
                game.compare && ["Team stats", () => (
                  <Card>
                    <table className="compare">
                      <thead><tr><th>Stat</th><th>{us.name}</th><th>{them.name}</th></tr></thead>
                      <tbody>{game.compare.map(([stat, a, b]) => <tr key={stat}><th scope="row">{stat}</th><td>{a}</td><td>{b}</td></tr>)}</tbody>
                    </table>
                  </Card>)],
              ]} />
              <TacticsPanel game={game} us={us} them={them} playbook={playbook} busy={busy} onCall={(c) => send(() => calls.tactics(c))} />
            </>
          )}
        </div>
        <div>
          <Card title="Your lead"><LeadChart margins={game.margins} minutes={game.minutes} overtimes={game.overtimes} /></Card>
          <PlayByPlay plays={game.plays} teams={game.teams} />
        </div>
      </div>
      {game.finished && <BoxScore result={game.result} teams={game.teams} />}
    </>
  );
}
