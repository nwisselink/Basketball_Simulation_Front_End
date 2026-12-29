import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api.js";
import { LiveView } from "../components/live/LiveView.jsx";
import { Notice } from "../components/Notice.jsx";

/** A single game, outside of a career. */
export default function LiveGame({ options }) {
  const { id } = useParams();
  const [game, setGame] = useState(null);
  const [error, setError] = useState(null);
  const calls = useMemo(() => ({
    advance: (until) => api.live.advance(id, until),
    timeout: () => api.live.timeout(id),
    tactics: (changes) => api.live.tactics(id, changes),
    lineup: (five) => api.live.lineup(id, five),
    substitutions: (on) => api.live.substitutions(id, on),
  }), [id]);

  useEffect(() => {
    let current = true;
    setGame(null);
    setError(null);
    api.live.get(id).then((g) => current && setGame(g), (e) => current && setError(e.message));
    return () => { current = false; };
  }, [id]);

  if (error) return <><Notice error={error} /><Link className="button" to="/live">Start a new game</Link></>;
  if (!game) return <p className="quiet">Loading…</p>;
  return <LiveView key={id} game={game} calls={calls} onGame={setGame} playbook={options} after={<Link className="button main" to="/live">New game</Link>} />;
}
