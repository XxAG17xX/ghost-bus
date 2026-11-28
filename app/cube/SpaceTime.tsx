"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

// the space-time view: the map is the floor and time goes up.
// red = my phone on the bus, black = where the nta said my bus was when my app got it.
// a thin red line joins the two at every moment my app got a new nta position, so the lag is a visible gap
type Props = { fixes: [number, number, number][]; nta: [number, number, number, number][]; start: number; end: number };

export default function SpaceTime({ fixes, nta, start, end }: Props) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current!;
    // turn lon/lat into flat metres around the middle of my ride, 1 unit = 100 m
    let latSum = 0;
    let lonSum = 0;
    for (const f of fixes) {
      latSum += f[2];
      lonSum += f[1];
    }
    const lat0 = latSum / fixes.length;
    const lon0 = lonSum / fixes.length;
    const flat = (lon: number, lat: number) => [((lon - lon0) * 111320 * Math.cos((lat0 * Math.PI) / 180)) / 100, (-(lat - lat0) * 111320) / 100];
    const xs = fixes.map((f) => flat(f[1], f[2])[0]);
    const zs = fixes.map((f) => flat(f[1], f[2])[1]);
    const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
    // the whole ride is about 0.8 of the map's size tall
    const up = (t: number) => ((t - start) / (end - start)) * size * 0.8;

    // where i was at time t (the last fix before it)
    const meAt = (t: number) => {
      let best = fixes[0];
      for (const f of fixes) if (f[0] <= t) best = f;
      return best;
    };

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#f4eedf");
    const camera = new THREE.PerspectiveCamera(35, el.clientWidth / el.clientHeight, 0.1, 5000);
    camera.position.set(size * 1.05, size * 0.8, size * 1.2);
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(el.clientWidth, el.clientHeight);
    el.appendChild(renderer.domElement);

    const ink = new THREE.MeshBasicMaterial({ color: "#1c1a17" });
    const red = new THREE.MeshBasicMaterial({ color: "#b3312a" });
    const gapMat = new THREE.MeshBasicMaterial({ color: "#b3312a", transparent: true, opacity: 0.6 });
    const floorLine = new THREE.LineBasicMaterial({ color: "#8f8676" });

    // a tube through a list of points
    const tube = (points: THREE.Vector3[], radius: number, material: THREE.Material) => {
      const path = new THREE.CurvePath<THREE.Vector3>();
      for (let i = 0; i < points.length - 1; i++) path.add(new THREE.LineCurve3(points[i], points[i + 1]));
      return new THREE.Mesh(new THREE.TubeGeometry(path, Math.max(1, points.length * 2), radius, 6, false), material);
    };

    // my phone: every 5th fix is plenty
    const mine = fixes.filter((_, i) => i % 5 === 0).map((f) => {
      const [x, z] = flat(f[1], f[2]);
      return new THREE.Vector3(x, up(f[0]), z);
    });
    scene.add(tube(mine, size * 0.009, red));

    // the nta position stays where it is until my app gets a new one, so it climbs straight up and then jumps
    const claims: THREE.Vector3[] = [];
    nta.forEach((n, i) => {
      const [x, z] = flat(n[1], n[2]);
      claims.push(new THREE.Vector3(x, up(n[0]), z));
      const next = i + 1 < nta.length ? nta[i + 1][0] : end;
      claims.push(new THREE.Vector3(x, up(next), z));
    });
    if (claims.length > 1) scene.add(tube(claims, size * 0.007, ink));

    // the gap at each moment my app got a new nta position
    for (const n of nta) {
      const me = meAt(n[0]);
      const [mx, mz] = flat(me[1], me[2]);
      const [bx, bz] = flat(n[1], n[2]);
      const y = up(n[0]);
      scene.add(tube([new THREE.Vector3(mx, y, mz), new THREE.Vector3(bx, y, bz)], size * 0.004, gapMat));
    }

    // the floor: my route drawn flat, like the map, and a faint grid
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(mine.map((p) => new THREE.Vector3(p.x, 0, p.z))), floorLine));
    const grid = new THREE.GridHelper(size * 1.4, 14, "#d9cfb8", "#e6dcc6");
    grid.position.set((Math.max(...xs) + Math.min(...xs)) / 2, 0, (Math.max(...zs) + Math.min(...zs)) / 2);
    scene.add(grid);

    // a time pole in the corner with a tick every 5 minutes
    const corner = new THREE.Vector3(Math.min(...xs) - size * 0.15, 0, Math.max(...zs) + size * 0.15);
    scene.add(tube([corner, new THREE.Vector3(corner.x, up(end), corner.z)], size * 0.003, ink));
    for (let t = start; t <= end; t += 5 * 60_000) {
      const y = up(t);
      scene.add(tube([new THREE.Vector3(corner.x, y, corner.z), new THREE.Vector3(corner.x + size * 0.05, y, corner.z)], size * 0.002, ink));
    }
    // the start and end times written next to the pole
    const clock = (t: number) => new Date(t).toLocaleTimeString("en-IE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Dublin" });
    scene.add(label(clock(start), new THREE.Vector3(corner.x + size * 0.12, size * 0.03, corner.z), size));
    scene.add(label(clock(end), new THREE.Vector3(corner.x + size * 0.12, up(end) + size * 0.03, corner.z), size));

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(grid.position.x, up(end) / 2, grid.position.z);
    controls.enableDamping = true;
    // turns slowly on its own until someone drags it, unless the laptop asks for less motion
    controls.autoRotate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    controls.autoRotateSpeed = 0.6;
    controls.addEventListener("start", () => (controls.autoRotate = false));

    let frame = 0;
    const draw = () => {
      controls.update();
      renderer.render(scene, camera);
      frame = requestAnimationFrame(draw);
    };
    draw();

    const resize = new ResizeObserver(() => {
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
    });
    resize.observe(el);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      controls.dispose();
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
  }, [fixes, nta, start, end]);

  return <div ref={box} className="h-full w-full" role="img" aria-label="Space-time view of the ride: time goes up, my phone in red, the NTA position in black, thin red lines show the gap" />;
}

// a bit of text that always faces the camera, drawn on a small canvas
function label(text: string, position: THREE.Vector3, size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 96;
  const pen = canvas.getContext("2d")!;
  pen.fillStyle = "#1c1a17";
  pen.font = "bold 64px Courier New, monospace";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText(text, 128, 48);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas) }));
  sprite.position.copy(position);
  sprite.scale.set(size * 0.16, size * 0.06, 1);
  return sprite;
}
