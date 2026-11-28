"use client";

import { useState } from "react";
import Link from "next/link";
import { LIVE_MATCHES, MATCH_METRES, metres, phoneGapAtSend } from "../analysis";
import { judgeTrip, STAMPS } from "../verdict";
import "../stop/stop.css";
import "./demo.css";

const cases = ["Rider on board", "Missing trip", "Running late", "Old position"] as const;
type Scenario = typeof cases[number];

// a short example ride, with the phone moving north towards the stop
const start = Date.parse("2026-11-28T14:00:00Z") / 1000;
const stopLat = 53.347;
const lon = -6.26;
const fixes = [53.34, 53.342, 53.344, stopLat].map((lat, i) => ({
  time: new Date((start + 60 * i) * 1000).toISOString(), lat, lon, accuracy_m: 8,
}));
const positions = fixes.slice(0, 2).map((fix, i) => ({ sentAt: start + 60 * i, lat: fix.lat - 0.0001, lon }));

export default function DemoPage() {
  const [scenario, setScenario] = useState<Scenario>("Rider on board");
  const [step, setStep] = useState(0);
  const [checked, setChecked] = useState(false);
  const riding = scenario === "Rider on board";
  const missing = scenario === "Missing trip";
  const newest = positions[Math.min(step, 1)];
  const phone = fixes[step + 1];
  const gaps = positions.slice(0, step + 1).map((bus) => phoneGapAtSend(fixes, bus));
  const matches = gaps.filter((gap) => gap !== null && gap < MATCH_METRES).length;
  const linked = riding && matches >= LIVE_MATCHES;
  const distance = Math.round(metres(phone.lat, lon, stopLat, lon));
  const passed = linked && distance <= 80;
  const age = scenario === "Old position" ? 260 : riding ? (Date.parse(phone.time) / 1000 - newest.sentAt) : 25;
  const vehicle = missing ? null : { id: "412", age, away: riding ? Math.round(metres(newest.lat, lon, stopLat, lon)) : 480 };
  const result = judgeTrip({
    passage: passed ? "The rider on bus 412 passed this stop at 14:03." : null,
    vehicle, atStop: true, noBusReason: "No vehicle in the saved positions ran this trip. The person checking was at the stop.",
  });
  let boardCheck = "No vehicle in the feed for this trip.";
  if (vehicle) boardCheck = `Bus 412 was ${vehicle.away} m away. Position ${age} s old.`;
  if (linked) boardCheck = passed ? "Someone on this bus already passed the stop." : `Someone on this bus is ${distance} m away.`;

  function choose(next: Scenario) {
    setScenario(next);
    setStep(0);
    setChecked(false);
  }
  return (
    <main className="case-phone practice">
      <div className="phone-folder">
        <Link className="phone-tab" href="/">Ghost bus · Home</Link>
        <h1 className="stop-name">Try a bus trip</h1>
        <p className="stop-meta">Practice data · Choose what happens on route 13.</p>
        <div className="case-options" role="group" aria-label="Trip example">
          {cases.map((name) => <button key={name} aria-pressed={scenario === name} onClick={() => choose(name)}>{name}</button>)}
        </div>
        <div className="demo-pair">
          <section>
            <h2>{riding ? "On the bus" : "In the feed"}</h2>
            {riding ? <>
              <p>Recording route 13 · {phone.time.slice(11, 16)}</p>
              <p>The latest NTA dot is {Math.round(metres(phone.lat, lon, newest.lat, lon))} m from the phone now. When the bus sent it at {new Date(newest.sentAt * 1000).toISOString().slice(11, 16)}, the gap was {Math.round(gaps.at(-1) ?? 0)} m.</p>
              <strong>{linked ? "Matched bus 412" : "First match for bus 412"} · {matches} of {LIVE_MATCHES} positions</strong>
              <p className="small-print">Two different reports within {MATCH_METRES} m of the phone at the time they were sent identify the bus.</p>
              <button className="case-button" onClick={() => { setStep((step + 1) % 3); setChecked(false); }}>
                {["Receive next NTA position", "Ride past the stop", "Restart ride"][step]}
              </button>
            </> : <>
              <p>{missing ? "The board still lists the trip. Every vehicle in the saved snapshots has a different trip ID." :
                scenario === "Running late" ? "Bus 412 is still approaching. Its position was updated 25 seconds ago." :
                "Bus 412 last sent its position 4 minutes and 20 seconds ago. That position was before the stop."}</p>
              <p>{missing ? "A later 13 has its own trip ID and its own line on the board." :
                scenario === "Running late" ? "The advertised arrival time has passed. The vehicle is still 480 m away." :
                "A position over 3 minutes old gets a red ring on the city map."}</p>
            </>}
          </section>
          <section>
            <h2>At the stop</h2>
            <p className="stop-meta">Example stop · Board time 13:58 · Now {riding ? phone.time.slice(11,16) : "14:02"}</p>
            <p className="board board-line"><span>13</span><span className="to">City centre</span><span>Overdue</span></p>
            <div className="check" aria-live="polite">
              {checked ? <><strong className={`verdict-stamp ${result.verdict}`}>{STAMPS[result.verdict]}</strong><p>{result.reason}</p></> :
                <><p>{boardCheck}</p><button className="didnt-come" onClick={() => setChecked(true)}>Did it come?</button></>}
            </div>
          </section>
        </div>
        <nav className="demo-nav"><Link href="/live">Open the live city map</Link><Link href="/replay">Replay my route 13 ride</Link></nav>
      </div>
    </main>
  );
}
