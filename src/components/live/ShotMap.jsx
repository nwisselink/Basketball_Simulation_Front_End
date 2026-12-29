import { useState } from "react";
import { clock } from "../../format.js";
import { FullCourt, onFull, useTip } from "../Court.jsx";
import { Card, Select } from "../ui.jsx";

const CROSS = "M-6 -6L6 6M6 -6L-6 6";

function Line({ team, shots, blue }) {
  const count = (of) => `${of.filter((p) => p.shot.made).length}–${of.length}`;
  return (
    <div>
      <b><i style={{ background: `var(${blue ? "--series" : "--series-2"})` }} />{team.name}</b>
      <small>Shots {count(shots)} · Threes {count(shots.filter((p) => p.shot.value === 3))}</small>
    </div>
  );
}

/** Every shot of a game on the court. The visitors shoot at the left basket and the home team at the right one, all game. */
export function ShotMap({ plays, teams, coach }) {
  const [at, tip] = useTip();
  const [player, setPlayer] = useState("");
  const [period, setPeriod] = useState("");
  const all = plays.filter((p) => p.shot);
  const last = all[all.length - 1];
  const names = new Map(all.map((p) => [p.shot.player, `${p.shot.name} (${teams[p.side].abbreviation})`]));
  const shown = all.filter((p) => (!player || p.shot.player === player) && (!period || p.period_name === period));
  const of = (side) => shown.filter((p) => p.side === side);
  return (
    <Card title="Shots" className="shots" actions={(
      <>
        <Select bare label="Player" value={player} options={[["", "All players"], ...[...names].sort((a, b) => a[1].localeCompare(b[1]))]} onChange={setPlayer} />
        <Select bare label="Period" value={period} options={[["", "Whole game"], ...new Set(all.map((p) => p.period_name))]} onChange={setPeriod} />
      </>
    )}>
      <div className="shot-sides">
        {["away", "home"].map((side) => <Line key={side} team={teams[side]} shots={of(side)} blue={side === coach} />)}
      </div>
      <FullCourt color={teams.home.colors[0]} tip={tip} label={`Shot map with ${shown.length} shots. The play-by-play lists them all.`}>
        {shown.map((p) => {
          const s = p.shot;
          return (
            <g key={all.indexOf(p)} className={`shot ${p.side === coach ? "us" : "them"} ${p === last ? "new" : ""}`} transform={`translate(${onFull(s.x, s.y, p.side === "home")})`}
              {...at(`${p.text}\n${p.period_name}, ${clock(p.clock)} left\n${teams.away.abbreviation} ${p.away}, ${teams.home.abbreviation} ${p.home}`)}>
              <g className="mark">
                <circle r="13" fill="transparent" />
                {s.made ? <circle className="make" r="8" /> : <path className="miss" d={CROSS} />}
                {p === last && <circle className="last" r="14" />}
              </g>
            </g>
          );
        })}
      </FullCourt>
      <p className="legend latest">
        <svg className="key" viewBox="-8 -8 16 16" aria-hidden="true"><circle r="6.5" fill="currentColor" /></svg>Made
        <svg className="key" viewBox="-8 -8 16 16" aria-hidden="true"><path d={CROSS} stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>Missed
        {last && <><svg className="key" viewBox="-8 -8 16 16" aria-hidden="true"><circle r="6.5" fill="none" stroke="currentColor" strokeWidth="2" /></svg>Latest shot</>}
        {all.some((p) => p.shot.guess) && ". The simple engine only knows how far away a shot was, so the angle is a guess."}
      </p>
    </Card>
  );
}
