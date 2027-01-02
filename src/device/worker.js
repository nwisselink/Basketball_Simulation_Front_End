// The back end's own Python, in the browser. In a worker, so the page keeps responding while it computes.
const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs";
let device;

const actions = {
  async start({ zip }) {
    const began = performance.now();
    const { loadPyodide } = await import(/* @vite-ignore */ PYODIDE);
    const python = await loadPyodide();
    const loaded = performance.now();
    python.unpackArchive(zip, "zip", { extractDir: "/game" });
    python.runPython("import sys; sys.path.insert(0, '/game')");
    device = python.pyimport("backend.device");
    device.league.overview(); // reads and rates every team, once
    return { python: loaded - began, game: performance.now() - loaded };
  },
  play({ matchup }) {
    const began = performance.now();
    const result = device.play(JSON.stringify(matchup));
    return { ms: performance.now() - began, result: JSON.parse(result) };
  },
};

self.onmessage = async ({ data: { id, action, ...rest } }) => {
  try {
    self.postMessage({ id, value: await actions[action](rest) });
  } catch (e) {
    self.postMessage({ id, error: String(e?.message ?? e).trim().split("\n").pop() }); // Python's last line says what went wrong
  }
};
