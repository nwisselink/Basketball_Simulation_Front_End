import { Link } from "react-router-dom";
import { api, useLoad } from "../api.js";
import { Notice } from "../components/Notice.jsx";
import { Card } from "../components/ui.jsx";
import { words } from "../format.js";

export default function Careers() {
  const { data, error } = useLoad(api.careers);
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
            <li key={c.slug}><Link to={`/careers/${c.slug}`}>{words(c.slug)}</Link><small>Saved {new Date(c.saved * 1000).toLocaleString()}</small></li>
          ))}
        </ul>
        <p className="quiet">The Streamlit dashboard uses the same careers. Don't play one in both at the same time.</p>
      </Card>
    </>
  );
}
