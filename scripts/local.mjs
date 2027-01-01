// npm run local: the whole game on this computer, without a login and without deploying anything.
// Starts the backend from its own repository, next to this one (or in BACKEND_DIR), and the app. Ctrl+C stops both.
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer as listen } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const backend = path.resolve(process.env.BACKEND_DIR || path.join(here, "..", "Basketball_Simulation_Back_End"));
const windows = process.platform === "win32";

function stop(why) {
  console.error(`\n${why}\n`);
  process.exit(1);
}

function run(command, args) {
  const { status, error } = spawnSync(command, args, { cwd: backend, stdio: "inherit" });
  return !error && status === 0;
}

/** The backend's own Python, with its packages. Made the first time. */
function python() {
  const own = path.join(backend, ".venv", windows ? "Scripts/python.exe" : "bin/python");
  if (!existsSync(own)) {
    console.log("First time: making a Python environment for the backend…");
    if (!["python3.12", "python3", "python"].some((name) => run(name, ["-m", "venv", ".venv"]))) stop("Python 3.12 is needed for the backend: https://www.python.org/downloads/");
  }
  const ready = spawnSync(own, ["-c", "import fastapi, uvicorn, numpy, pandas, openpyxl, psycopg, psycopg_pool, jwt"], { cwd: backend }).status === 0;
  if (!ready) {
    console.log("Installing the backend's packages. This takes a few minutes, once…");
    if (!run(own, ["-m", "pip", "install", "--disable-pip-version-check", "-r", "backend/requirements.txt"])) stop("The backend's packages could not be installed. See the message above.");
  }
  return own;
}

const freePort = () => new Promise((done, fail) => {
  const server = listen().once("error", fail);
  server.listen(0, "127.0.0.1", () => { const { port } = server.address(); server.close(() => done(port)); });
});

if (!existsSync(path.join(backend, "backend", "main.py"))) stop(`The backend isn't at ${backend}. Put its repository there, or set BACKEND_DIR.`);
const exe = python();

const port = await freePort();
const address = `http://127.0.0.1:${port}`;
const env = { ...process.env };
// Without these the backend has no login and keeps careers in files, whatever is set for the deployed one
for (const name of ["SUPABASE_URL", "DATABASE_URL", "FRONTEND_ORIGINS"]) delete env[name];
const api = spawn(exe, ["-m", "uvicorn", "backend.main:app", "--port", String(port), "--log-level", "warning"], { cwd: backend, env, stdio: "inherit" });
let stopping = false;
api.on("exit", (code) => { if (!stopping) stop(`The backend stopped (${code}). See the message above.`); });
process.on("exit", () => { stopping = true; api.kill(); });
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => process.exit(0));

for (let tries = 0; ; tries += 1) {
  if (await fetch(`${address}/api/health`).then((r) => r.ok, () => false)) break;
  if (tries > 240) stop("The backend didn't start within a minute.");
  await new Promise((done) => { setTimeout(done, 250); });
}

// Empty values win over .env.local, so this is without the login even when that file has one
process.env.API_URL = address;
for (const name of ["VITE_API_URL", "VITE_SUPABASE_URL", "VITE_SUPABASE_PUBLISHABLE_KEY"]) process.env[name] = "";
const { createServer } = await import("vite");
const app = await createServer({ root: here, server: { open: !process.argv.includes("--no-open") } });
await app.listen();
const url = app.resolvedUrls.local[0];
console.log(`\n  The game:    ${url}\n\n  No login. Careers are saved in the backend's data/cbb/careers. Ctrl+C stops everything.\n`);
