import { useState } from "react";
import { Link } from "react-router-dom";
import { api, useLoad } from "../api.js";
import { Notice } from "../components/Notice.jsx";
import { Card } from "../components/ui.jsx";
import { words } from "../format.js";

export default function Careers() {
  const { data: loaded, error } = useLoad(api.careers);
  const [left, setLeft] = useState(null); // after one was deleted
  const data = left ?? loaded;
  return (
    <>
      <h1>College basketball coach</h1>
      <p>Take over any program in the country and run it season after season.</p>
      <p><Link className="button main" to="/careers/new">New career</Link></p>
      <Card title="Saved careers">
        <Notice error={error} />
        {data?.length === 0 && <p className="quiet">No saved careers yet.</p>}
        <ul className="saves">
          {[...(data ?? [])].sort((a, b) => b.saved - a.saved).map((c) => (
            <li key={c.slug}><Link to={`/careers/${c.slug}`}>{words(c.slug)}</Link><small>Saved {new Date(c.saved * 1000).toLocaleString()}</small>
              <Delete slug={c.slug} onDone={setLeft} /></li>
          ))}
        </ul>
      </Card>
    </>
  );
}

function Delete({ slug, onDone }) {
  const [asking, setAsking] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState(null);
  async function remove() {
    setWorking(true);
    try {
      onDone(await api.deleteCareer(slug));
    } catch (e) {
      setError(e.message);
      setWorking(false);
    }
  }
  if (!asking) return <button type="button" className="link" aria-label={`Delete ${words(slug)}`} onClick={() => setAsking(true)}>Delete</button>;
  return (
    <span className="ask" role="group" aria-label={`Delete ${words(slug)}`}>
      Delete it with all its seasons? This can't be undone.
      <button type="button" className="danger" disabled={working} onClick={remove}>Delete it</button>
      <button type="button" autoFocus disabled={working} onClick={() => { setAsking(false); setError(null); }}>Keep it</button>
      <Notice error={error} />
    </span>
  );
}
