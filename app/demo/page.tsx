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
    passage: passed ? "The rider’s phone reached this stop at 14:03 on route 13, vehicle 412." : null,
    vehicle, atStop: true, noBusReason: "No vehicle in the saved positions ran this trip. The person checking was at the stop.",
  });
  let boardCheck = "No vehicle in the feed for this trip.";
  if (vehicle) boardCheck = `The NTA last placed vehicle 412 ${vehicle.away} m from this stop, ${age} s ago.`;
  if (linked) boardCheck = passed ? "The rider’s phone has reached this stop." : `The rider’s phone is now ${distance} m from this stop.`;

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
            <h2>{riding ? "On the rider’s phone" : "In the feed"}</h2>
            {riding ? <>
              <p>Route 13 is the service. The NTA calls this particular bus vehicle 412.</p>
              <p>At {phone.time.slice(11, 16)}, the rider is <b>{Math.round(metres(phone.lat, lon, newest.lat, lon))} m</b> ahead of vehicle 412’s last reported position.</p>
              <table className="match-log">
                <caption>Where was the rider when vehicle 412 sent each position?</caption>
                <tbody>{gaps.map((gap, i) => <tr key={positions[i].sentAt}>
                  <th scope="row">{new Date(positions[i].sentAt * 1000).toISOString().slice(11, 16)}</th>
                  <td>{gap === null ? "No phone reading" : `Rider and vehicle ${Math.round(gap)} m apart`}</td>
                </tr>)}</tbody>
              </table>
              <strong>{linked ? "Matched vehicle 412" : "Waiting for a second match"}</strong>
              <p className="small-print">{linked ? `Both times, the rider was within ${MATCH_METRES} m of this vehicle. The stop board can now use the rider’s position.` : `One report puts the rider within ${MATCH_METRES} m of this vehicle. A passing bus could do that once.`}</p>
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
              <p>{boardCheck}</p>
              {checked ? <><strong className={`verdict-stamp ${result.verdict}`}>{STAMPS[result.verdict]}</strong><p>{result.verdict === "late" && riding
                ? "The board time has passed and vehicle 412 is still on its way to this stop."
                : result.reason}</p></> :
                <button className="didnt-come" onClick={() => setChecked(true)}>{passed ? "See arrival evidence" : "Did it come?"}</button>}
            </div>
          </section>
        </div>
        <nav className="demo-nav"><Link href="/live">Open the live city map</Link><Link href="/replay">Replay my route 13 ride</Link></nav>
      </div>
    </main>
  );
}
