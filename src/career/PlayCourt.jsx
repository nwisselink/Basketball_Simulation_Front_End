// The drawing of a play: the usual signs of a coach's board. Solid arrow: a move. Dashed arrow: a pass. A bar at the end: a screen.
import { useEffect, useRef, useState } from "react";
import { FEET, HalfCourt, X, Y } from "../components/Court.jsx";

const inside = ([x, y]) => [Math.max(-24, Math.min(24, Math.round(x * 2) / 2)), Math.max(-3, Math.min(36, Math.round(y * 2) / 2))];
export const point = (p) => [X(p[0]), Y(p[1])];

/** Everything that happens, step by step: where they stand after it, who has the ball, and what to draw. As in engine/designs.py. */
export function walk(design) {
  let at = design.spots.map((s) => [...s]);
  let ball = 0;
  const out = [];
  for (const s of design.steps) {
    const lines = [];
    const phases = [];
    const move = (who, to, sign) => {
      lines.push({ who, from: at[who], to, sign });
      at = at.map((p, i) => (i === who ? to : p));
      return at;
    };
    if (s.do === "pass") {
      lines.push({ from: at[ball], to: at[s.to], sign: "pass" });
      ball = s.to;
    } else if (s.do === "handoff") {
      const giver = ball;
      const [x, y] = at[giver];
      move(s.to, [x * 0.9, y + 1], "move");
      phases.push({ at, ball });
      ball = s.to;
      move(giver, [x * 0.4, Math.max(4, y * 0.5)], "move");
    } else if (s.do === "pick" || s.do === "screen") {
      const target = s.do === "pick" ? ball : s.for;
      const [x, y] = at[target];
      const side = at[s.by][0] >= x ? 1 : -1;
      const then = s.then === "read" ? "roll" : s.then;
      const spot = [x + 2.4 * side, y - 1.2];
      if (then === "slip") {
        const [a, b] = at[s.by];
        move(s.by, [a + (spot[0] - a) * 0.65, b + (spot[1] - b) * 0.65], "line");
      } else move(s.by, spot, "screen");
      phases.push({ at, ball });
      if (s.do === "screen") move(s.for, s.at, "move");
      const end = s.do === "pick" ? { pop: [x + 9 * side, Math.max(17, y - 3)], stay: null }[then] : { pop: [x, Math.max(17, y)], stay: null }[then];
      if (end !== null) move(s.by, end ?? [2 * side, 4], "move");
      if (s.then === "read") lines.push({ who: s.by, from: spot, to: [x + 9 * side, Math.max(17, y - 3)], sign: "maybe" });
    } else if (s.do === "cut") move(s.by, s.at, "move");
    else if (s.do === "drive") move(ball, [at[ball][0] * 0.5, 14], "move");
    else move(s.by, [at[s.by][0] >= 0 ? 7.5 : -7.5, 3.5], "move");
    phases.push({ at, ball });
    out.push({ lines, phases, at, ball });
  }
  return out;
}

function Line({ from, to, sign, picked, number }) {
  const [a, b] = [point(from), point(to)];
  const far = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (far < 8) return null;
  const [ux, uy] = [(b[0] - a[0]) / far, (b[1] - a[1]) / far];
  const straight = sign === "pass" || sign === "screen" || sign === "line";
  const bend = straight ? 0 : Math.min(26, far * 0.14);
  const via = [(a[0] + b[0]) / 2 - uy * bend, (a[1] + b[1]) / 2 + ux * bend];
  const gap = sign === "pass" ? 17 : 0;
  const end = [b[0] - ux * gap, b[1] - uy * gap];
  const turn = (Math.atan2(end[1] - via[1], end[0] - via[0]) * 180) / Math.PI;
  return (
    <g className={`${picked ? "sketch picked" : "sketch"} ${sign}`}>
      <path d={`M${a}Q${via} ${end}`} />
      {sign !== "line" && <path className="end" d={sign === "screen" ? "M0 -11V11" : "M-9 -6L1 0L-9 6"} transform={`translate(${end}) rotate(${turn})`} />}
      {number && <g transform={`translate(${(a[0] + 2 * via[0] + end[0]) / 4 - uy * 13} ${(a[1] + 2 * via[1] + end[1]) / 4 + ux * 13})`}><circle r="8.5" /><text y="4" textAnchor="middle">{number}</text></g>}
    </g>
  );
}

/** Something to drag, with the mouse, a finger or the arrow keys. */
export function Handle({ at, label, onMove, onPick, className, children }) {
  const drag = useRef(null);
  const place = (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.ownerSVGElement.getScreenCTM().inverse());
    return [p.x / FEET - 26, 42.75 - p.y / FEET];
  };
  const keys = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  return (
    <g className={`handle ${className}`} transform={`translate(${point(at)})`} role="button" tabIndex={0} aria-label={`${label}. Move it with the arrow keys.`}
      onPointerDown={(e) => { const [x, y] = place(e); drag.current = [at[0] - x, at[1] - y]; e.currentTarget.setPointerCapture(e.pointerId); onPick?.(); }}
      onPointerMove={(e) => { if (drag.current) { const [x, y] = place(e); onMove(inside([x + drag.current[0], y + drag.current[1]])); } }}
      onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
      onKeyDown={(e) => { const by = keys[e.key]; if (by) { e.preventDefault(); onPick?.(); onMove(inside([at[0] + by[0], at[1] + by[1]])); } }}>
      {children}
    </g>
  );
}

const PHASE_MS = 850;

/** onChange(design): something was dragged. Without it the play is only shown. picked: the step to point out. */
export function PlayCourt({ design, picked = null, onPick, onChange }) {
  const [time, setTime] = useState(null); // ms since the play started, while it runs
  const steps = walk(design);
  const phases = [{ at: design.spots, ball: 0 }, ...steps.flatMap((s) => s.phases)];
  const long = (phases.length - 1) * PHASE_MS;
  const running = time !== null;

  useEffect(() => {
    if (!running) return undefined;
    const start = performance.now();
    let frame = requestAnimationFrame(function next(now) {
      if (now - start > long + 900) setTime(null);
      else { setTime(Math.min(long, Math.max(0, now - start))); frame = requestAnimationFrame(next); }
    });
    return () => cancelAnimationFrame(frame);
  }, [running, long]);

  let [spots, ball, carried] = [design.spots, 0, null];
  if (running) {
    const n = Math.min(phases.length - 2, Math.floor(time / PHASE_MS));
    const share = Math.min(1, time / PHASE_MS - n);
    const ease = share < 0.5 ? 2 * share * share : 1 - 2 * (1 - share) ** 2;
    const [a, b] = [phases[Math.max(0, n)], phases[Math.max(0, n) + 1]];
    const between = (p, q) => [p[0] + (q[0] - p[0]) * ease, p[1] + (q[1] - p[1]) * ease];
    spots = a.at.map((p, i) => between(p, b.at[i]));
    ball = share < 1 ? a.ball : b.ball;
    if (a.ball !== b.ball) carried = between(spots[a.ball], spots[b.ball]);
  }
  const holder = point(carried ?? spots[ball]);
  const stop = [holder[0] + (carried ? 0 : 13), holder[1] - (carried ? 0 : 13)];
  return (
    <div className="play-court">
      <HalfCourt label={`${design.name || "The play"}, drawn on the half court. The steps are listed next to it.`}>
        {!running && steps.map((s, n) => s.lines.map((l, i) => <Line key={`${n} ${i}`} {...l} picked={picked === n} number={i === 0 && n + 1} />))}
        {!running && onChange && design.steps.map((s, n) => s.at && (
          <Handle key={n} at={s.at} label={`Where step ${n + 1} ends`} className={picked === n ? "goal picked" : "goal"} onPick={() => onPick(n)}
            onMove={(at) => onChange({ ...design, steps: design.steps.map((x, i) => (i === n ? { ...x, at } : x)) })}>
            <circle r="16" fill="transparent" /><rect x="-6" y="-6" width="12" height="12" transform="rotate(45)" />
          </Handle>
        ))}
        {spots.map((at, i) => {
          const look = <><circle r="15" /><text y="5.5" textAnchor="middle">{i + 1}</text></>;
          return running || !onChange ? <g key={i} className="man" transform={`translate(${point(at)})`}>{look}</g> : (
            <Handle key={i} at={at} label={`Player ${i + 1}`} className="man" onMove={(to) => onChange({ ...design, spots: design.spots.map((x, j) => (j === i ? to : x)) })}>{look}</Handle>);
        })}
        <circle className="ball" cx={stop[0]} cy={stop[1]} r="6.5" />
      </HalfCourt>
      <button type="button" disabled={running || !steps.length} onClick={() => setTime(0)}>▶ Run it</button>
    </div>
  );
}
