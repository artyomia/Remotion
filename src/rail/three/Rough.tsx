/** A casting and a forging: only the faces that touch other parts get cut. */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Mats } from "../../cnc/three/kit";
import { Tool } from "../../cnc/three/Tool";
import type { V3 } from "../../lib/shots";
import { ADAPTER, ADAPTER_AT, cutterAt, cutterBusy, JOB, jobAt, LINK, LINK_AT, ramp } from "../story";
import { R } from "../theme";
import { Chips } from "./Chips";
import { along, box, cyl, merge, noiseTexture } from "./geo";
import { Strips } from "./Mill";
import { adapterRough, linkRough } from "./parts";

const TAU = Math.PI * 2;
/** Flat ring from angle 0 to `sweep`, facing up. */
const Ring: React.FC<{ ri: number; ro: number; from: number; sweep: number; y: number; mat: THREE.Material }> = ({ ri, ro, from, sweep, y, mat }) =>
  sweep < 0.01 ? null : (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} material={mat} receiveShadow>
      <ringGeometry args={[ri, ro, Math.max(3, Math.ceil(sweep * 14)), 1, from, sweep]} />
    </mesh>
  );

const Eye: React.FC<{ x: number; ri: number; ro: number; k: number; mark: number; m: { hot: THREE.Material; cut: THREE.Material; hotIn: THREE.Material; cutIn: THREE.Material } }> = ({
  x, ri, ro, k, mark, m,
}) => {
  const h = LINK.top * 2;
  const deep = h * k;
  return (
    <group position={[x, 0, 0]}>
      {mark > 0.01 ? (
        <>
          <Ring ri={ri} ro={ro - 0.2} from={k * TAU} sweep={(1 - k) * TAU} y={LINK.top + 0.02} mat={m.hot} />
          <Ring ri={ri} ro={ro - 0.2} from={0} sweep={k * TAU} y={LINK.top + 0.02} mat={m.cut} />
          {k < 1 ? <mesh material={m.hotIn} position={[0, -deep / 2, 0]}><cylinderGeometry args={[ri - 0.01, ri - 0.01, h - deep, 48, 1, true]} /></mesh> : null}
          {k > 0 ? <mesh material={m.cutIn} position={[0, (h - deep) / 2, 0]}><cylinderGeometry args={[ri - 0.01, ri - 0.01, deep, 48, 1, true]} /></mesh> : null}
        </>
      ) : null}
    </group>
  );
};

/** Inside of the saddle, from the front edge back to a fraction of its depth. */
const Saddle: React.FC<{ z0: number; z1: number; mat: THREE.Material }> = ({ z0, z1, mat }) => {
  const len = z1 - z0;
  const geo = useMemo(
    () => (len < 0.01 ? null : along(new THREE.CylinderGeometry(ADAPTER.bore - 0.02, ADAPTER.bore - 0.02, len, 56, 1, true, Math.PI / 2, Math.PI), "z")),
    [len],
  );
  return geo ? <mesh geometry={geo} material={mat} position={[0, 0, (z0 + z1) / 2]} /> : null;
};

const source = (f: number): V3 | null => (cutterBusy(f) ? cutterAt(f) : null);

export const Rough: React.FC<{ frame: number; mats: Mats }> = ({ frame, mats }) => {
  const j = jobAt(frame);
  const g = useMemo(() => ({
    link: linkRough(),
    adapter: adapterRough(),
    borer: merge([cyl(ADAPTER.bore - 0.42, 1.3, "z", 0, 0, 0, 56), cyl(1.5, 14, "z", 0, 0, 7.4, 36)]),
    teeth: merge([0, 1, 2, 3, 4, 5, 6, 7].map((i) => box(0.6, 0.34, 1, ADAPTER.bore - 0.34, 0, -0.2).rotateZ((i / 8) * TAU))),
  }), []);
  const m = useMemo(() => {
    const cast = noiseTexture(23, 5, "cast");
    const fine = noiseTexture(7, 1, "lines");
    fine.repeat.set(0.3, 0.3);
    const hot = { color: "#dc5200", emissive: R.cut, emissiveIntensity: 0.04, roughness: 0.55, transparent: true };
    const cut = { color: R.steel, metalness: 1, roughness: 0.26, bumpMap: fine, bumpScale: 0.25 };
    return {
      cast: new THREE.MeshStandardMaterial({ color: R.rough, metalness: 0.3, roughness: 0.78, bumpMap: cast, bumpScale: 3.2 }),
      forged: new THREE.MeshStandardMaterial({ color: "#4b525a", metalness: 0.4, roughness: 0.62, bumpMap: cast, bumpScale: 1.6 }),
      hot: new THREE.MeshStandardMaterial(hot),
      hotIn: new THREE.MeshStandardMaterial({ ...hot, side: THREE.BackSide }),
      cut: new THREE.MeshStandardMaterial(cut),
      cutIn: new THREE.MeshStandardMaterial({ ...cut, side: THREE.BackSide }),
      gold: new THREE.MeshStandardMaterial({ color: "#f2c14e", metalness: 1, roughness: 0.28 }),
    };
  }, []);
  m.hot.opacity = m.hotIn.opacity = j.mark;
  // Once everything is cut, the finished faces light up again next to the rough skin.
  const lit = ramp(frame, JOB.top.to + 2, JOB.top.to + 18);
  for (const c of [m.cut, m.cutIn]) {
    c.color.set(R.steel).lerp(new THREE.Color("#e65a04"), lit);
    c.metalness = 1 - 0.6 * lit;
    c.roughness = 0.26 + 0.2 * lit;
  }
  const { w, h, d } = ADAPTER;
  const tip = cutterAt(frame);
  const front = d / 2;
  const zc = front - j.bore * d;
  const borerIn = ramp(frame, JOB.bore.from - 24, JOB.bore.from);
  const borerOut = ramp(frame, JOB.bore.to, JOB.bore.to + 16);
  return (
    <group>
      <group position={LINK_AT}>
        <mesh geometry={g.link} material={m.forged} castShadow receiveShadow />
        <Eye x={LINK.a} ri={LINK.ia} ro={LINK.ra} k={j.eyeA} mark={j.mark} m={m} />
        <Eye x={LINK.b} ri={LINK.ib} ro={LINK.rb} k={j.eyeB} mark={j.mark} m={m} />
      </group>
      <group position={ADAPTER_AT}>
        <mesh geometry={g.adapter} material={m.cast} castShadow receiveShadow />
        {j.mark > 0.01 ? (
          <>
            <Saddle z0={-front} z1={zc} mat={m.hotIn} />
            <Saddle z0={zc} z1={front} mat={m.cutIn} />
            <group position={[0, h - 0.01, 0]}>
              {j.top > 0 ? (
                <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} material={m.cut} receiveShadow>
                  <planeGeometry args={[w - 1.7, d - 0.4]} />
                </mesh>
              ) : null}
              <Strips w={w - 1.7} h={0.03} bands={[[-d / 2 + 0.2, -1.05], [-1.05, 1.05], [1.05, d / 2 - 0.2]]} progress={j.top * 3} reach={1.45} mat={m.hot} />
            </group>
          </>
        ) : null}
        {frame > JOB.bore.from - 24 && borerOut < 1 ? (
          <group position={[0, 0.02, zc + 0.6 + 16 * (1 - borerIn) + 30 * borerOut]} rotation={[0, 0, frame * 0.32]}>
            <mesh geometry={g.borer} material={mats.steelDark} castShadow />
            <mesh geometry={g.teeth} material={m.gold} castShadow />
          </group>
        ) : null}
      </group>
      {frame > JOB.eyeA.from - 35 && frame < JOB.top.to + 36 ? (
        <group position={tip} scale={2}>
          <Tool angle={-frame * 0.6} spin={0.6} mats={mats} />
        </group>
      ) : null}
      <Chips frame={frame} id="r" source={source} aim={[0, 15, 4]} spread={13} size={1.2} perFrame={4} />
    </group>
  );
};
