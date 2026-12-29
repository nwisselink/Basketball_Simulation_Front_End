import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { call } from "../api.js";
import { Notice } from "../components/Notice.jsx";

export const CareerContext = createContext(null);

/**
 * {slug, shell, version, act, job, home}
 * act(method, path, body): change something, then every page reads itself again. Gives what the server said, null if it refused.
 * job(path, body): the same for something slow, with its progress on the screen.
 */
export const useCareer = () => useContext(CareerContext);

/** What the server has at a path of this career. Read again after every change, with the old answer on screen until then.
 * data is undefined until there is one: the server says null when a page has nothing to show yet. */
export function usePage(path) {
  const { slug, version } = useCareer();
  const [state, setState] = useState({ page: null, data: undefined, error: null });
  const page = path?.split("?")[0]; // the part after it only filters
  useEffect(() => {
    if (path === null) return undefined;
    let current = true;
    call("GET", `/careers/${slug}/${path}`).then(
      (data) => current && setState({ page, data, error: null }),
      (error) => current && setState((s) => ({ page, data: s.page === page ? s.data : undefined, error: error.message })));
    return () => { current = false; };
  }, [slug, path, page, version]);
  return state.page === page ? state : { page, data: undefined, error: null };
}

/** Draws children(data) once a page is there. */
export function Page({ path, children }) {
  const { data, error } = usePage(path);
  if (data === undefined && !error) return <p className="quiet">Loading…</p>;
  return <><Notice error={error} />{data !== undefined && children(data)}</>;
}

export function TeamLink({ id, children }) {
  const { slug } = useCareer();
  return id ? <Link to={`/careers/${slug}/teams/${id}`}>{children}</Link> : children;
}

export function PageLink({ to, children, className }) {
  const { slug } = useCareer();
  return <Link className={className} to={`/careers/${slug}/${to}`}>{children}</Link>;
}

/** A column with a team that opens its page. */
export const teamColumn = (key = "team", label = "Team", id = "team_id") =>
  [key, label, { left: true, show: (v, r) => (v ? <TeamLink id={r[id]}>{v}</TeamLink> : "–") }];

export function useConference() {
  return useState(useCareer().shell.team.conference);
}

/** Yes on the second press. For what can't be undone. */
export function ConfirmButton({ children, sure = "Press again to confirm", onConfirm, ...props }) {
  const [asked, setAsked] = useState(false);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  function press() {
    clearTimeout(timer.current);
    if (asked) onConfirm();
    else timer.current = setTimeout(() => setAsked(false), 4000);
    setAsked(!asked);
  }
  return <button type="button" {...props} onClick={press}>{asked ? sure : children}</button>;
}
