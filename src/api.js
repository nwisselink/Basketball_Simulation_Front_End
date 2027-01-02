// Every call to the FastAPI backend (backend/main.py) goes through here.
import { useCallback, useEffect, useState } from "react";
import { newToken, token } from "./login.js";

// Where the backend is. Empty: on the same address as the app. Set when the app is built, see .env.example.
const SERVER = (import.meta.env.VITE_API_URL ?? "").trim().replace(/\/+$/, "");

function message(detail) {
  if (typeof detail === "string") return detail;
  // FastAPI lists what is wrong with a request body
  if (Array.isArray(detail)) return detail.map((d) => d.msg.replace(/^Value error, /, "")).join(" ");
  return null;
}

/** The answer to a request, once it worked. body: sent as JSON, or as it is when it is a file. */
async function send(method, path, body) {
  // Set in vite.config.js, for a build on Vercel without VITE_API_URL
  if (__NO_BACKEND__) throw new Error("This is a preview without a backend, so there is nothing to load or play yet.");
  const file = body instanceof Blob;
  const as = (who) => fetch(`${SERVER}/api${path}`, {
    method,
    headers: { ...(body === undefined || file ? {} : { "Content-Type": "application/json" }), ...(who ? { Authorization: `Bearer ${who}` } : {}) },
    body: body === undefined || file ? body : JSON.stringify(body),
  }).catch(() => {
    throw new Error("The server can't be reached. It may be off or still starting up. Try again in a minute.");
  });
  const who = await token();
  let response = await as(who);
  if (response.status === 401 && who) {
    // Nothing was done yet, so it can safely be asked again. Without another token the login page shows
    const other = await newToken();
    if (other) response = await as(other);
  }
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    const fallback = response.status >= 500
      ? "The server had a problem, or it isn't running." : `The request failed (${response.status}).`;
    throw Object.assign(new Error(message(data?.detail) || fallback), { status: response.status });
  }
  return response;
}

export async function call(method, path, body) {
  const response = await send(method, path, body);
  return response.status === 204 ? null : response.json().catch(() => null);
}

/** Saves a file from the backend, with the name it gives it. */
export async function download(path) {
  const response = await send("GET", path);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(await response.blob());
  link.download = /filename="([^"]+)"/.exec(response.headers.get("Content-Disposition"))?.[1] ?? "download";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

/** {a: 1, b: ["x", "y"], c: ""} -> "?a=1&b=x&b=y" */
export function query(params) {
  const out = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    for (const v of Array.isArray(value) ? value : [value]) if (v !== "" && v !== null && v !== undefined) out.append(key, v);
  }
  return out.size ? `?${out}` : "";
}

/** Wait until something slow is done. job: what the server answered. onWait gets every answer until then. */
export async function finish(job, onWait) {
  let now = job;
  let missed = 0;
  while (!now.done) {
    onWait?.(now);
    try {
      // The server waits a moment before it answers, so this doesn't hammer it
      now = await call("GET", `/jobs/${now.job}`);
      missed = 0;
    } catch (e) {
      // Asking can fail, after the computer slept for example, while the work goes on
      if (e.status || ++missed > 5) throw e;
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  if (now.error) throw new Error(now.error);
  return now.result;
}

export const api = {
  options: () => call("GET", "/options"),
  teams: () => call("GET", "/teams"),
  team: (id) => call("GET", `/teams/${encodeURIComponent(id)}`),
  simulate: (matchup) => call("POST", "/games", matchup),
  series: (matchup) => call("POST", "/series", matchup),
  careers: () => call("GET", "/careers"),
  newCareer: (season, names) => call("GET", `/new-career${query({ season, names })}`),
  startCareer: (career) => call("POST", "/careers", career),
  deleteCareer: (slug) => call("DELETE", `/careers/${encodeURIComponent(slug)}`),
  names: () => call("GET", "/names/uploaded"),
  uploadNames: (file) => call("POST", "/names", file),
  removeNames: (key) => call("DELETE", `/names/${encodeURIComponent(key)}`),
  renameCareer: (slug, names) => call("PUT", `/careers/${encodeURIComponent(slug)}/settings/names`, { names }),
  playbook: () => call("GET", "/playbook"),
  device: async () => (await send("GET", "/device")).arrayBuffer(),
  live: {
    start: (matchup) => call("POST", "/live", matchup),
    get: (id) => call("GET", `/live/${encodeURIComponent(id)}`),
    advance: (id, until) => call("POST", `/live/${id}/advance`, { until }),
    timeout: (id) => call("POST", `/live/${id}/timeout`),
    tactics: (id, calls) => call("PATCH", `/live/${id}/tactics`, calls),
    lineup: (id, players) => call("PUT", `/live/${id}/lineup`, { players }),
    substitutions: (id, automatic) => call("PUT", `/live/${id}/substitutions`, { automatic }),
  },
};

/** Load something when the page opens, and again when `key` changes. */
export function useLoad(load, key = "") {
  const [state, setState] = useState({ data: null, error: null });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` says when `load` means something else
  const run = useCallback(load, [key]);
  useEffect(() => {
    let current = true;
    setState({ data: null, error: null });
    run().then((data) => current && setState({ data, error: null }),
      (error) => current && setState({ data: null, error: error.message }));
    return () => { current = false; };
  }, [run]);
  return state;
}
