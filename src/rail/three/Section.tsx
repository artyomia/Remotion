/**
 * The valve block cut in half. The cut face is a height field: solid metal is
 * flat, and every passage is hollowed out of it, so holes merge cleanly where
 * they meet.
 */
import React, { useMemo } from "react";
import { random } from "remotion";
import * as THREE from "three";
import type { Mats } from "../../cnc/three/kit";
import { AIR, BLOCK, CROSS, crossX, crossY, DUCT, linear, OPEN, PORT, ramp } from "../story";
import { R } from "../theme";
import { box, cyl, merge, noiseTexture, worldUv } from "./geo";
import { Drill } from "./Mill";

const NX = 300;
const NY = 150;

const useFace = (cx: number, cy: number) => {
  const { x: w, y: h } = BLOCK;
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, h, NX, NY).translate(0, h / 2, 0);
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.getAttribute("position").count * 3), 3));
    return g;
  }, [w, h]);
  return useMemo(() => {
    const p = geo.getAttribute("position") as THREE.BufferAttribute;
    const c = geo.getAttribute("color") as THREE.BufferAttribute;
    const n = geo.getAttribute("normal") as THREE.BufferAttribute;
    const r = DUCT.r;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      let deep = 0;
      let nx = 0;
      let ny = 0;
      for (const px of [-PORT.x, PORT.x]) {
        const dx = x - px;
        if (Math.abs(dx) < r && y > DUCT.bottom) {
          const d = Math.sqrt(r * r - dx * dx);
          if (d > deep) { deep = d; nx = -dx / r; ny = 0; }
        }
      }
      const dy = y - cy;
      if (Math.abs(dy) < r && x > cx) {
        const d = Math.sqrt(r * r - dy * dy);
        if (d > deep) { deep = d; nx = 0; ny = -dy / r; }
      }
      p.setZ(i, -deep);
      n.setXYZ(i, nx, ny, Math.sqrt(Math.max(0.02, 1 - nx * nx - ny * ny)));
      // Hatching marks the sawn face, as on a drawing.
      const hatch = ((x + y) / 0.46) % 1;
      const line = Math.abs(((hatch + 1) % 1) - 0.5) < 0.09 ? 0.6 : 1;
      if (deep > 0) c.setXYZ(i, 0.62, 0.68, 0.72);
      else c.setXYZ(i, 0.30 * line, 0.36 * line, 0.40 * line);
    }
    p.needsUpdate = c.needsUpdate = n.needsUpdate = true;
    return geo;
  }, [geo, cx, cy]);
};

/** Distance travelled along the passage: in at the left port, out at the right. */
const place = (s: number, cy: number): [number, number] => {
  const top = 9.6;
  const down = top - cy;
  const over = PORT.x * 2;
  if (s < down) return [-PORT.x, top - s];
  if (s < down + over) return [-PORT.x + (s - down), cy];
  return [PORT.x, cy + (s - down - over)];
};

const COUNT = 300;
const Air: React.FC<{ frame: number }> = ({ frame }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.17, 16, 12),
      new THREE.MeshStandardMaterial({ color: R.air, emissive: R.air, emissiveIntensity: 0.12, roughness: 0.45 }),
      COUNT,
    );
    m.frustumCulled = false;
    return m;
  }, []);
  const mat = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const cy = crossY(frame);
  const stop = 9.6 - DUCT.bottom - 0.2;
  const free = AIR.hit + 9;
  const speed = 0.2;
  for (let i = 0; i < COUNT; i++) {
    const stacked = stop - Math.floor(i / 3) * 0.33;
    const arrive = (f: number) => Math.min((f - AIR.from) * speed - i * 0.115, stacked);
    let s = arrive(Math.min(frame, free));
    // Once the holes meet, the front of the queue moves first.
    if (frame > free) s += Math.max(0, frame - free - i * 0.32) * 0.34;
    const live = s > 0 && s < 24;
    const [x, y] = place(Math.max(0, s), cy);
    const jam = s <= stacked + 0.001 && s >= stacked - 0.001 && frame <= free + i * 0.32;
    const shake = jam ? 0.03 * Math.sin(frame * 0.9 + i * 2.1) : 0;
    const off = (k: string) => (random(`air${k}${i}`) - 0.5) * 0.86;
    const upright = x === -PORT.x || x === PORT.x;
    const a = off("a") + shake;
    const px = upright ? x + a : x;
    const py = upright ? y : y + a;
    const fade = live ? Math.min(1, s / 1.4, Math.max(0, (9.4 - y) / 1.3)) : 0;
    const size = Math.max(1e-4, fade);
    mat.compose(new THREE.Vector3(px, py, -0.12 + off("z") * 0.35), q, new THREE.Vector3(size, size, size));
    mesh.setMatrixAt(i, mat);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

export const Section: React.FC<{ frame: number; mats: Mats }> = ({ frame, mats }) => {
  const { x: w, y: h, z: d } = BLOCK;
  const face = useFace(crossX(frame), crossY(frame));
  const m = useMemo(() => {
    const cast = noiseTexture(11, 4, "cast");
    return {
      face: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.35, roughness: 0.45 }),
      raw: new THREE.MeshStandardMaterial({ color: "#6d787e", metalness: 0.4, roughness: 0.66, bumpMap: cast, bumpScale: 1.4, transparent: true }),
      top: new THREE.MeshStandardMaterial({ color: R.steel, metalness: 1, roughness: 0.27, transparent: true }),
      hole: new THREE.MeshStandardMaterial({ color: "#20272b", roughness: 0.9, transparent: true }),
    };
  }, []);
  const g = useMemo(() => {
    const half = (s: number) => {
      const zc = (s * d) / 4;
      return worldUv(merge([
        box(w, h, 0.02, 0, h / 2, (s * d) / 2), box(0.02, h, d / 2, -w / 2, h / 2, zc),
        box(0.02, h, d / 2, w / 2, h / 2, zc), box(w, 0.02, d / 2, 0, 0.01, zc),
      ]));
    };
    const lid = (s: number) => {
      // Half of the machined top, with half a hole at each port.
      const shape = new THREE.Shape();
      shape.moveTo(-w / 2, 0);
      for (const p of [-PORT.x, PORT.x]) {
        shape.lineTo(p - PORT.r, 0);
        shape.absarc(p, 0, PORT.r, Math.PI, 0, true);
      }
      shape.lineTo(w / 2, 0); shape.lineTo(w / 2, d / 2); shape.lineTo(-w / 2, d / 2); shape.closePath();
      const q = new THREE.ShapeGeometry(shape, 24).rotateX(-Math.PI / 2);
      return s < 0 ? q.translate(0, h, 0) : q.rotateY(Math.PI).translate(0, h, 0);
    };
    return { back: half(-1), front: half(1), lidB: lid(-1), lidF: lid(1), ports: merge([-PORT.x, PORT.x].map((p) => cyl(PORT.r * 0.99, 0.02, "y", p, h - 0.02, 0))) };
  }, [w, h, d]);
  const open = ramp(frame, OPEN.from, OPEN.to);
  const gone = 1 - ramp(frame, OPEN.from + 3, OPEN.from + 17, linear);
  const front = useMemo(() => ({ raw: m.raw.clone(), top: m.top.clone() }), [m]);
  front.raw.opacity = front.top.opacity = gone;
  m.hole.opacity = open > 0.02 ? 0 : 1;
  // The cross drill comes in from the right-hand side, then backs out.
  const tip = crossX(frame);
  const out = ramp(frame, CROSS.to + 1, CROSS.to + 16);
  const plug = ramp(frame, CROSS.to + 12, CROSS.to + 22);
  return (
    <group>
      <mesh geometry={g.back} material={m.raw} castShadow receiveShadow />
      <mesh geometry={g.lidB} material={m.top} castShadow receiveShadow />
      <mesh geometry={face} material={m.face} receiveShadow />
      {gone > 0.01 ? (
        <group position={[0, 0, open * 5]}>
          <mesh geometry={g.front} material={front.raw} castShadow={gone > 0.6} />
          <mesh geometry={g.lidF} material={front.top} />
          {open < 0.02 ? <mesh geometry={g.ports} material={m.hole} position={[0, 0, -open * 5]} /> : null}
        </group>
      ) : null}
      {frame >= CROSS.from - 20 && out < 1 ? (
        <group
          position={[tip - 0.05 + out * 16 + 9 * (1 - ramp(frame, CROSS.from - 20, CROSS.from)), crossY(frame), 0]}
          rotation={[0, 0, -Math.PI / 2]}
        >
          <Drill angle={-frame * 0.5} mats={mats} flute={10.6} />
        </group>
      ) : null}
      {plug > 0.01 ? (
        <group position={[w / 2 - 0.55 + 3 * (1 - plug), crossY(frame), 0]} scale={[1, plug, plug]}>
          <mesh rotation={[0, 0, -Math.PI / 2]} material={mats.brass} castShadow>
            <cylinderGeometry args={[PORT.r * 1.02, PORT.r * 1.02, 1.1, 40]} />
          </mesh>
          <mesh position={[0.72, 0, 0]} rotation={[0, 0, -Math.PI / 2]} material={mats.brass} castShadow>
            <cylinderGeometry args={[1.05, 1.05, 0.36, 6]} />
          </mesh>
        </group>
      ) : null}
      {frame > AIR.from ? <Air frame={frame} /> : null}
    </group>
  );
};
