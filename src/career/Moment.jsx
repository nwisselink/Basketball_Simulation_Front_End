// Where the year stands: the steps of a season, the milestone that was just reached, and what the next game is about.
import { useEffect, useRef, useState } from "react";
import { PageLink, useCareer } from "./context.jsx";
import { percent } from "./predict.js";

const look = (m) => (m.kind === "title" ? "gold" : m.kind);
const key = (slug) => `moment:${slug}`;
function seen(slug) { try { return localStorage.getItem(key(slug)); } catch { return null; } }
function remember(slug, id) { try { localStorage.setItem(key(slug), id); } catch { /* no storage: it shows again on the next visit */ } }

/** The year as a line, with how each part of it went. */
export function Steps() {
  const { steps } = useCareer().shell;
  return (
    <ol className="year" aria-label="The year so far">
      {steps.map((s) => (
        <li key={s.name} className={`${s.state} ${s.kind ?? ""}`} aria-current={s.state === "now" ? "step" : undefined}>
          <b>{s.name}</b><small>{s.text ?? (s.state === "now" ? "Now" : "")}</small>
        </li>
      ))}
    </ol>
  );
}

function Words({ m }) {
  return (
    <>
      {m.text.map((t) => <p key={t}>{t}</p>)}
      <h3>What happens now</h3>
      <ul>{m.after.map((t) => <li key={t}>{t}</li>)}</ul>
    </>
  );
}

/** Over the page, once for every milestone. Not during the walkthrough, which starts the first season. */
export function Milestone({ wait }) {
  const { shell, slug } = useCareer();
  const m = shell.moment;
  const [closed, setClosed] = useState(() => seen(slug));
  const box = useRef(null);
  const show = Boolean(m) && m.key !== closed && !wait && !shell.live;
  useEffect(() => {
    const dialog = box.current;
    if (show && dialog && !dialog.open) dialog.showModal();
  }, [show, m?.key]);
  if (!show) return null;
  const close = () => { remember(slug, m.key); setClosed(m.key); };
  return (
    <dialog ref={box} key={m.key} className={`milestone ${look(m)}`} aria-labelledby="milestone" onClose={close}>
      <header>
        <p>{m.eyebrow}</p>
        <h2 id="milestone">{m.title}</h2>
        {m.over && <strong>{shell.team.name}: {shell.summary.record.replace("-", "–")}</strong>}
      </header>
      <div className="words">
        <Words m={m} />
        <div className="row bar">
          <button type="button" className="main" onClick={close}>Continue</button>
          {m.go && <span onClick={close}><PageLink className="button" to={m.go[0]}>{m.go[1]}</PageLink></span>}
        </div>
      </div>
    </dialog>
  );
}

/** The same milestone on Home, for as long as it is the latest thing that happened. */
export function MomentCard() {
  const { moment: m } = useCareer().shell;
  if (!m) return null;
  return (
    <section className={`moment ${look(m)}`}>
      <p>{m.eyebrow}</p>
      <h2>{m.title}</h2>
      <Words m={m} />
    </section>
  );
}

const seeds = (x) => (!x.seeds ? "No bid" : x.seeds[0] === x.seeds[1] ? `${x.seeds[0]} seed` : `${x.seeds[0]} to ${x.seeds[1]} seed`);
const bid = (x) => (x.bid > 0.995 ? "You're in" : x.bid < 0.005 ? "You're out" : `${percent(x.bid)} chance to get in`);

function Side({ title, x, kind, note }) {
  return (
    <div className={`if ${kind}`}>
      <span>{title}</span>
      <strong>{bid(x)}</strong>
      <b>{x.bid < 0.005 ? "No seed" : `${x.bid > 0.995 ? "As" : "Then as"} a ${seeds(x)}`}</b>
      {note && <small>{note}</small>}
    </div>
  );
}

/** What is at stake in the next postseason game. s: career_moments.stakes. */
export function Stakes({ s }) {
  if (!s) return null;
  const against = s.opponent ? `against ${s.opponent}` : "against a team that is still to be decided";
  if (s.kind === "ncaa") {
    return (
      <section className="stakes">
        <h2>What's at stake: {s.round} {against}</h2>
        <div className="ifs">
          <div className="if win"><span>Win</span><strong>{s.win ? `On to the ${s.win}` : "National champions"}</strong></div>
          <div className="if lose"><span>Lose</span><strong>Your season is over</strong></div>
        </div>
      </section>
    );
  }
  const note = <p className="quiet"><small>From playing the rest of every conference tournament 150 times over. The committee gives each tournament champion a bid and
    picks the other teams by SRS. It can move a team by a seed line or two to keep conference teams apart.</small></p>;
  if (!s.win) {
    return (
      <section className="stakes">
        <h2>{s.champion ? `You have your bid to the ${s.goal}` : `Your chances for the ${s.goal}`}</h2>
        <div className="ifs"><Side title={s.champion ? "Automatic bid" : "If the committee picks you"} x={s.now} kind={s.now.bid > 0.5 ? "win" : "lose"}
          note="It depends on the other conference tournaments now." /></div>
        {note}
      </section>
    );
  }
  return (
    <section className="stakes">
      <h2>What's at stake: {s.round} {against}</h2>
      <div className="ifs">
        <Side title="Win" x={s.win} kind="win" note={s.final ? `Champions get an automatic bid to the ${s.goal}.` : `And you play on. Win the ${s.tournament} and you're in, whatever else happens.`} />
        <Side title="Lose" x={s.lose} kind="lose" note={`You're out of the ${s.tournament}${s.lose.bid < 0.005 ? ", and your season is as good as over." : ", and wait for the committee."}`} />
      </div>
      <ol className="road" aria-label="How far you get, and what it is worth">
        {s.finishes.map((f) => (
          <li key={f.round ?? "champion"} className={f.round ? "" : "gold"}>
            <span>{f.round ? `Lose in the ${f.round.toLowerCase()}` : "Win the tournament"}</span>
            <strong>{f.bid > 0.995 ? "In" : f.bid < 0.005 ? "Out" : percent(f.bid)}</strong>
            <small>{f.bid < 0.005 ? "no bid" : seeds(f)}</small>
            <small>{percent(f.chance)} likely</small>
          </li>
        ))}
      </ol>
      {note}
    </section>
  );
}
