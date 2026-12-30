import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { call, query, useLoad } from "../api.js";
import { Download } from "../components/Download.jsx";
import { Notice } from "../components/Notice.jsx";
import { Card, Table } from "../components/ui.jsx";

export const ACCEPT = ".csv,.tsv,.txt,.xlsx,.json";

/** Put files in a dataset one after the other. Returns [the dataset's page, what went wrong with some of them]. */
export async function upload(slug, files, onFile) {
  let page = null;
  const problems = [];
  for (const file of files) {
    onFile(file.name);
    try {
      page = await call("POST", `/lab/datasets/${slug}/files${query({ name: file.name })}`, file);
    } catch (e) {
      problems.push(`${file.name}: ${e.message}`);
    }
  }
  return [page, problems.join(" ")];
}

export const Working = ({ what }) => what && (
  <div className="working" role="status"><div className="card"><b>{what}…</b><progress /><small>A whole season can take half a minute.</small></div></div>
);

/** The analytics lab apart from any career: datasets of real or simulated games. */
export default function Datasets() {
  const go = useNavigate();
  const { data, error } = useLoad(() => call("GET", "/lab/datasets"));
  const [name, setName] = useState("");
  const [files, setFiles] = useState([]);
  const [problem, setProblem] = useState(null);
  const [working, setWorking] = useState(null);

  async function create(event) {
    event.preventDefault();
    setProblem(null);
    setWorking("Starting");
    let slug = null;
    try {
      ({ slug } = await call("POST", "/lab/datasets", { name: name.trim() || files[0].name.replace(/\.[^.]+$/, "") }));
      const [page, wrong] = await upload(slug, files, (n) => setWorking(`Reading ${n}`));
      if (page) {
        go(`/lab/${slug}`, { state: { problem: wrong, files: page.files.some((f) => f.needs.length) } });
        return;
      }
      await call("DELETE", `/lab/datasets/${slug}`); // nothing in it could be read
      setProblem(wrong);
    } catch (e) {
      setProblem(e.message);
    }
    setWorking(null);
  }

  return (
    <>
      <h1>Analytics lab</h1>
      <p>Study your own basketball data, real or simulated: any league, team or season. It is kept apart from your careers.</p>
      <form onSubmit={create}>
        <Card title="New dataset">
          <Notice error={problem} />
          <div className="row">
            <label className="field wide"><span>Files (CSV, Excel or JSON)</span>
              <input type="file" multiple required accept={ACCEPT} onChange={(e) => setFiles([...e.target.files])} />
              <small>Pick several at once if they belong together, such as results and box scores of the same season.</small></label>
            <label className="field"><span>Name</span>
              <input type="text" maxLength={80} value={name} placeholder={files[0]?.name.replace(/\.[^.]+$/, "") ?? "My league"} onChange={(e) => setName(e.target.value)} /></label>
          </div>
          <button type="submit" className="main" disabled={!files.length || working !== null}>Upload and open</button>
        </Card>
      </form>
      <Card title="Your datasets">
        <Notice error={error} />
        {data?.length === 0 && <p className="quiet">None yet.</p>}
        <ul className="saves">
          {(data ?? []).map((d) => (
            <li key={d.slug}><Link to={`/lab/${d.slug}`}>{d.name}</Link>
              <small>{d.files} {d.files === 1 ? "file" : "files"}, {d.rows.toLocaleString()} lines, made {new Date(d.made * 1000).toLocaleDateString()}</small></li>
          ))}
        </ul>
        <p className="quiet">To study one of your careers, open it and go to Analytics lab. A dynasty file exported there works here too.</p>
      </Card>
      <Kinds />
    </>
  );
}

const GIVES = {
  games: "Record, ratings, matchups", team_box: "Averages, four factors, styles of opponents", player_box: "Player averages and advanced stats",
  plays: "Possessions, second chances, who finishes, clutch. Lineups and shot charts if it has those columns", possessions: "Possessions, and lineups if it says who was on the floor",
  shots: "Shot chart, shooting by distance, shot making", teams: "Full names in place of ids",
};

function Kinds() {
  const [data, setData] = useState(null);
  useEffect(() => { call("GET", "/lab/kinds").then(setData, () => {}); }, []);
  if (!data) return null;
  return (
    <Card title="What you can upload">
      <p>Columns are recognized by their headings, and you can correct them afterwards. The common names from ESPN, stats.nba.com, Sports Reference and Kaggle files work as they are.</p>
      <Table rows={data.kinds} columns={[["name", "File", { left: true, fixed: true }], ["about", "What is in it", { left: true, fixed: true, wrap: true }],
        ["id", "What you get", { left: true, fixed: true, wrap: true, show: (id) => GIVES[id] }],
        ["example", "", { always: true, fixed: true, show: (_, k) => <Download path={`/lab/examples/${k.id}`}>Example</Download> }]]} />
      <p className="quiet">Files with only season totals or averages don't work, because the lab counts from games.</p>
    </Card>
  );
}
