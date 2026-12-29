import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { MatchupFields, useMatchup } from "../components/Matchup.jsx";
import { Notice } from "../components/Notice.jsx";

export default function LiveStart({ league }) {
  const [matchup, change] = useMatchup(league);
  const [coach, setCoach] = useState("home");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const go = useNavigate();

  async function start() {
    setBusy(true);
    setError(null);
    try {
      go(`/live/${(await api.live.start({ ...matchup, coach })).id}`);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Coach a live game</h1>
      <section className="card">
        <MatchupFields league={league} matchup={matchup} change={change} />
        <fieldset>
          <legend>You coach</legend>
          <div className="row">
            {["away", "home"].map((side) => (
              <label className="check" key={side}>
                <input type="radio" name="coach" checked={coach === side} onChange={() => setCoach(side)} />
                {league.teams.find((t) => t.id === matchup[side]).name}
              </label>
            ))}
          </div>
        </fieldset>
        <button type="button" className="main" disabled={busy} onClick={start}>Tip off</button>
      </section>
      <Notice error={error} />
    </>
  );
}
