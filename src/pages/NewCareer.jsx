import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, finish } from "../api.js";
import { FineTune, FOG, ModePicker, MoreButton, NamesPicker, OpponentsPicker, VolatilityPicker } from "../career/options.jsx";
import { setTour } from "../career/tour.js";
import { Notice } from "../components/Notice.jsx";
import { Card, Check, Select, Slider } from "../components/ui.jsx";
import { preferences } from "../preferences.js";

export default function NewCareer() {
  const go = useNavigate();
  const [season, setSeason] = useState("");
  const [names, setNames] = useState(() => preferences().names);
  const [data, setData] = useState(null); // what there is to choose from, for this season and these names
  const [taken, setTaken] = useState(null); // the careers there are
  const [error, setError] = useState(null);
  const [working, setWorking] = useState(null);
  const [conference, setConference] = useState("");
  const [form, setForm] = useState({ team: null, name: null, seed: 0, new_rosters: false, success: null, hide_ratings: false, overwrite: false, volatility: 0, options: null, cpu: null, first: null });
  const [more, setMore] = useState(false);
  const change = (x) => setForm((f) => ({ ...f, ...x }));

  useEffect(() => {
    let current = true;
    api.newCareer(season, names).then((d) => { if (current) { setData(d); setError(null); } }, (e) => {
      if (!current) return;
      if (e.status === 422 && names === preferences().names && names !== "default") setNames("default"); // removed, or somebody else's
      else setError(e.message);
    });
    return () => { current = false; };
  }, [season, names]);
  useEffect(() => { api.careers().then((c) => setTaken(c.map((x) => x.slug)), () => setTaken([])); }, []);

  if (!data || !taken) return error ? <Notice error={error} /> : <p className="quiet">Loading…</p>;
  const pool = data.teams.filter((t) => !conference || t.conference === conference);
  const team = pool.find((t) => t.id === form.team) ?? pool[0];
  const conf = data.conferences.find((c) => c.id === team.conference);
  const name = form.name ?? `${team.name} career`;
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  const exists = taken.includes(slug);
  const full = data.most > 0 && taken.length >= data.most && !exists;
  const options = form.options ?? data.modes[taken.length ? "Standard" : "Casual"];
  const first = form.first ?? !taken.length;
  const cpu = form.cpu ?? { level: "Medium", ...data.levels.Medium };
  const usable = data.success && (form.new_rosters || data.success.season === data.season);
  const success = form.success ?? data.success?.weight ?? 0;

  async function start(event) {
    event.preventDefault();
    setError(null);
    setWorking("Starting");
    try {
      const { slug: made } = await finish(await api.startCareer({
        name, team: team.id, season: data.season, names, seed: form.seed, new_rosters: form.new_rosters, success: usable ? success : null, options,
        hide_ratings: form.hide_ratings, level: cpu.level, planning: cpu.planning, cpu_recruiting: cpu.recruiting, volatility: form.volatility, overwrite: exists && form.overwrite,
      }), (job) => setWorking(job.label));
      setTour(made, first ? "home" : null);
      go(`/careers/${made}`);
    } catch (e) {
      setError(e.message);
      setWorking(null);
      window.scrollTo(0, 0);
    }
  }

  return (
    <form onSubmit={start}>
      <h1>New career</h1>
      <Notice error={error} />
      {full && <p className="callout">You can have {data.most} {data.most === 1 ? "career" : "careers"}. <Link to="/careers">Delete one</Link> before you start another, or give this one the same
        name to replace it.</p>}
      <Card title="Your program">
        <div className="row">
          <Select label="Conference" value={conference} onChange={setConference} options={[["", "All conferences"], ...data.conferences.map((c) => [c.id, c.short_name])]} />
          <Select label="Program" value={team.id} options={pool.map((t) => [t.id, `${t.name} ${t.mascot}`])} onChange={(id) => change({ team: id })} />
          <label className="field"><span>Career name</span><input type="text" maxLength={80} required value={name} onChange={(e) => change({ name: e.target.value })} /></label>
        </div>
        <p className="team-title" style={{ "--team": team.colors[0] }}><b>{team.name} {team.mascot}</b><br />
          {team.city}, {team.state} · {conf.name}, talent level {conf.talent}{usable && team.success && ` · real results rank #${team.success} of ${data.success.teams}`}</p>
      </Card>
      <Card title="How much do you want to manage?">
        <ModePicker modes={data.modes} value={options} onChange={(o) => change({ options: o })} />
        <p className="quiet">You can switch at any time in Settings.</p>
      </Card>
      <Card title="How hard should it be?">
        <OpponentsPicker choices={data} value={cpu} onChange={(c) => change({ cpu: c })} plays={options.engine !== "simple"} />
      </Card>
      <p><MoreButton open={more} onClick={() => setMore(!more)} /></p>
      {more && (
        <>
          <Card title="Fine-tune your mode">
            <FineTune value={options} onChange={(o) => change({ options: o })} />
            <Check label="Hide ratings on every team" value={form.hide_ratings} onChange={(hide) => change({ hide_ratings: hide })} />
            <p className="quiet">{FOG}</p>
          </Card>
          <Card title="How often do underdogs win?">
            <VolatilityPicker upsets={data.upsets} value={form.volatility} onChange={(volatility) => change({ volatility })} />
          </Card>
          <Card title="League and rosters">
            <NamesPicker packs={data.names} value={names} onChange={setNames} onAdded={(packs) => setData((d) => ({ ...d, names: packs }))} />
            <div className="row">
              <Select label="Starting season" value={data.season} options={data.seasons} onChange={setSeason} />
              {data.success && (
                <Slider label="Current success in the starting rosters" value={Math.round(100 * success)} min={0} max={100} step={5} show={(v) => `${v}%`} disabled={!usable}
                  onChange={(v) => change({ success: v / 100 })} hint={usable ? "How much each team's players follow how good the program really is right now, whatever its prestige."
                    : "Saved rosters of later seasons keep the strength they grew into."} />
              )}
              <label className="field"><span>Random seed</span>
                <input type="number" min={0} max={2147483647} value={form.seed} onChange={(e) => change({ seed: Math.max(0, Math.floor(Number(e.target.value)) || 0) })} />
                <small>0: random</small></label>
              <Check label="Generate brand-new rosters for every team" value={form.new_rosters} onChange={(on) => change({ new_rosters: on })} />
            </div>
          </Card>
        </>
      )}
      <Card>
        <Check label="This is my first playthrough, show me around" value={first} onChange={(on) => change({ first: on })} />
      </Card>
      {exists && <p><Check label={`A career called "${slug}" exists. Overwrite it?`} value={form.overwrite} onChange={(overwrite) => change({ overwrite })} /></p>}
      <button type="submit" className="main" disabled={!slug || full || working !== null || (exists && !form.overwrite)}>Start career</button>
      {working && <div className="working" role="status"><div className="card"><b>{working}…</b><progress /><small>This takes about half a minute.</small></div></div>}
    </form>
  );
}
