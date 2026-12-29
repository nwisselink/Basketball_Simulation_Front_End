import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Card } from "../components/ui.jsx";
import { useCareer } from "./context.jsx";
import { tourSteps } from "./tour.js";

/** The walkthrough, on top of the page it is about. step: an id. onStep(id), null when it is over. */
export default function Tour({ step, onStep }) {
  const { shell, slug } = useCareer();
  const go = useNavigate();
  const { pathname } = useLocation();
  const steps = tourSteps(shell);
  const at = Math.max(0, steps.findIndex((s) => s.id === step)); // a step can be gone after a change of mode
  const now = steps[at];
  const path = (s) => `/careers/${slug}${s.page && `/${s.page}`}`;
  const there = pathname.replace(/\/$/, "") === path(now);

  function show(s) {
    onStep(s.id);
    go(path(s));
  }
  // Started from Settings, or opened again later: go where the step is, once
  useEffect(() => { if (!there) go(path(now)); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Card className="tour" title={now.title} actions={<small>Walkthrough, {at + 1} of {steps.length}</small>}>
      <div role="status">
        <p>{now.text}</p>
        {now.list && <ul>{now.list.map((x) => <li key={x}>{x}</li>)}</ul>}
      </div>
      <div className="row bar">
        {!there && <button type="button" onClick={() => go(path(now))}>Go to this page</button>}
        {at > 0 && <button type="button" onClick={() => show(steps[at - 1])}>Back</button>}
        {at < steps.length - 1 ? <button type="button" className="main" onClick={() => show(steps[at + 1])}>Next: {steps[at + 1].title}</button>
          : <button type="button" className="main" onClick={() => { onStep(null); go(`/careers/${slug}`); }}>Start playing</button>}
        {at < steps.length - 1 && <button type="button" onClick={() => onStep(null)}>Skip the walkthrough</button>}
      </div>
    </Card>
  );
}
