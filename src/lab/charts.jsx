// The lab's drawings, as SVG. You are blue and the opponents orange everywhere.
import { useId, useMemo, useState } from "react";
import { FEET, HalfCourt, X, Y, useTip } from "../components/Court.jsx";
import { number } from "../format.js";

/** Points per attempt, you next to the opponents. */
export function AttemptBars({ rows }) {
  const [at, tip] = useTip();
  const most = Math.max(...rows.flatMap((r) => [r.you.points, r.opponents.points]), 1);
  const [left, width, group] = [130, 640, 52];
  const x = (v) => (v / most) * (width - left - 50);
  return (
    <div className="chart">
      <p className="legend"><i className="ours" />You <i className="theirs" />Opponents</p>
      <svg viewBox={`0 0 ${width} ${rows.length * group + 24}`} role="img" aria-label="Points per attempt, by kind of attempt. The numbers are next to the bars.">
        {rows.map((r, i) => [["you", "ours", "You"], ["opponents", "theirs", "Opponents"]].map(([side, kind, name], j) => {
          const y = i * group + 6 + j * 21;
          const [w, points] = [x(r[side].points), r[side].points];
          return (
            <g key={r.name + side} {...at(`${name}, ${r.name.toLowerCase()}\n${points.toFixed(2)} points per attempt\n${r[side].count} attempts`)}>
              {j === 0 && <text x={left - 10} y={y + 24} textAnchor="end">{r.name}</text>}
              <rect x={left} y={y} width={width - left} height={20} fill="transparent" />
              {w > 0 && <path className={kind} d={`M${left} ${y}h${Math.max(0, w - 4)}q4 0 4 4v11q0 4 -4 4h${-Math.max(0, w - 4)}z`} />}
              <text className="ink" x={left + w + 6} y={y + 14}>{points.toFixed(2)}</text>
            </g>
          );
        }))}
        <line className="zero" x1={left} x2={left} y1={0} y2={rows.length * group} />
        <text x={left} y={rows.length * group + 18}>Points per attempt</text>
      </svg>
      {tip}
    </div>
  );
}

const mix = (color, share, base) => `color-mix(in oklab, var(${color}) ${Math.round(100 * share)}%, var(${base}))`;

// Hexagons with a point on top, HEX feet from the middle to a corner
const HEX = 1.55;
const [WIDE, TALL] = [Math.sqrt(3) * HEX, 1.5 * HEX];
const hexagon = (r) => `M${[0, 1, 2, 3, 4, 5].map((i) => [r * Math.sin((i * Math.PI) / 3), -r * Math.cos((i * Math.PI) / 3)].map((v) => v.toFixed(2)).join(" ")).join("L")}Z`;

/** The middle of the hexagon a spot is in. */
function hexAt(x, y) {
  const row = Math.round(y / TALL);
  const middle = (r) => {
    const shift = r % 2 ? WIDE / 2 : 0;
    return [Math.round((x - shift) / WIDE) * WIDE + shift, r * TALL];
  };
  const far = ([a, b]) => (a - x) ** 2 + (b - y) ** 2;
  return [row - 1, row, row + 1].map(middle).sort((a, b) => far(a) - far(b))[0];
}

/** shots: [{x, y, points, quality}] */
export function ShotChart({ shots }) {
  const [at, tip] = useTip();
  const cells = new Map();
  for (const s of shots) {
    const [x, y] = hexAt(s.x, s.y);
    const key = `${x.toFixed(1)},${y.toFixed(1)}`;
    const cell = cells.get(key) ?? { key, x, y, shots: 0, points: 0, quality: 0 };
    cell.shots += 1;
    cell.points += s.points;
    cell.quality += s.quality;
    cells.set(key, cell);
  }
  const all = [...cells.values()];
  const most = Math.max(3, all.map((c) => c.shots).sort((a, b) => a - b)[Math.floor(0.97 * (all.length - 1))] ?? 3); // the rim doesn't shrink the rest
  const color = (points) => {
    const from = Math.max(-1, Math.min(1, (points - 1) / 0.6));
    return mix(from < 0 ? "--series" : "--series-2", Math.abs(from), "--neutral");
  };
  return (
    <>
      <p className="legend">Points per shot: 0.4 <span className="ramp diverging" /> 1.6. Bigger hexagons: more shots.</p>
      <HalfCourt label={`Shot chart with ${shots.length} shots. The tables on this page have the numbers.`} tip={tip}>
        {all.map((c) => (
          <g key={c.key} className="hex" transform={`translate(${X(c.x)} ${Y(c.y)})`}
            {...at(`${c.shots} ${c.shots === 1 ? "shot" : "shots"} from ${Math.round(Math.hypot(c.x, c.y))} feet\n${(c.points / c.shots).toFixed(2)} points per shot\nAverage player: ${(c.quality / c.shots).toFixed(2)}`)}>
            <path d={hexagon(HEX * FEET)} fill="transparent" />
            <path className="cell" d={hexagon(HEX * FEET * (0.3 + 0.66 * Math.sqrt(Math.min(1, c.shots / most))))} style={{ fill: color(c.points / c.shots) }} />
          </g>
        ))}
      </HalfCourt>
    </>
  );
}

// ---------------------------
// Heat map: the squares blurred into one smooth picture. It is drawn twice, as a mask over the plain color and over
// a stronger one for the busiest places, so the colors stay the theme's.
// ---------------------------
const FINE = 5; // pixels per square
const BLUR = 0.75; // squares
const BUSY = 0.55; // where the stronger color starts

function blurred(rows, top) {
  const [size, left, low] = [rows[0].x2 - rows[0].x, Math.min(...rows.map((r) => r.x)), Math.min(...rows.map((r) => r.y))];
  const [wide, tall] = [Math.max(...rows.map((r) => r.x2)) - left, Math.max(...rows.map((r) => r.y2)) - low].map((v) => Math.round(v / size));
  const grid = new Float64Array(wide * tall);
  for (const r of rows) grid[Math.round((r.y - low) / size) * wide + Math.round((r.x - left) / size)] = Math.min(1.15, r.share / top);

  // How much every square counts at every pixel, along one side
  const weights = (n) => Array.from({ length: n * FINE }, (_, p) => {
    const w = Array.from({ length: n }, (__, i) => Math.exp(-(((p + 0.5) / FINE - i - 0.5) ** 2) / (2 * BLUR * BLUR)));
    const sum = w.reduce((a, b) => a + b);
    return w.map((v) => v / sum);
  });
  const [across, down] = [weights(wide), weights(tall)];
  const middle = across.map((w) => Array.from({ length: tall }, (_, j) => w.reduce((sum, v, i) => sum + v * grid[j * wide + i], 0)));

  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [wide * FINE, tall * FINE];
  const pen = canvas.getContext("2d");
  const draw = (alpha) => {
    const image = pen.createImageData(canvas.width, canvas.height);
    for (let p = 0; p < canvas.width; p += 1) {
      for (let q = 0; q < canvas.height; q += 1) {
        const heat = down[q].reduce((sum, v, j) => sum + v * middle[p][j], 0);
        const at = 4 * ((canvas.height - 1 - q) * canvas.width + p);
        image.data.fill(255, at, at + 3);
        image.data[at + 3] = Math.round(255 * Math.max(0, Math.min(1, alpha(heat))));
      }
    }
    pen.putImageData(image, 0, 0);
    return canvas.toDataURL();
  };
  return {
    box: { x: X(left), y: Y(low + tall * size), width: wide * size * FEET, height: tall * size * FEET },
    layers: [["warm", draw((heat) => heat / BUSY)], ["hot", draw((heat) => (heat - BUSY) / (1 - BUSY))]],
  };
}

/** rows: [{x, x2, y, y2, share}], a full grid of squares. what: the things that are counted. */
export function HeatMap({ rows, ours, what = "touches", label = "Heat map of the half court" }) {
  const [at, tip] = useTip();
  const id = useId();
  const busy = rows.map((r) => r.share).sort((a, b) => a - b);
  const top = Math.max(0.01, busy[Math.floor(0.99 * (busy.length - 1))] ?? 0.01);
  const { box, layers } = useMemo(() => blurred(rows, top), [rows, top]);
  return (
    <>
      <p className="legend">Share of {what}: 0% <span className={`ramp ${ours ? "blue" : "orange"}`} /> {top.toFixed(1)}% or more</p>
      <HalfCourt label={label} tip={tip} over>
        <g className={ours ? "heat blue" : "heat orange"}>
          {layers.map(([name, image]) => (
            <g key={name}>
              <mask id={id + name}><image href={image} {...box} preserveAspectRatio="none" /></mask>
              <rect className={name} {...box} mask={`url(#${id}${name})`} />
            </g>
          ))}
          {rows.filter((r) => r.share > 0).map((r) => (
            <rect key={`${r.x},${r.y}`} className="spot" x={X(r.x)} y={Y(r.y2)} width={(r.x2 - r.x) * FEET} height={(r.y2 - r.y) * FEET} rx="4"
              {...at(`${r.share.toFixed(2)}% of ${what}`)} />
          ))}
        </g>
      </HalfCourt>
    </>
  );
}

/** Who passes to whom. The two directions bend away from each other. Pointing at a player leaves only his passes. */
export function Network({ nodes, edges, ours }) {
  const [at, tip] = useTip();
  const [picked, setPicked] = useState(null);
  const place = Object.fromEntries(nodes.map((n) => [n.name, n]));
  const lines = edges.slice(0, 16);
  const most = Math.max(1, ...lines.map((e) => e.passes));
  const touches = Math.max(1, ...nodes.map((n) => n.touches));
  const radius = (n) => 9 + 14 * Math.sqrt(n.touches / touches);
  const kind = ours ? "ours" : "theirs";
  return (
    <HalfCourt label="Passing network. The table below has the numbers." tip={tip}>
      {lines.map((e) => {
        const [a, b] = [place[e.passer], place[e.receiver]];
        const [from, to] = [[X(a.x), Y(a.y)], [X(b.x), Y(b.y)]];
        const far = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
        const side = [(to[1] - from[1]) / far, (from[0] - to[0]) / far];
        const bend = 0.16 * far;
        const via = [0, 1].map((i) => (from[i] + to[i]) / 2 + bend * side[i]);
        // Stop short of the dots, along the bend
        const short = (p, gap) => { const d = Math.hypot(via[0] - p[0], via[1] - p[1]) || 1; return [0, 1].map((i) => p[i] + ((via[i] - p[i]) * Math.min(gap, d * 0.8)) / d); };
        const width = 1 + (6 * e.passes) / most;
        const head = 5 + 0.9 * width;
        const [start, tipOf] = [short(from, radius(a) + 3), short(to, radius(b) + 3)];
        const end = short(tipOf, head);
        const turn = (Math.atan2(tipOf[1] - via[1], tipOf[0] - via[0]) * 180) / Math.PI;
        const curve = `M${start}Q${via} ${end}`;
        const faded = picked && picked !== e.passer && picked !== e.receiver;
        return (
          <g key={`${e.passer}>${e.receiver}`} className={`pass ${kind}`} opacity={faded ? 0.07 : 0.3 + (0.6 * e.passes) / most}
            {...at(`${e.passer} to ${e.receiver}\n${e.passes} passes\n${number(e.shots)}% shot right away\n${number(e.points)} points per 100 possessions with it`)}>
            <path className="curve" d={curve} strokeWidth={width} />
            <path className="curve reach" d={curve} />
            <path className="head" d={`M0 0L${-1.5 * head} ${head * 0.8}Q${-1.1 * head} 0 ${-1.5 * head} ${-head * 0.8}Z`} transform={`translate(${tipOf}) rotate(${turn})`} />
          </g>
        );
      })}
      {nodes.map((n) => {
        const about = at(`${n.name}\n${n.touches} touches\n${n.given} passes made, ${n.received} caught, ${n.lost} thrown away`);
        return (
          <g key={n.name} className="player" {...about} onPointerEnter={() => setPicked(n.name)} onPointerLeave={() => { about.onPointerLeave(); setPicked(null); }}>
            <circle className={kind} cx={X(n.x)} cy={Y(n.y)} r={radius(n)} />
            <text className="halo" x={X(n.x)} y={Y(n.y) + radius(n) + 16} textAnchor="middle">{ours ? n.name.split(" ").pop() : n.name}</text>
          </g>
        );
      })}
    </HalfCourt>
  );
}
