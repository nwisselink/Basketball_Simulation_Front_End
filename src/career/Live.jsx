import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, call, useLoad } from "../api.js";
import { LiveView } from "../components/live/LiveView.jsx";
import { Notice } from "../components/Notice.jsx";
import { words } from "../format.js";
import { PageLink, useCareer, usePage } from "./context.jsx";

export default function Live() {
  const { slug, job, shell } = useCareer();
  const go = useNavigate();
  const { data, error } = usePage("live");
  const playbook = useLoad(api.playbook);
  const [game, setGame] = useState(null);
  useEffect(() => setGame(data), [data]);
  const calls = useMemo(() => {
    const send = (method, path, body) => call(method, `/careers/${slug}/live/${path}`, body);
    return {
      advance: (until) => send("POST", "advance", { until }), timeout: () => send("POST", "timeout"), tactics: (c) => send("PATCH", "tactics", c),
      lineup: (players) => send("PUT", "lineup", { players }), substitutions: (automatic) => send("PUT", "substitutions", { automatic }),
    };
  }, [slug]);

  if (!shell.live) {
    return <><h1>Live game</h1><p>You aren't coaching a game. Press Coach next game on <PageLink to="">Home</PageLink>.</p></>;
  }
  if (!game || !playbook.data) return error || playbook.error ? <Notice error={error || playbook.error} /> : <p className="quiet">Loading…</p>;
  return (
    <>
      <p className="quiet">{game.date} · {words(game.event)}{game.round && `, ${game.round}`}{game.neutral && " · neutral site"}. Saved after every call.</p>
      <LiveView game={game} calls={calls} onGame={setGame} playbook={playbook.data}
        after={<button type="button" className="main" onClick={async () => { if (await job("live/finish")) go(`/careers/${slug}`); }}>Record the result</button>} />
    </>
  );
}
