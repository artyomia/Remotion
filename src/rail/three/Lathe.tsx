/**
 * An axle between centres on a lathe. The tool comes from behind and above, as
 * on a slant-bed machine, so the camera sees the cut. The bar is rebuilt every
 * frame from the pass that is running.
 */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../../lib/shots";
import type { Mats } from "../../cnc/three/kit";
import { AXLE, latheAt, spindleAngle, spindleSpeed, T_DONE, ramp } from "../story";
import { R } from "../theme";
import { Chips } from "./Chips";
import { box, cyl, merge, noiseTexture, polygon, slab } from "./geo";

export const AXIS_Y = 12;
/** Direction from the axis to the tool: up and back. */
const DIR: [number, number] = [Math.SQRT1_2, -Math.SQRT1_2];

const RINGS = 520;
const AROUND = 60;

const useBar = (frame: number) => {
  const g = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const n = (RINGS + 1) * (AROUND + 1) + 2;
    for (const k of ["position", "normal", "color"]) geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    const idx: number[] = [];
    const row = AROUND + 1;
    for (let i = 0; i < RINGS; i++) for (let j = 0; j < AROUND; j++) {
      const a = i * row + j;
      idx.push(a, a + 1, a + row, a + row, a + 1, a + row + 1);
    }
    const c0 = n - 2;
    for (let j = 0; j < AROUND; j++) {
      idx.push(c0, j + 1, j);
      idx.push(c0 + 1, RINGS * row + j, RINGS * row + j + 1);
    }
    geo.setIndex(idx);
    // Blotchy forge scale, fixed to the bar so its turning can be seen.
    const skin: number[] = [];
    for (let i = 0; i <= RINGS; i++) for (let j = 0; j <= AROUND; j++) {
      const u = (i / RINGS) * 40;
      const a = (j / AROUND) * Math.PI * 2;
      const v = Math.sin(u * 0.9 + 2.1 * Math.sin(a * 2)) + Math.sin(u * 2.3 - a * 3) * 0.6 + Math.sin(u * 0.37 + a) * 0.9 + Math.sin(u * 5.1 + a * 5) * 0.3;
      skin.push(v / 2.8);
    }
    return { geo, skin };
  }, []);
  const s = latheAt(frame);
  const pos = g.geo.getAttribute("position").array as Float32Array;
  const nor = g.geo.getAttribute("normal").array as Float32Array;
  const col = g.geo.getAttribute("color").array as Float32Array;
  const uv = g.geo.getAttribute("uv").array as Float32Array;
  const glow = ramp(frame, T_DONE + 30, T_DONE + 50);
  const hot = new THREE.Color(R.cut);
  let o = 0;
  let w = 0;
  const h = AXLE.half;
  const e = 0.02;
  for (let i = 0; i <= RINGS; i++) {
    const x = -h + (i / RINGS) * h * 2;
    const r = s.radius(x);
    const slope = (s.radius(Math.min(h, x + e)) - s.radius(Math.max(-h, x - e))) / (2 * e);
    const c = Math.max(-6, Math.min(6, slope));
    const len = Math.hypot(1, c);
    const bare = s.bare(x);
    // Bearing seats light up once the axle is finished.
    const seat = Math.abs(x) > 16.2 && Math.abs(x) < 19.75 ? glow : 0;
    for (let j = 0; j <= AROUND; j++) {
      const a = (j / AROUND) * Math.PI * 2;
      const cy = Math.cos(a);
      const cz = Math.sin(a);
      const k = i * (AROUND + 1) + j;
      const lump = bare ? 0 : g.skin[k] * 0.035;
      pos[o] = x;
      pos[o + 1] = (r + lump) * cy;
      pos[o + 2] = (r + lump) * cz;
      nor[o] = -c / len;
      nor[o + 1] = cy / len;
      nor[o + 2] = cz / len;
      const v = 0.17 + 0.075 * g.skin[k];
      col[o] = bare ? 0.8 + (hot.r - 0.8) * seat : v * 1.12;
      col[o + 1] = bare ? 0.83 + (hot.g - 0.83) * seat : v;
      col[o + 2] = bare ? 0.85 + (hot.b - 0.85) * seat : v * 0.94;
      uv[w++] = j / AROUND;
      uv[w++] = x;
      o += 3;
    }
  }
  for (const side of [-1, 1]) {
    pos.set([side * h, 0, 0], o);
    nor.set([side, 0, 0], o);
    col.set(s.bare(side * h) ? [0.7, 0.73, 0.75] : [0.14, 0.13, 0.12], o);
    o += 3;
  }
  for (const k of ["position", "normal", "color", "uv"]) g.geo.getAttribute(k).needsUpdate = true;
  return { geo: g.geo, state: s };
};

const chipSource = (f: number): V3 | null => {
  const s = latheAt(f);
  return s.tool.cutting ? [s.tool.x, AXIS_Y + DIR[0] * s.tool.r, DIR[1] * s.tool.r] : null;
};

export const Lathe: React.FC<{ frame: number; mats: Mats }> = ({ frame, mats }) => {
  const { geo, state } = useBar(frame);
  const g = useMemo(() => ({
    body: merge([
      slab(polygon([[-11, 1.6], [-11, 21], [-9.5, 22.5], [0, 22.5], [1.5, 21], [1.5, 1.6]]), 19, 0.5).translate(-25.6, 0, -1),
      slab(polygon([[-4, 6.4], [-3, 16.4], [-1.8, 17.4], [3, 17.4], [4.2, 16.2], [5, 6.4]]), 9, 0.4).translate(30.5, 0, 0),
    ]),
    iron: merge([
      box(80, 4.6, 17, 1, 2.4, -1),
      cyl(1.9, 5, "x", 25.2, AXIS_Y, 0),
      box(12, 1.1, 10, 31, 5.8, 0),
    ]),
    // Upright wall behind the work; the tool slide runs along its rails.
    wall: merge([box(58, 25, 3, 5.6, 16.6, -17.4)]),
    ways: merge([...[-5.4, 4.4].map((z) => box(70, 0.7, 1.4, 6, 4.9, z)), ...[18, 27].map((y) => box(56, 0.9, 1, 5.6, y, -15.5))]),
    carriage: merge([box(10, 9.4, 2, 3.4, 23.5, -14.2)]),
    stripe: merge([box(13.2, 0.7, 19.15, -30.4, 18.6, -1), box(8.6, 0.5, 9.1, 30.9, 14.9, 0)]),
    plate: merge([
      cyl(5.4, 1.3, "x", -23.1, 0, 0, 56), cyl(3, 1, "x", -22, 0, 0, 48),
      ...[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2;
        return box(2.4, 1.1, 1.5, -21, Math.cos(a) * 1.75, Math.sin(a) * 1.75, [a, 0, 0]);
      }),
    ]),
    bolts: merge([0, 1, 2, 3, 4, 5].map((i) => {
      const a = (i / 6) * Math.PI * 2 + 0.5;
      return cyl(0.5, 0.5, "x", -22.3, Math.cos(a) * 4.2, Math.sin(a) * 4.2, 6);
    })),
    centre: cyl(1.5, 3, "x", 21.3, AXIS_Y, 0, 40, 0.25).rotateZ(0),
    // Tool group: origin at the tip, y axis points away from the work.
    holder: merge([box(1.1, 7, 1.1, 0.75, 4.1, 0), box(5.2, 4.6, 5.6, 1.4, 9.2, 0), cyl(3.6, 2.2, "x", 5, 9.2, 0, 8)]),
    slide: merge([box(8, 7, 7, 3.4, 14.4, 0)]),
    insert: slab(polygon([[0, 0], [0.95, 0.42], [1.3, 1.5], [0.34, 1.05]]), 0.42),
  }), []);
  const m = useMemo(() => {
    const lines = noiseTexture(5, 1, "lines");
    lines.repeat.set(1, 1.2);
    return {
      bar: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.92, roughness: 0.3, bumpMap: lines, bumpScale: 0.25 }),
      stripe: new THREE.MeshStandardMaterial({ color: R.paint, roughness: 0.4 }),
      insert: new THREE.MeshStandardMaterial({ color: "#f2c14e", metalness: 1, roughness: 0.28 }),
    };
  }, []);
  const turn = -spindleAngle(frame);
  const { tool } = state;
  return (
    <group>
      <mesh geometry={g.body} material={mats.body} castShadow receiveShadow />
      <mesh geometry={g.iron} material={mats.iron} castShadow receiveShadow />
      <mesh geometry={g.wall} material={mats.body} receiveShadow />
      <mesh geometry={g.ways} material={mats.steel} castShadow receiveShadow />
      <mesh geometry={g.carriage} material={mats.iron} position={[tool.x, 0, 0]} castShadow receiveShadow />
      <mesh geometry={g.stripe} material={m.stripe} />
      <mesh geometry={g.centre} material={mats.steel} castShadow />
      <group position={[0, AXIS_Y, 0]} rotation={[turn, 0, 0]}>
        <mesh geometry={g.plate} material={mats.steelDark} castShadow receiveShadow />
        <mesh geometry={g.bolts} material={mats.dark} />
        <mesh geometry={geo} material={m.bar} castShadow receiveShadow frustumCulled={false} />
      </group>
      <group position={[tool.x, AXIS_Y + DIR[0] * tool.r, DIR[1] * tool.r]} rotation={[-Math.PI / 4, 0, 0]}>
        <mesh geometry={g.insert} material={m.insert} castShadow />
        <mesh geometry={g.holder} material={mats.steelDark} castShadow receiveShadow />
        <mesh geometry={g.slide} material={mats.body} castShadow receiveShadow />
      </group>
      {spindleSpeed(frame) > 0.05 ? (
        <Chips frame={frame} id="t" source={chipSource} aim={[3, 13, 12]} spread={9} size={1.5} perFrame={3} floor={5} />
      ) : null}
    </group>
  );
};
