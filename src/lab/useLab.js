import { useEffect, useState } from "react";
import { call } from "../api.js";

/** lab: {url, body, version}. [answer, error, loading]: the old answer stays until the new one is there; undefined before the first. */
export function useLab(lab, tab, more) {
  const [state, setState] = useState([undefined, null, true]);
  const body = JSON.stringify({ ...lab.body, ...more });
  useEffect(() => {
    let current = true;
    setState(([data]) => [data, null, true]);
    // A slider or a few quick clicks only ask once
    const timer = setTimeout(() => {
      call("POST", `${lab.url}/${tab}`, JSON.parse(body)).then((data) => current && setState([data, null, false]),
        (e) => current && setState([undefined, e.message, false]));
    }, 120);
    return () => { current = false; clearTimeout(timer); };
  }, [lab.url, lab.version, tab, body]);
  return state;
}
