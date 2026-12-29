# Basketball Simulation: front end

A React app with the whole game: careers with everything the Streamlit dashboard has, single games, and an analytics lab for data you
upload. It talks to the FastAPI backend in
[Basketball_Simulation_Back_End](https://github.com/nwisselink/Basketball_Simulation_Back_End), which runs the simulation in `basketball_sim`.

Careers are the same files the dashboard uses (`data/cbb/careers`), so either can open them. Don't play one career in
both at the same time: the dashboard doesn't notice what changed here, and saves over it.

## Node.js

It needs Node.js 22 or newer. Without a system-wide install, Node can live in the Python virtual environment:

```
pip install nodejs-wheel
```

`node` and `npm` then work wherever that environment is activated.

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

**The backend** goes on a host that keeps one process running and has a disk that stays. Vercel's functions don't fit: careers are files, and open
games and jobs are in memory. [Its README](https://github.com/nwisselink/Basketball_Simulation_Back_End/blob/main/backend/README.md) has the steps for Render, and what to know about who can use it.

**The app**, in a new Vercel project for this repository:

1. Leave the build settings as they are. They come from `vercel.json`.
2. Add the environment variable `VITE_API_URL` with the backend's address, such as `https://basketball-simulation-api.onrender.com`, without `/api`.
   It has to be https, or the build stops with a message.
   To only test the deployment, leave it out: the app builds, and its pages say that there is no backend.
3. Deploy. The address is built into the app, so deploy again after changing it.

Anywhere but on Vercel, without `VITE_API_URL` the app expects the backend at its own address, as in the sections above.

## Where things are

```
src/api.js              where the backend is, every call to it, and waiting for slow ones
src/career/             careers: Career.jsx is the frame with the list of pages, context.jsx how a page reads and changes
                        the career, then one file per page; recruiting/ has the two recruiting boards.
                        tour.js has the steps of the walkthrough, Tour.jsx draws it. options.jsx has the modes and the difficulty.
                        Playbook.jsx is the play designer and the library, PlayCourt.jsx its court, Defense.jsx the same for defenses
src/lab/                the analytics lab, for careers and uploaded data; charts.jsx draws the maps
src/pages/              saved careers, a new career, single games, and the datasets of the lab (Datasets.jsx, Dataset.jsx)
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
