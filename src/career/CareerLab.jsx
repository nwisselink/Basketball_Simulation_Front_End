import { useState } from "react";
import { apiUrl } from "../api.js";
import { Lab } from "../lab/Lab.jsx";
import { Opponent } from "../lab/tabs.jsx";
import { Page, useCareer } from "./context.jsx";
import { Draft } from "./Gameplan.jsx";
import { schemeText } from "./GameplanEditor.jsx";

export default function CareerLab() {
  const { slug, version } = useCareer();
  return (
    <>
      <h1>Analytics lab</h1>
      <Lab url={`/careers/${slug}/lab`} version={version} exportUrl={(team) => apiUrl(`/careers/${slug}/lab/export?team=${team}`)}
        opponent={({ ask, info }) => info.own && <Page path="gameplans">{(all) => <Prepare ask={ask} all={all} />}</Page>} />
    </>
  );
}

/** Opponent prep, with the gameplan for them right there. */
function Prepare({ ask, all }) {
  const { shell } = useCareer();
  const [id, setId] = useState(all[0].id);
  return (
    <Opponent ask={ask} value={id} onChange={setId} scheme={schemeText} opponents={all.map((t) => [t.id, t.name + (t.date ? ` · ${t.date}` : "")])}
      more={shell.plays ? <Page path={`gameplans/${id}`}>{(d) => <Draft key={`${id}${JSON.stringify(d.plan)}`} d={d} />}</Page>
        : <p className="quiet">Gameplans need the intermediate or advanced engine. Turn one on in Settings.</p>} />
  );
}
