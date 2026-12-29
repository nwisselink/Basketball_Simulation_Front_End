import { Card } from "../components/ui.jsx";
import { Page, TeamLink, useCareer } from "./context.jsx";

/** One week of news. most: how many stories. */
export function Column({ column, most }) {
  const { shell } = useCareer();
  return (
    <div className="column">
      {column.items.slice(0, most).map((i) => (
        <p key={i.headline}>
          <b>{i.teams?.length === 1 ? <TeamLink id={i.teams[0]}>{i.headline}</TeamLink> : i.headline}</b>
          {i.teams?.includes(shell.team.id) && <span className="tag">You</span>}<br />{i.text}
        </p>
      ))}
      {column.quotes.map((q) => <blockquote key={q.name + q.text}>“{q.text}” <small>{q.name}, {q.outlet}</small></blockquote>)}
    </div>
  );
}

export default function News() {
  return (
    <>
      <h1>League news</h1>
      <Page path="news">
        {(columns) => (columns.length ? columns.map((c, i) => <Card key={`${c.title}${i}`} title={c.title}><Column column={c} /></Card>)
          : <p className="quiet">The first column comes out with the season.</p>)}
      </Page>
    </>
  );
}
