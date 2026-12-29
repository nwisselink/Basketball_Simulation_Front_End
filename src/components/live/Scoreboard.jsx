import { clock } from "../../format.js";

function Side({ team, ball, yours }) {
  const bonus = { single: "bonus", double: "double bonus" }[team.bonus];
  return (
    <div className="side" style={{ "--team": team.colors[0] }}>
      <h2>{team.name}</h2>
      <strong>{team.score}</strong>
      <small>{[yours && "You coach", ball && "Has the ball"].filter(Boolean).join(" · ") || "\u00a0"}</small>
      <small>Fouls {team.fouls}{bonus && `, shooting the ${bonus}`} · Timeouts {team.timeouts}</small>
    </div>
  );
}

export function Scoreboard({ game }) {
  const chance = Math.round(100 * game.win_probability);
  return (
    <section className="card scoreboard">
      <Side team={game.teams.away} ball={game.ball === "away"} yours={game.coach === "away"} />
      <div className="middle">
        {game.finished
          ? <strong>Final{game.overtimes > 0 && ` (${game.period})`}</strong>
          : <><span>{game.period}</span><strong>{clock(game.clock)}</strong></>}
        {!game.finished && <span>{chance}% to win</span>}
        <small>{game.finished ? "" : game.stop_reason}</small>
      </div>
      <Side team={game.teams.home} ball={game.ball === "home"} yours={game.coach === "home"} />
    </section>
  );
}
