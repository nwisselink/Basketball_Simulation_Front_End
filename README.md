# Basketball Simulation: front end

A React app with the whole game: careers, single games, and an analytics lab for data you
upload. It talks to the FastAPI backend in
[Basketball_Simulation_Back_End](https://github.com/nwisselink/Basketball_Simulation_Back_End), which runs the simulation in `basketball_sim`.

## Node.js

It needs Node.js 22 or newer. Without a system-wide install, Node can live in the Python virtual environment:

```
pip install nodejs-wheel
```

`node` and `npm` then work wherever that environment is activated.

## Try it without a login

With the backend's repository in the folder next to this one (or its place in `BACKEND_DIR`), after `npm install`:

```
npm run local
```

This starts the backend and the app together and opens the game, with the login off even if `.env.local` sets one. The first time it
makes the backend's Python environment (`.venv`, Python 3.12), which takes a few minutes. Ctrl+C stops both.

## Preferences

**Preferences** at the top has light and dark, the size of the text, an easier typeface, stronger contrast, and the team names. They are kept in
the browser. For the real schools, conferences and tournaments, upload `name_packs/real_teams.json` from the backend's repository there.

## Terms and tracking

`/terms` and `/tracking`, linked at the bottom of every page, are placeholders (`src/pages/Legal.jsx`): write the real texts before the game goes public.
Nothing is tracked. `src/tracking.js` is the one place to connect a service for visitor statistics.

## Security

The built page may only load from and talk to itself, `VITE_API_URL` and `VITE_SUPABASE_URL` (a Content-Security-Policy, made in `vite.config.js`), so something
new, such as a service for visitor statistics, has to be added there. The other security headers are in `vercel.json`. A build with a secret key or a database password
in it stops. `public/robots.txt` keeps search engines out of people's own pages; it is a request, and the login is what protects them.

## Games on the player's device (an experiment)

`/device-test`, which nothing links to, plays the same single games in the browser and on the server and compares them. The browser runs the
backend's own Python with [Pyodide](https://pyodide.org), in a worker (`src/device/`). The code and teams come from the backend (`backend/device.py`), Pyodide from a CDN.

## Run it

The backend first, from a copy of its repository:

```
pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --reload
```

Then the app, in a second terminal in this folder:

```
npm install
npm run dev                                      # http://localhost:5173
```

The page updates as you save. `npm run dev` passes `/api` on to port 8000; set `API_URL` for another address.

To have the backend serve the app too, put this repository in a folder called `frontend` inside the backend's and run
`npm run build` in it. Both are then on http://127.0.0.1:8000.

## Put it on Vercel

Vercel only hosts the app. The backend, with the simulation and the saved careers, runs somewhere else, and the app calls it.

**The backend** goes on a host that keeps one process running. Vercel's functions don't fit: open careers, single games and
jobs are in memory. [Its README](https://github.com/nwisselink/Basketball_Simulation_Back_End/blob/main/backend/README.md) has the steps for Railway or Render, and for the Supabase project with the database and the login.

**The app**, in a new Vercel project for this repository:

1. Leave the build settings as they are. They come from `vercel.json`.
2. Add the environment variable `VITE_API_URL` with the backend's address, such as `https://basketball-simulation-api.onrender.com`, without `/api`.
   It has to be https, or the build stops with a message.
   To only test the deployment, leave it out: the app builds, and its pages say that there is no backend.
3. For the login, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from the Supabase project's settings. The backend needs the same address as `SUPABASE_URL`.
   Use the publishable key: a secret one would be readable for everybody, so the build refuses it.
4. Deploy. All of this is built into the app, so deploy again after changing it.

Without the two Supabase variables the app has no login, which only fits a backend without `SUPABASE_URL`, such as on your own computer. To try the login there, put them in a file
called `.env.local` (git ignores it).

Anywhere but on Vercel, without `VITE_API_URL` the app expects the backend at its own address, as in the sections above.

## Where things are

```
src/api.js              where the backend is, every call to it, and waiting for slow ones
src/login.js            logging in with Supabase, and the token for the backend
src/career/             careers: Career.jsx is the frame with the list of pages, context.jsx how a page reads and changes
                        the career, then one file per page; recruiting/ has the two recruiting boards.
                        tour.js has the steps of the walkthrough, Tour.jsx draws it. options.jsx has the modes and the difficulty.
                        Moment.jsx has the year's steps, its milestones and the stakes of a game, NextSeason.jsx next season's schedule.
                        Playbook.jsx is the play designer and the library, PlayCourt.jsx its court, Defense.jsx the same for defenses
src/components/Bracket.jsx   tournament brackets, played or projected
src/lab/                the analytics lab, for careers and uploaded data; charts.jsx draws the maps
src/pages/              the login, saved careers, a new career, single games, and the datasets of the lab (Datasets.jsx, Dataset.jsx)
src/components/         tables, tabs and inputs (ui.jsx), the court (Court.jsx), the call sheet (CallSheet.jsx), box score; live/ has the parts of a live game
```

And in the backend's repository:

```
backend/main.py          the app and the endpoints of single games
backend/career_routes.py the endpoints of careers and the lab
backend/career_views.py  what each page of a career shows; hidden ratings are left out here
backend/career_actions.py what a coach can do
backend/careers.py       open careers and the jobs that run in the background
```

Playing many games takes a while, so those calls start a job and the app asks `/api/jobs/<id>` how far it is. A career is
saved after every change. Single live games are only in the backend's memory: they are gone when it stops, or when it
reloads after a change.
