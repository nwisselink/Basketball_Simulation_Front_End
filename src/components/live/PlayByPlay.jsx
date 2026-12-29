import { clock } from "../../format.js";

const SCORED = ["score", "free_throw", "period"];

/** Newest first. */
export function PlayByPlay({ plays, teams }) {
  return (
    <section className="card plays">
      <h2>Play-by-play</h2>
      {!plays.length && <p className="quiet">Tip-off is next.</p>}
      <ol>
        {plays.map((p, i) => (
          <li key={i} className={p.kind}>
            <time>{clock(p.clock)}</time>
            <span>
              {p.side && <b><i className="chip" style={{ background: teams[p.side].colors[0] }} />{teams[p.side].abbreviation} </b>}
              {p.text}
            </span>
            {SCORED.includes(p.kind) && <b className="score">{p.away}–{p.home}</b>}
          </li>
        )).reverse()}
      </ol>
    </section>
  );
}
