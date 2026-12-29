import { Card } from "../components/ui.jsx";
import { Page, useCareer } from "./context.jsx";
import { Offseason } from "./recruiting/Offseason.jsx";
import { Season } from "./recruiting/Season.jsx";
import { Signing } from "./recruiting/shared.jsx";

function Waiting() {
  return (
    <Page path="recruiting">
      {(d) => (
        <>
          <p>The season is over. Start the offseason from Home to see who is leaving, sign transfers and fill your remaining scholarships.</p>
          {d.signing && <Card title={`Last signing day (${d.signing.season})`}><Signing report={d.signing} /></Card>}
        </>
      )}
    </Page>
  );
}

export default function Recruiting() {
  const { phase } = useCareer().shell;
  const Board = phase === "recruiting" ? Offseason : phase === "season_complete" ? Waiting : Season;
  return <><h1>Recruiting</h1><Board key={phase} /></>;
}
