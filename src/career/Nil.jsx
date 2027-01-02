import { useState } from "react";
import { Card, Metrics, NumberCell, Table } from "../components/ui.jsx";
import { height, money } from "../format.js";
import { ConfirmButton, Page, PageLink, useCareer } from "./context.jsx";

const WHO = [["name", "Name", { left: true }], ["class", "Class"], ["position", "Pos"], ["height_in", "Height", { show: height }], ["ovr", "OVR", { digits: 1 }],
  ["potential", "POT", { digits: 1 }]];

export default function Nil() {
  return (
    <>
      <h1>NIL</h1>
      <Page path="nil">
        {(d) => (
          <>
            <Card>
              <Metrics items={[["Budget", money(d.summary.budget)], ["Keeping players", money(d.summary.retention)], ["Signed recruits", money(d.summary.signed)],
                ["Offers out", money(d.summary.offers)], ["Left", money(d.summary.left)],
                d.summary.guarantees > 0 && ["From games at bigger programs", money(d.summary.guarantees), "in the budget already"]]} />
              <p className="quiet">The budget pays for next season's roster and grows with your program's prestige. Unspent money doesn't carry over. Offers out counts the
                most you could owe if your open scholarships go to the biggest offers. Make offers to recruits and transfers on
                the <PageLink to="recruiting">Recruiting</PageLink> page.</p>
            </Card>
            {d.kept
              ? <Card title="Players you kept"><Table rows={d.kept} empty="No deals." columns={[["name", "Name", { left: true }], ["deal", "Deal", { show: money }]]} /></Card>
              : <Keep d={d} />}
            {d.payroll.length > 0 && <Card title="This season's payroll"><Table rows={d.payroll} columns={[...WHO, ["nil", "NIL", { show: money }]]} /></Card>}
          </>
        )}
      </Page>
    </>
  );
}

function Keep({ d }) {
  const { act } = useCareer();
  const [draft, setDraft] = useState({}); // {player id: deal}
  const manual = d.summary.mode === "manual";
  async function save() {
    const deals = Object.fromEntries(d.players.map((p) => [p.id, draft[p.id] ?? p.deal]));
    if (await act("PUT", "nil/deals", { deals })) setDraft({});
  }
  return (
    <Card title="Keep your players">
      <p className="quiet">Who could come back next season. Meeting a player's asking price makes him far less likely to enter the portal or leave for the pros. Partial deals
        help some. Prices go up with ratings and awards. {manual ? "If he leaves anyway, the deal costs nothing."
          : "Your staff is making these deals. Switch NIL to manual in Settings to make them yourself."}</p>
      <Table rows={d.players} empty="Everyone on the roster is out of eligibility after this season." columns={[...WHO, ["MPG", "MPG", { digits: 1 }],
        ["market", "Market value", { show: money }],
        ["ask", "Asking price", { show: (v, r) => (manual
          ? <button type="button" className="link" title="Pay what he asks" onClick={() => setDraft((x) => ({ ...x, [r.id]: v }))}>{money(v)}</button> : money(v)) }],
        ["deal", manual ? "Your deal ($K)" : "Deal", { show: (v, r) => (manual
          ? <NumberCell label={`Deal for ${r.name}`} step={5} value={draft[r.id] ?? v} onChange={(x) => setDraft((all) => ({ ...all, [r.id]: x }))} /> : money(v)) }],
        ["leave_risk", "Chance to leave", { digits: 0, unit: "%", title: "With the deal that is saved" }]]} />
      {manual && d.players.length > 0 && (
        <div className="row bar">
          <button type="button" className="main" disabled={!Object.keys(draft).length} onClick={save}>Save deals</button>
          <ConfirmButton sure="Tear up every deal?" onConfirm={async () => { if (await act("PUT", "nil/deals", { deals: {} })) setDraft({}); }}>Clear deals</ConfirmButton>
        </div>
      )}
    </Card>
  );
}
