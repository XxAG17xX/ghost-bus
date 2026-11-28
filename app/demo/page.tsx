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
    passage: passed ? "Someone was on bus 412. Their phone passed this stop at 14:03." : null,
    vehicle, atStop: true, noBusReason: "No bus ran this trip in the last 24 minutes, while the board kept showing it.",
  });
  // the same lines the real stop board uses
  let boardCheck = "No bus is running this trip right now.";
  if (vehicle) boardCheck = age > 180 ? `Bus 412's position is ${Math.round(age / 60)} min old. It could be anywhere.` : `Bus 412 is ${vehicle.away} m away, seen ${age} s ago.`;
  if (linked) boardCheck = passed ? "Someone on this bus: it already went past this stop." : `Someone on this bus: ${distance} m away.`;

  function choose(next: Scenario) {
    setScenario(next);
    setStep(0);
    setChecked(false);
  }
  return (
    <main className="case-phone practice">
      <div className="phone-folder">
        <Link className="phone-tab" href="/">CASE GB-26 · PRACTICE</Link>
        <h1 className="stop-name">Try a bus trip</h1>
        <p className="stop-meta">Practice data · Choose what happens on route 13.</p>
        <div className="case-options" role="group" aria-label="Trip example">
          {cases.map((name) => <button key={name} aria-pressed={scenario === name} onClick={() => choose(name)}>{name}</button>)}
        </div>
        <div className="demo-pair">
          <section>
            <h2>{riding ? "On the rider’s phone" : "In the feed"}</h2>
            {riding ? <>
              <p>The rider is on a 13. The NTA calls this bus vehicle 412.</p>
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
              <p>{missing ? "The board still lists this trip, but no bus in the feed is running it." :
                scenario === "Running late" ? "The board time has passed, but the bus running this trip has a fresh position and is still coming." :
                "The bus running this trip stopped sending positions before it reached the stop."}</p>
              <p>{missing ? "A later 13 has its own trip ID and its own line on the board." :
                scenario === "Running late" ? "That makes it late, and it isn't a ghost." :
                "Over 3 minutes old gets a red ring on the city map."}</p>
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
