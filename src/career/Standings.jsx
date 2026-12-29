import { Card, Select, Table } from "../components/ui.jsx";
import { Page, teamColumn, useCareer, useConference } from "./context.jsx";

/** The conferences to choose from. all: what to call every one of them, if that is a choice. */
export function ConferenceSelect({ value, onChange, all, label = "Conference" }) {
  const { shell } = useCareer();
  return <Select label={label} value={value} onChange={onChange} options={[...(all ? [["", all]] : []), ...shell.conferences.map((c) => [c.id, c.short_name])]} />;
}

export default function Standings() {
  const [conference, setConference] = useConference();
  return (
    <>
      <h1>Standings</h1>
      <div className="row"><ConferenceSelect value={conference} onChange={setConference} /></div>
      <Page path={`standings?conference=${conference}`}>
        {(rows) => (
          <Card>
            <Table rows={rows} id="team_id" columns={[["place", "Place"], teamColumn(), ["conf", "Conference"], ["overall", "Overall"],
              ["srs", "SRS", { digits: 1, signed: true, title: "Average margin, adjusted for the schedule" }]]} />
          </Card>
        )}
      </Page>
    </>
  );
}
