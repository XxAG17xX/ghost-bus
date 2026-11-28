"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import "../live/case.css";

const SpaceTime = dynamic(() => import("./SpaceTime"), { ssr: false });

// the same real 13 ride as the replay. ?ride=... shows another one
const DEMO_RIDE = "RPuhqO2U28AEN3sFuDAa";

type Replay = { route: string; myBus: string | null; start: number; end: number; fixes: [number, number, number][]; nta: [number, number, number, number][] };

// exhibit d: the whole ride at once, with time going up
export default function CubePage() {
  const [data, setData] = useState<Replay | null>(null);

  useEffect(() => {
    const ride = new URLSearchParams(window.location.search).get("ride") ?? DEMO_RIDE;
    fetch(`/api/replay?ride=${ride}`).then((r) => r.json()).then(setData);
  }, []);

  // the gap between my phone and the nta position at each moment my app got a new one
  const gaps = data
    ? data.nta.map((n) => {
        let me = data.fixes[0];
        for (const f of data.fixes) if (f[0] <= n[0]) me = f;
        return metres(me[2], me[1], n[2], n[1]);
      })
    : [];
  const sorted = [...gaps].sort((a, b) => a - b);
  const clock = (ms: number) => new Date(ms).toLocaleTimeString("en-IE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Dublin" });

  return (
    <main className="desk">
      <div className="folder">
        <Link href="/" className="tab tab-left">CASE GB-26 · EXHIBIT D · THE RIDE IN TIME</Link>
        <p className="tab tab-right">{data ? `26 Nov · ${clock(data.start)} to ${clock(data.end)}` : "…"}</p>
        <h1 className="case-title">Route {data?.route ?? "…"}, time going up</h1>

        <section className="exhibit">
          <div className="exhibit-map">{data && <SpaceTime fixes={data.fixes} nta={data.nta} start={data.start} end={data.end} />}</div>
          <p className="exhibit-caption">
            <b>Exhibit D.</b> The floor is the map and time goes up, one tick every 5 minutes. Red is my phone. Black is where the NTA said
            my bus was. Thin red lines are the gap each time my app got a new position.
          </p>
        </section>

        <section className="sheet">
          <p className="sheet-head">Bus {data?.myBus ?? "…"}, the whole ride at once</p>
          {!data && <p className="finding-main">Opening the ride…</p>}
          {data && (
            <>
              <p className="finding-main">
                The black line climbs straight up while the NTA position stays the same, then jumps to catch up.
              </p>
              <ol className="findings">
                <li>
                  <span>
                    Middle gap: <b>{Math.round(sorted[Math.floor(sorted.length / 2)] ?? 0)} m</b>
                  </span>
                </li>
                <li>
                  <span>
                    Widest gap: <b>{Math.round(sorted[sorted.length - 1] ?? 0)} m</b>
                  </span>
                </li>
                <li>
                  <span>
                    NTA positions received: <b>{data.nta.length}</b>
                  </span>
                </li>
              </ol>
              <p className="join-what">Drag to turn it, scroll to zoom.</p>
            </>
          )}
        </section>

        <div className="source">
          <p>My own GPS and the NTA GTFS-Realtime positions saved during the ride.</p>
          <p className="scene-tabs">
            <Link href="/replay">Replay</Link>
            <Link href="/live">Back to the city</Link>
          </p>
        </div>
      </div>
    </main>
  );
}

// distance in metres (haversine)
function metres(lat1: number, lon1: number, lat2: number, lon2: number) {
  const r = (x: number) => (x * Math.PI) / 180;
  const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lon2 - lon1) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(a));
}
