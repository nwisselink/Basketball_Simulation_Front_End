import { useState } from "react";
import { download } from "../api.js";
import { Notice } from "./Notice.jsx";

/** A file from the backend. A plain link can't do it, because it wouldn't say who is asking. */
export function Download({ path, children, className = "link" }) {
  const [state, setState] = useState({});
  async function get() {
    setState({ working: true });
    try {
      await download(path);
      setState({});
    } catch (e) {
      setState({ error: e.message });
    }
  }
  return <><button type="button" className={className} disabled={state.working} onClick={get}>{children}</button><Notice error={state.error} /></>;
}
