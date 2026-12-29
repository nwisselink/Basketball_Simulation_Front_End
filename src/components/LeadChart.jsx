import { useEffect, useRef, useState } from "react";
import { clock } from "../format.js";

const HEIGHT = 200;
const PAD = { left: 44, right: 12, top: 10, bottom: 26 };
const lead = (m) => (m > 0 ? `Up ${m}` : m < 0 ? `Down ${-m}` : "Tied");

/** The coach's lead after every possession. margins: [[minutes played, lead], ...] */
export function LeadChart({ margins, minutes, overtimes }) {
  const box = useRef(null);
  const [width, setWidth] = useState(600);
  const [at, setAt] = useState(null); // index into margins
  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setWidth(Math.max(260, entry.contentRect.width)));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  const end = minutes.regulation + minutes.overtime * overtimes;
  const reach = Math.max(10, Math.ceil((Math.max(...margins.map(([, m]) => Math.abs(m))) + 1) / 10) * 10);
  const x = (minute) => PAD.left + (minute / end) * (width - PAD.left - PAD.right);
  const y = (m) => PAD.top + ((reach - m) / (2 * reach)) * (HEIGHT - PAD.top - PAD.bottom);
  const line = margins.map(([t, m], i) => (i ? `H${x(t)}V${y(m)}` : `M${x(t)} ${y(m)}`)).join("");
  const last = margins[margins.length - 1];
  const shown = at !== null && margins[at];
  const ticks = Array.from({ length: Math.floor(end / 10) + 1 }, (_, i) => i * 10);

  function follow(event) {
    const minute = ((event.clientX - box.current.getBoundingClientRect().left - PAD.left) / (width - PAD.left - PAD.right)) * end;
    let best = 0;
    margins.forEach(([t], i) => { if (Math.abs(t - minute) <= Math.abs(margins[best][0] - minute)) best = i; });
    setAt(best);
  }
  function step(event) {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!by) return;
    event.preventDefault();
    setAt((i) => Math.min(margins.length - 1, Math.max(0, (i ?? margins.length - 1) + by)));
  }

  return (
    <div className="chart" ref={box}>
      <svg width={width} height={HEIGHT} role="img" tabIndex={0} aria-label={`Your lead during the game. Now: ${lead(last[1])}.`}
        onPointerMove={follow} onPointerLeave={() => setAt(null)} onKeyDown={step} onBlur={() => setAt(null)}>
        {[reach, reach / 2, 0, -reach / 2, -reach].map((v) => (
          <g key={v}>
            <line className={v ? "grid" : "zero"} x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} />
            <text x={PAD.left - 8} y={y(v) + 4} textAnchor="end">{v > 0 ? `+${v}` : v || "Tied"}</text>
          </g>
        ))}
        {ticks.map((t) => <text key={t} x={x(t)} y={HEIGHT - 6} textAnchor="middle">{t}</text>)}
        <path className="area" d={`${line}V${y(0)}H${x(0)}Z`} />
        <path className="line" d={line} />
        {shown && <line className="crosshair" x1={x(shown[0])} x2={x(shown[0])} y1={PAD.top} y2={HEIGHT - PAD.bottom} />}
        <circle className="dot" r="4" cx={x((shown || last)[0])} cy={y((shown || last)[1])} />
      </svg>
      {shown && (
        <div className="tip" role="status" style={{ left: Math.min(width - 110, Math.max(0, x(shown[0]) + 8)) }}>
          <b>{lead(shown[1])}</b> {clock(shown[0] * 60)} played
        </div>
      )}
    </div>
  );
}
