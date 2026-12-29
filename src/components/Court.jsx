// The basketball court, in feet from the rim: x from sideline to sideline, y toward half court.
import { useState } from "react";

export const FEET = 10; // units per foot
export const X = (x) => (x + 26) * FEET; // on the half court, with the rim at the bottom
export const Y = (y) => (42.75 - y) * FEET;
const THREE = 22.15;
const SIDE = 21.65; // the three-point line in the corners
const [BASELINE, HALF] = [-5.25, 41.75];
const corner = Math.sqrt(THREE ** 2 - SIDE ** 2);

/** Follows the pointer inside a .chart. */
export function useTip() {
  const [tip, setTip] = useState(null);
  const at = (text) => ({
    tabIndex: -1,
    onPointerMove: (e) => {
      const box = e.currentTarget.closest(".chart").getBoundingClientRect();
      setTip({ text, x: Math.min(e.clientX - box.left + 12, box.width - 245), y: e.clientY - box.top + 12 });
    },
    onPointerLeave: () => setTip(null),
  });
  return [at, tip && <div className="tip lines" style={{ left: Math.max(0, tip.x), top: tip.y }}>{tip.text}</div>];
}

/** One half, around a rim at 0, 0 with half court above it. over: only the lines, on top of what is drawn. */
function Lines({ over }) {
  const f = FEET;
  const arc = (r, from, to, y = 0, up = 1) => `M${from * f} ${-y * f}A${r * f} ${r * f} 0 0 ${up} ${to * f} ${-y * f}`;
  return (
    <g className={over ? "court over" : "court"}>
      <rect className="paint" x={-6 * f} y={-13.75 * f} width={12 * f} height={19 * f} />
      <path d={arc(6, -6, 6, 13.75)} />
      <path className="thin" d={arc(6, -6, 6, 13.75, 0)} />
      <path d={`M${-4 * f} ${1.25 * f}V0${arc(4, -4, 4).replace("M", "L")}V${1.25 * f}`} />
      <path d={`M${-SIDE * f} ${-BASELINE * f}V${-corner * f}A${THREE * f} ${THREE * f} 0 0 1 ${SIDE * f} ${-corner * f}V${-BASELINE * f}`} />
      <path d={arc(6, -6, 6, HALF, 0)} />
      <rect x={-25 * f} y={-HALF * f} width={50 * f} height={(HALF - BASELINE) * f} />
    </g>
  );
}

const Basket = () => (
  <g className="court">
    <path className="board" d={`M${-3 * FEET} ${1.25 * FEET}H${3 * FEET}`} />
    <circle className="rim" r={0.75 * FEET} />
  </g>
);

/** over: the lines go on top of the drawing. */
export function HalfCourt({ label, tip, over, children }) {
  const rim = `translate(${X(0)} ${Y(0)})`;
  const lines = <g transform={rim}><Lines over={over} /></g>;
  return (
    <div className="chart half-court">
      <svg viewBox="0 0 520 490" role="img" aria-label={label}>
        <rect className="floor" width="520" height="490" />
        {!over && lines}
        {children}
        {over && lines}
        <g transform={rim}><Basket /></g>
      </svg>
      {tip}
    </div>
  );
}

const EDGE = 25; // units of apron around the full court

/** Where a spot in front of the left or the right rim is on the full court. */
export const onFull = (x, y, right) => (right
  ? [EDGE + (94 + BASELINE - y) * FEET, EDGE + (25 - x) * FEET] : [EDGE + (y - BASELINE) * FEET, EDGE + (25 + x) * FEET]);

/** Both baskets, left and right. color: the home team's, around the floor. */
export function FullCourt({ label, tip, color, children }) {
  return (
    <div className="chart full-court" style={{ "--team": color }}>
      <svg viewBox={`0 0 ${94 * FEET + 2 * EDGE} ${50 * FEET + 2 * EDGE}`} role="img" aria-label={label}>
        <rect className="apron" width="100%" height="100%" />
        <rect className="wood" x={EDGE} y={EDGE} width={94 * FEET} height={50 * FEET} />
        <g transform={`translate(${onFull(0, 0, false)}) rotate(90)`}><Lines /><Basket /></g>
        <g transform={`translate(${onFull(0, 0, true)}) rotate(-90)`}><Lines /><Basket /></g>
        {children}
      </svg>
      {tip}
    </div>
  );
}
