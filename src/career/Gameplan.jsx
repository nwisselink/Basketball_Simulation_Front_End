import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Card, Select } from "../components/ui.jsx";
import { GameplanEditor, schemeText } from "./GameplanEditor.jsx";
import { Page } from "./context.jsx";

export default function Gameplan() {
  const [params, setParams] = useSearchParams();
  return (
    <>
      <h1>Gameplan</h1>
      <Page path="gameplans">
        {(all) => {
          const opponent = params.get("opponent") ?? all[0].id;
          return (
            <>
              <OpponentSelect all={all} value={opponent} onChange={(id) => setParams({ opponent: id }, { replace: true })} />
              <Page path={`gameplans/${opponent}`}>
                {(d) => (
                  <>
                    <Card>
                      <h2 className="team-title" style={{ "--team": d.team.colors[0] }}>{d.team.name} {d.team.mascot}</h2>
                      <p>{d.record} · {d.conference}</p>
                      <p>{schemeText(d.scheme)}</p>
                    </Card>
                    <Draft key={`${opponent}${JSON.stringify(d.plan)}`} d={d} />
                  </>
                )}
              </Page>
            </>
          );
        }}
      </Page>
    </>
  );
}

export function Draft({ d }) {
  const [plan, setPlan] = useState(d.plan);
  return <GameplanEditor d={d} plan={plan} onChange={setPlan} />;
}

export function OpponentSelect({ all, value, onChange }) {
  return (
    <Select label="Opponent" value={value} onChange={onChange}
      options={all.map((t) => [t.id, `${t.name}${t.date ? ` · ${t.date}` : ""}${t.planned ? " · plan ready" : ""}`])} />
  );
}
