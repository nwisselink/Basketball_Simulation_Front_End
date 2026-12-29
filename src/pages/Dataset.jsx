import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { apiUrl, call } from "../api.js";
import { Notice } from "../components/Notice.jsx";
import { Card, Metrics, Select, Table } from "../components/ui.jsx";
import { Lab } from "../lab/Lab.jsx";
import { ACCEPT, Working, upload } from "./Datasets.jsx";

/** One dataset: the lab over it, and its files. */
export default function Dataset() {
  const { slug } = useParams();
  return <Opened key={slug} slug={slug} />;
}

function Opened({ slug }) {
  const { state } = useLocation();
  const path = `/lab/datasets/${slug}`;
  const [data, setData] = useState(null);
  const [kinds, setKinds] = useState(null);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState(state?.problem || null);
  const [working, setWorking] = useState(null);
  const [files, setFiles] = useState(Boolean(state?.files));

  useEffect(() => {
    let current = true;
    Promise.all([call("GET", path), call("GET", "/lab/kinds")]).then(([d, k]) => { if (current) { setData(d); setKinds(k); } }, (e) => current && setError(e.message));
    return () => { current = false; };
  }, [path]);

  /** Do something to the dataset and show what became of it. */
  const change = useCallback(async (what, work) => {
    setError(null);
    setWorking(what);
    try {
      const now = await work();
      if (now) setData(now);
      setVersion((v) => v + 1);
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setWorking(null);
    }
  }, []);

  if (!data || !kinds) return error ? <><Notice error={error} /><p><Link to="/lab">All datasets</Link></p></> : <p className="quiet">Opening the data…</p>;
  const open = files || data.problem || !data.facts;
  return (
    <>
      <p className="quiet"><Link to="/lab">All datasets</Link></p>
      <div className="heading"><h1>{data.name}</h1>
        <div className="tabs small">
          {[[false, "Lab"], [true, `Files (${data.files.length})`]].map(([v, label]) => (
            <button type="button" key={label} aria-pressed={Boolean(open) === v} aria-selected={Boolean(open) === v} disabled={!v && !data.facts} onClick={() => setFiles(v)}>{label}</button>
          ))}
        </div>
      </div>
      <Notice error={error} />
      {open ? <Files slug={slug} data={data} kinds={kinds} change={change} setWorking={setWorking} setError={setError} />
        : <Lab key={version} url={`${path}/lab`} version={version} remember={`lab ${slug}`} exportUrl={(team) => apiUrl(`${path}/export?team=${encodeURIComponent(team)}`)} />}
      <Working what={working} />
    </>
  );
}

function Files({ slug, data, kinds, change, setWorking, setError }) {
  const go = useNavigate();
  const path = `/lab/datasets/${slug}`;
  const [name, setName] = useState(data.name);
  const [sure, setSure] = useState(false);
  const { facts } = data;

  async function add(event) {
    const chosen = [...event.target.files];
    event.target.value = "";
    let wrong = "";
    await change("Reading", async () => {
      const [page, problems] = await upload(slug, chosen, (n) => setWorking(`Reading ${n}`));
      wrong = problems;
      return page;
    });
    if (wrong) setError(wrong);
  }

  return (
    <>
      <Card title="What came out of it">
        {data.problem && <p className="notice" role="alert">{data.problem}</p>}
        {facts && <Metrics items={[["Games", facts.games.toLocaleString()], ["Teams", facts.teams.toLocaleString()], ["Seasons", facts.seasons.length, facts.seasons.slice(-3).join(", ")],
          facts.boxes > 0 && ["With player box scores", facts.boxes.toLocaleString()], facts.plays > 0 && ["With possessions", facts.plays.toLocaleString()],
          facts.shots > 0 && ["Shots", facts.shots.toLocaleString()]]} />}
        {data.notes.length > 0 && <ul className="notes">{data.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
      </Card>
      {data.files.map((f) => <File key={`${f.id}${f.kind}${JSON.stringify([f.columns, f.options])}`} f={f} kinds={kinds} change={change} path={`${path}/files/${f.id}`} />)}
      <Card title="Add files">
        <input type="file" multiple accept={ACCEPT} aria-label="Add files" onChange={add} />
        <p className="quiet">Games are matched across files by their id, or by the date and the two teams.</p>
      </Card>
      <Card title="Dataset">
        <div className="row">
          <label className="field"><span>Name</span><input type="text" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></label>
          <button type="button" className="beside" disabled={!name.trim() || name === data.name} onClick={() => change("Renaming", () => call("PATCH", path, { name }))}>Rename</button>
        </div>
        {sure ? (
          <p>Delete this dataset and its copies of the files? <button type="button" onClick={async () => {
            if (await change("Deleting", async () => { await call("DELETE", path); })) go("/lab");
          }}>Yes, delete it</button> <button type="button" onClick={() => setSure(false)}>Keep it</button></p>
        ) : <button type="button" onClick={() => setSure(true)}>Delete dataset</button>}
      </Card>
    </>
  );
}

function File({ f, kinds, change, path }) {
  const [draft, setDraft] = useState({ kind: f.kind, columns: f.columns, options: f.options });
  const kind = kinds.kinds.find((k) => k.id === draft.kind);
  const [shown, setShown] = useState(f.needs.length > 0);
  const option = (key, value) => setDraft((d) => ({ ...d, options: { ...d.options, [key]: value } }));
  const about = `${f.rows.toLocaleString()} ${f.kind === "dynasty" ? "games" : "lines"}`;
  const drop = <button type="button" onClick={() => change("Removing", () => call("DELETE", path))}>Remove</button>;
  if (f.kind === "dynasty") return <Card title={f.name} actions={drop}><p>A dynasty exported from a career, {about}.</p></Card>;
  const has = (field) => Boolean(draft.columns[field]);
  const field = (id) => kind.fields.find((x) => x.id === id);
  const seen = kind?.fields.filter((x) => has(x.id)) ?? [];
  const optional = kind?.fields.filter((x) => !kind.needs.includes(x.id)) ?? [];
  const pick = (x) => (
    <Select key={x.id} label={x.name} value={draft.columns[x.id] ?? ""} options={[["", "Not in this file"], ...f.headings]}
      onChange={(h) => setDraft((d) => ({ ...d, columns: { ...d.columns, [x.id]: h || null } }))} />
  );
  const changed = JSON.stringify(draft) !== JSON.stringify({ kind: f.kind, columns: f.columns, options: f.options });
  return (
    <Card title={f.name} actions={<><button type="button" aria-expanded={shown} onClick={() => setShown((s) => !s)}>{shown ? "Close" : "Edit"}</button>{drop}</>}>
      <p>{kind ? kind.name : "Not recognized"}, {about}.{" "}
        {kind && !changed && <span className="quiet">Recognized: {seen.map((x) => x.name.toLowerCase()).join(", ") || "nothing yet"}.</span>}</p>
      {f.needs.length > 0 && <p className="notice" role="alert">Not used yet. Still missing: {f.needs.map((n) => n.toLowerCase()).join(", ")}.</p>}
      {shown && (
        <>
          <Select label="Kind of file" value={draft.kind} options={kinds.kinds.map((k) => [k.id, k.name])}
            onChange={(id) => change("Looking at the columns", () => call("PATCH", path, { kind: id }))} />
          {kind && (
            <>
              <p className="quiet">{kind.about} Say which column is which:</p>
              <div className="row">
                {kind.needs.map((id) => pick(field(id)))}
                {kind.needs.includes("team") && !has("team") && (
                  <label className="field"><span>Or: every line is about this team</span><input type="text" maxLength={80} value={draft.options.team ?? ""} onChange={(e) => option("team", e.target.value)} /></label>
                )}
                {field("date") && ["date", "game"].map((id) => pick(field(id)))}
                {(draft.kind === "shots" || has("x")) && <Select label="Shot locations are in" value={draft.options.court ?? "auto"} options={Object.entries(kinds.courts)} onChange={(v) => option("court", v)} />}
              </div>
              <details>
                <summary>More columns</summary>
                <div className="row">
                  {optional.filter((x) => !["date", "game"].includes(x.id)).map(pick)}
                  {field("season") && !has("season") && (
                    <label className="field"><span>Or: every line is from this season</span><input type="text" maxLength={20} value={draft.options.season ?? ""} onChange={(e) => option("season", e.target.value)} />
                      <small>Left empty, it follows from the date.</small></label>
                  )}
                </div>
              </details>
              <p><button type="button" className="main" disabled={!changed} onClick={() => change("Reading it again", () => call("PATCH", path, draft))}>Save</button></p>
            </>
          )}
          <h3>First lines of the file</h3>
          <Table rows={f.sample} id="_" columns={f.headings.map((h) => [h, h, { left: true, fixed: true }])} />
        </>
      )}
    </Card>
  );
}
