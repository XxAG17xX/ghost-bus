"use client";

import { useState } from "react";
import Link from "next/link";
import { LIVE_MATCHES, MATCH_METRES, metres, phoneGapAtSend } from "../analysis";
import { judgeTrip, STAMPS } from "../verdict";
import "../stop/stop.css";
import "./demo.css";

// the practice page: made-up data, so i can show every case in the demo without waiting for it to happen.
// it uses the same verdict rules as the real stop board (verdict.ts)

const CASES = ["Rider on board", "Missing trip", "Running late", "Old position"];

// a short made-up ride: the phone moves north towards the stop, one fix a minute from 14:00
const START = Date.parse("2026-11-28T14:00:00Z") / 1000;
const STOP_LAT = 53.347;
const LON = -6.26;
const FIXES = [
  { time: "2026-11-28T14:00:00.000Z", lat: 53.34, lon: LON, accuracy_m: 8 },
  { time: "2026-11-28T14:01:00.000Z", lat: 53.342, lon: LON, accuracy_m: 8 },
  { time: "2026-11-28T14:02:00.000Z", lat: 53.344, lon: LON, accuracy_m: 8 },
  { time: "2026-11-28T14:03:00.000Z", lat: STOP_LAT, lon: LON, accuracy_m: 8 },
];
// the two positions the nta sends for bus 412, a little behind the phone each time
const POSITIONS = [
  { sentAt: START, lat: 53.34 - 0.0001, lon: LON },
  { sentAt: START + 60, lat: 53.342 - 0.0001, lon: LON },
];

export default function DemoPage() {
  const [scenario, setScenario] = useState("Rider on board");
  const [step, setStep] = useState(0); // 0 = one nta position, 1 = two positions, 2 = rode past the stop
  const [checked, setChecked] = useState(false);

  const riding = scenario === "Rider on board";
  const missing = scenario === "Missing trip";
  const phone = FIXES[step + 1];
  const newest = step === 0 ? POSITIONS[0] : POSITIONS[1];

  // where the phone was when bus 412 sent each position (same check as the real recorder)
  const gaps = [];
  for (let i = 0; i <= Math.min(step, 1); i++) {
    gaps.push(phoneGapAtSend(FIXES, POSITIONS[i]));
  }
  let matches = 0;
  for (const gap of gaps) {
    if (gap !== null && gap < MATCH_METRES) matches++;
  }
  const linked = riding && matches >= LIVE_MATCHES;
  const distance = Math.round(metres(phone.lat, LON, STOP_LAT, LON));
  const passed = linked && distance <= 80;

  // the bus running this trip, as the feed sees it
  let age = 25;
  if (scenario === "Old position") age = 260;
  if (riding) age = Date.parse(phone.time) / 1000 - newest.sentAt;
  let away = 480;
  if (riding) away = Math.round(metres(newest.lat, LON, STOP_LAT, LON));
  const vehicle = missing ? null : { id: "412", age: age, away: away };

  const result = judgeTrip({
    passage: passed ? "Someone was on bus 412. Their phone passed this stop at 14:03." : null,
    vehicle: vehicle,
    atStop: true,
    noBusReason: "No bus ran this trip in the last 24 minutes, while the board kept showing it.",
  });

  function choose(next: string) {
    setScenario(next);
    setStep(0);
    setChecked(false);
  }

  function nextStep() {
    setStep((step + 1) % 3);
    setChecked(false);
  }

  return (
    <main className="case-phone practice">
      <div className="phone-folder">
        <Link className="phone-tab" href="/">CASE GB-26 · PRACTICE</Link>
        <h1 className="stop-name">Try a bus trip</h1>
        <p className="stop-meta">Practice data · Choose what happens on route 13.</p>

        <div className="case-options" role="group" aria-label="Trip example">
          {CASES.map((name) => (
            <button key={name} aria-pressed={scenario === name} onClick={() => choose(name)}>
              {name}
            </button>
          ))}
        </div>

        <div className="demo-pair">
          <section>
            {riding && (
              <>
                <h2>On the rider’s phone</h2>
                <p>The rider is on a 13. The NTA calls this bus vehicle 412.</p>
                <p>
                  At {phone.time.slice(11, 16)}, the rider is <b>{Math.round(metres(phone.lat, LON, newest.lat, LON))} m</b> ahead of
                  vehicle 412’s last reported position.
                </p>
                <table className="match-log">
                  <caption>Where was the rider when vehicle 412 sent each position?</caption>
                  <tbody>
                    {gaps.map((gap, i) => (
                      <tr key={i}>
                        <th scope="row">{new Date(POSITIONS[i].sentAt * 1000).toISOString().slice(11, 16)}</th>
                        <td>{gap === null ? "No phone reading" : `Rider and vehicle ${Math.round(gap)} m apart`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <strong>{linked ? "Matched vehicle 412" : "Waiting for a second match"}</strong>
                <p className="small-print">{matchText(linked)}</p>
                <button className="case-button" onClick={nextStep}>
                  {stepButton(step)}
                </button>
              </>
            )}
            {!riding && (
              <>
                <h2>In the feed</h2>
                <p>{feedText(scenario)[0]}</p>
                <p>{feedText(scenario)[1]}</p>
              </>
            )}
          </section>

          <section>
            <h2>At the stop</h2>
            <p className="stop-meta">Example stop · Board time 13:58 · Now {riding ? phone.time.slice(11, 16) : "14:02"}</p>
            <p className="board board-line">
              <span>13</span>
              <span className="to">City centre</span>
              <span>Overdue</span>
            </p>
            <div className="check" aria-live="polite">
              <p>{boardCheck(vehicle, linked, passed, distance)}</p>
              {checked && (
                <>
                  <strong className={`verdict-stamp ${result.verdict}`}>{STAMPS[result.verdict]}</strong>
                  <p>{result.verdict === "late" && riding ? "The board time has passed and vehicle 412 is still on its way to this stop." : result.reason}</p>
                </>
              )}
              {!checked && (
                <button className="didnt-come" onClick={() => setChecked(true)}>
                  {passed ? "See arrival evidence" : "Did it come?"}
                </button>
              )}
            </div>
          </section>
        </div>

        <nav className="demo-nav">
          <Link href="/live">Open the live city map</Link>
          <Link href="/replay">Replay my route 13 ride</Link>
        </nav>
      </div>
    </main>
  );
}

// the line under the board, the same sentences the real stop board uses
function boardCheck(vehicle: { age: number; away: number } | null, linked: boolean, passed: boolean, distance: number) {
  if (linked && passed) return "Someone on this bus: it already went past this stop.";
  if (linked) return `Someone on this bus: ${distance} m away.`;
  if (!vehicle) return "No bus is running this trip right now.";
  if (vehicle.age > 180) return `Bus 412's position is ${Math.round(vehicle.age / 60)} min old. It could be anywhere.`;
  return `Bus 412 is ${vehicle.away} m away, seen ${vehicle.age} s ago.`;
}

// what the rider's phone says about the match
function matchText(linked: boolean) {
  if (linked) return `Both times, the rider was within ${MATCH_METRES} m of this vehicle. The stop board can now use the rider’s position.`;
  return `One report puts the rider within ${MATCH_METRES} m of this vehicle. A passing bus could do that once.`;
}

// the button that moves the made-up ride on
function stepButton(step: number) {
  if (step === 0) return "Receive next NTA position";
  if (step === 1) return "Ride past the stop";
  return "Restart ride";
}

// the two lines explaining the other three cases
function feedText(scenario: string) {
  if (scenario === "Missing trip") {
    return ["The board still lists this trip, but no bus in the feed is running it.", "A later 13 has its own trip ID and its own line on the board."];
  }
  if (scenario === "Running late") {
    return ["The board time has passed, but the bus running this trip has a fresh position and is still coming.", "That makes it late, and it isn't a ghost."];
  }
  return ["The bus running this trip stopped sending positions before it reached the stop.", "Over 3 minutes old gets a red ring on the city map."];
}
