# Ghost bus, Assignment 4 code (Kartik Gupta, 24371670)

Ghost bus checks the lines on Dublin's bus stop boards against the buses that are actually out there, and lets people on a bus help the people waiting for it. It's the same Next.js app as Assignments 2 and 3, with the stop board, the city screen, the replay and the 3D view added for this one. Everything is in the `ghost-bus/` folder.

## The easy way: just open the live site

https://ghost-bus-a4.vercel.app

It works best on a phone for the stop board and the recorder, and on a laptop for the city screen, so try both if you can.

- **I'm at a stop** finds your nearest stop (your location stays on the phone), or you can type any stop name. Every line on the board gets a check under it. Once a line is overdue, press **Did it come?**.
- **I'm on a bus** is the recorder from Assignments 2 and 3. Type your route, press Start, and keep the screen on. After two matching reports it knows which bus you're on and shares it with people waiting for that bus.
- **Show the whole city** is the map of every Dublin bus, with red rings on positions over 3 minutes old.
- **Try the stop and rider demo** (at the bottom of the first page) is the practice page with made-up data, so you can see all four stamps without waiting for them to happen.
- The replay of my 13 ride is at `/replay`, and the 3D view of it at `/cube`.

## Running it on your own computer

You need Node.js 20 or newer (I used 22.19). From the `ghost-bus` folder:

```
npm install
npm run dev
```

Then open http://localhost:3000. `npm install` also copies the map's background worker into `public/`, the map needs it to draw.

My secret keys (the NTA keys and the Firebase server key) can't go in a zip. So when the app runs without them, every `/api/...` call goes to my live site instead, which has them (that's the `rewrites` part in `next.config.ts`). The pages and everything you see still run on your computer, with the same live data. Location only works on `localhost` or on an HTTPS page, so use a browser on the same computer.

### Only if you want your own copy with your own keys

Put these in a `.env.local` file (or in Vercel's Environment Variables):

- `NTA_KEY`, a free key from https://developer.nationaltransport.ie (GTFS Realtime). `NTA_KEY_TRIPS` is an optional second key, so the two feeds each get their own call a minute.
- `FIREBASE_SERVICE_ACCOUNT`, a service account key from your Firebase project (Project settings, then Service accounts), as one line of JSON.
- `COLLECT_TOKEN`, any password you like, for `/api/collect` (the rush-hour saving).

For your own Firebase project you'd also turn on Anonymous sign-in, publish the rules from `firestore.rules`, and put your web config in `app/firebase.ts`. Then `npx vercel --prod` puts it online.

The timetable files in `public/gtfs/` are already made. If you want to make them again from a newer TFI timetable zip, the scripts are in `scripts/` (`prepare_gtfs.py`, then `prepare_times.py`, then `prepare_trip_end.py`).

## The code

| File | What it does |
| --- | --- |
| `app/analysis.ts` | The maths. Which bus am I on (`phoneGapAtSend`, `whichBus`), how far behind the NTA was along the route line, and the city check |
| `app/verdict.ts` | The stamps for "Did it come?", checked in order |
| `app/nta.ts` | Everything that talks to the NTA, and saving the feed copies in Firestore |
| `app/api/board/route.ts` | One stop's board: the times, the bus behind each line, riders on it, earlier "no bus" answers |
| `app/api/report/route.ts` | "Did it come?" for one trip at one stop, saved in `reports` |
| `app/api/here/route.ts` | Phones saying where they are (a rider's bus, or a waiting person's stop) |
| `app/api/live/route.ts` | The city count and the old positions for the city screen |
| `app/api/collect/route.ts` | Saves both NTA feeds every minute at rush hour (called by cron-job.org) |
| `app/api/nta/route.ts` | The buses of one route for the recorder |
| `app/api/analyse/route.ts`, `app/api/replay/route.ts` | A finished ride, for the replay and the 3D view |
| `app/stop/page.tsx` | The stop board |
| `app/Recorder.tsx`, `app/RideMap.tsx` | The recorder and its map (from Assignments 2 and 3, now matching your bus) |
| `app/live/` | The city screen |
| `app/replay/`, `app/cube/` | The replay and the 3D view (three.js) |
| `app/demo/page.tsx` | The practice page |
| `firestore.rules` | Who may write what in the database |

## Data and credits

- Live bus positions and trip updates: National Transport Authority, GTFS-Realtime, CC BY 4.0, provided as is.
- Timetable: TFI GTFS.
- Map: © OpenFreeMap, © OpenMapTiles, data © OpenStreetMap contributors.
