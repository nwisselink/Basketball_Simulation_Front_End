import { useState } from "react";
import { api, useLoad } from "../api.js";
import { CallSheet } from "../components/CallSheet.jsx";
import { byName, PlayerPlans } from "../components/PlayerPlans.jsx";
import { Card, Check, Select, Table } from "../components/ui.jsx";
import { playerTag, tacticLabel } from "../format.js";
import { useCareer } from "./context.jsx";

const USUAL = { tempo: "Normal", shots: "Balanced" };

export function schemeText(s) {
  const zone = s.defense.includes("zone") ? "" : `, switching: ${s.switching.toLowerCase()}, pick: ${s.coverage.toLowerCase()}`;
  const system = s.play === "Balanced" ? "a balanced offense" : s.play;
  const mainly = s.defense.includes("zone") || s.defense.includes("press") ? s.defense : s.switching === "Everything" ? "man, switching everything" : `man, ${s.coverage.toLowerCase()} coverage`;
  return <><b>Runs</b> {s.plays?.length ? <>{s.plays.join(", ")} <span className="quiet">({s.play === "Balanced" ? "a bit of every system" : `mostly ${s.play}`})</span></> : system} · <b>Defends</b> with {s.defenses?.length ? <>{s.defenses.join(", ")} <span className="quiet">(mostly {mainly})</span></> : <>{s.defense}{zone}</>}</>;
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** d: career_views.gameplan. plan: what is on the screen, {scheme, players, attack}. */
export function GameplanEditor({ d, plan, onChange }) {
  const { act } = useCareer();
  const playbook = useLoad(api.playbook).data;
  if (!playbook) return null;
  const scheme = plan.scheme ?? {};
  const advanced = d.calling === "advanced";
  const saved = { scheme: d.plan.scheme ?? {}, players: d.plan.players ?? {}, attack: d.plan.attack ?? null };
  const now = { scheme, players: plan.players ?? {}, attack: plan.attack ?? null };
  const part = (key, value) => {
    const { [key]: _, ...others } = scheme;
    onChange({ ...plan, scheme: value === null || value === USUAL[key] ? others : { ...others, [key]: value } });
  };
  const defense = (p) => `${p.name} (${p.perimeter_defense === undefined ? playerTag(p) : `${p.pos}, defense ${Math.round(p.perimeter_defense)}/${Math.round(p.interior_defense)}`})`;
  const own = scheme.calls || scheme.looks || scheme.covers;
  const sheet = own ? { calls: scheme.calls ?? d.sheet.calls, looks: scheme.looks ?? d.sheet.looks, covers: scheme.covers ?? d.sheet.covers } : d.sheet;
  const setSheet = (next) => {
    const { calls, looks, covers, ...others } = scheme;
    onChange({ ...plan, scheme: next ? { ...others, ...next } : others });
  };
  const path = `gameplans/${d.team.id}`;
  return (
    <>
      {d.locked && <p className="callout">You're coaching a game. Make changes on the Live game page; plans can be edited again after it.</p>}
      <Card title="For this opponent">
        <div className="row">
          {!advanced && Object.entries(playbook.scheme).map(([key, options]) => (
            <Select key={key} label={tacticLabel(key)} value={scheme[key] ?? null} hint={playbook.help[key]?.[scheme[key]]} onChange={(v) => part(key, v)}
              options={[[null, `As usual (${d.usual[key]})`], ...options]} />
          ))}
          <Select label="Tempo" value={scheme.tempo ?? USUAL.tempo} options={playbook.tempo} onChange={(v) => part("tempo", v)} />
          <Select label={tacticLabel("shots")} value={scheme.shots ?? USUAL.shots} options={playbook.shots} onChange={(v) => part("shots", v)} />
          <Select label="Go-to player" value={scheme.go_to ?? null} options={byName(d.ours, "Nobody in particular")} onChange={(v) => part("go_to", v)} />
          <Select label="Attack a defender" value={plan.attack ?? null} onChange={(attack) => onChange({ ...plan, attack })}
            options={[[null, "Nobody in particular"], ...d.theirs.map((p) => [p.id, defense(p)])]}
            hint={`Your offense goes at whoever he guards and puts him in ball screens. ${d.theirs[0]?.perimeter_defense === undefined ? "" : "The numbers are his perimeter and inside defense. "}Doesn't work against zones.`} />
        </div>
      </Card>
      <Card title="Call sheet">
        <Check label="Use a different call sheet against them" value={!!own} disabled={d.locked} onChange={(on) => setSheet(on ? d.sheet : null)} />
        {own ? <CallSheet value={sheet} playbook={playbook} drawn={d.plays} defenses={d.defenses} only={advanced} disabled={d.locked} onChange={setSheet} />
          : <p className="quiet">As in your playbook. What you call too often they learn during the game, so mix plays and defenses.</p>}
      </Card>
      <Card title="Their players">
        <PlayerPlans players={d.theirs} ours={d.ours} plans={now.players} playbook={playbook} scouting onChange={(players) => onChange({ ...plan, players })} />
        <div className="row bar">
          <button type="button" className="main" disabled={d.locked || same(now, saved)} onClick={() => act("PUT", path, now)}>Save gameplan</button>
          <button type="button" disabled={d.locked} title="Replaces this plan with theirs." onClick={() => act("POST", `${path}/staff`)}>Ask the assistants</button>
          <button type="button" disabled={d.locked || !Object.keys(d.plan).length} onClick={() => act("DELETE", path)}>Clear</button>
        </div>
      </Card>
      <Test d={d} plan={now} />
    </>
  );
}

function Test({ d, plan }) {
  const { job } = useCareer();
  const [found, setFound] = useState(null);
  return (
    <Card title="Test it before you play">
      <button type="button" disabled={d.locked} onClick={async () => setFound(await job(`gameplans/${d.team.id}/test`, plan, { quiet: true }))}>
        Play {d.team.name} 200 times with each plan</button>
      {found?.rows && (
        <>
          <Table rows={found.rows} id="plan" columns={[["plan", "Plan", { left: true }], ["margin", "Expected margin", { signed: true }],
            ["better", "Better than no plan", { signed: true }], ["error", "± error", { digits: 1 }], ["scored", "You score", { digits: 1 }],
            ["allowed", "They score", { digits: 1 }]]} />
          <p className="quiet">Neutral floor, and their coach prepares as he would for the real game. A good plan is worth about a point or two, so a difference smaller than
            the error doesn't mean much.</p>
        </>
      )}
    </Card>
  );
}
