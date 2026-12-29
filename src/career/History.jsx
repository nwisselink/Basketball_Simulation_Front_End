import { Card, Table } from "../components/ui.jsx";
import { Page, useCareer } from "./context.jsx";
import { AllTime } from "./Teams.jsx";

export default function History() {
  const { shell } = useCareer();
  return (
    <>
      <h1>History</h1>
      <Page path="history">
        {(d) => (
          <>
            <Card title="Seasons">
              <Table rows={d.seasons} id="season" empty="Finish a season to start your history." columns={[["season", "Season", { left: true }], ["record", "Your record"],
                ["result", `Your ${shell.league} result`, { left: true }], ["champion", "Champion", { left: true }], ["runner_up", "Runner-up", { left: true }],
                ["final", "Final"], ["poy", "Player of the year", { left: true }]]} />
            </Card>
            {d.all_time && <Card title="Program all-time"><AllTime row={d.all_time} /></Card>}
            {d.teams.length > 0 && (
              <Card title="Season by season">
                <Table rows={d.teams} id="season" columns={[["season", "Season", { left: true }], ["W", "W"], ["L", "L"], ["CONF_W", "Conf W"], ["CONF_L", "Conf L"],
                  ["SRS", "SRS", { signed: true }], ["SRS_RANK", "SRS rank"], ["OFF_RTG", "Offense", { digits: 1 }], ["DEF_RTG", "Defense", { digits: 1 }],
                  ["NCAA_SEED", `${shell.league} seed`], ["NCAA_RESULT", `${shell.league} result`, { left: true }], ["prestige", "Prestige", { digits: 0 }]]} />
              </Card>
            )}
          </>
        )}
      </Page>
    </>
  );
}
