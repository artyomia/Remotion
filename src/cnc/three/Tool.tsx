/** Spindle nose, holder and a three-flute end mill. Origin at the tool tip. */
import React, { useMemo } from "react";
import * as THREE from "three";
import { Cyl, type Mats } from "./kit";

const R = 0.5;
const FLUTE = 2.4;
const SHANK = 4.2;

const makeMill = () => {
  const around = 72;
  const up = 48;
  const pos: number[] = [];
  const idx: number[] = [];
  const radius = (a: number, y: number) => {
    const u = (((3 * (a + y * 1.35)) / (Math.PI * 2)) % 1 + 1) % 1;
    // Sharp edge, deep gullet, long relief.
    const p = u < 0.34 ? 0.5 + 0.12 * Math.cos((u / 0.34) * Math.PI) : 0.38 + 0.62 * Math.pow((u - 0.34) / 0.66, 0.62);
    const runout = y > FLUTE - 0.5 ? (y - (FLUTE - 0.5)) / 0.5 : 0;
    return R * (p + (1 - p) * runout);
  };
  for (let i = 0; i <= up; i++) {
    const y = (i / up) * FLUTE;
    for (let j = 0; j <= around; j++) {
      const a = (j / around) * Math.PI * 2;
      const r = radius(a, y);
      pos.push(r * Math.cos(a), y, r * Math.sin(a));
    }
  }
  const row = around + 1;
  for (let i = 0; i < up; i++) {
    for (let j = 0; j < around; j++) {
      const a = i * row + j;
      idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
    }
  }
  const centre = pos.length / 3;
  pos.push(0, 0.05, 0);
  for (let j = 0; j < around; j++) idx.push(centre, j, j + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

export const Tool: React.FC<{ angle: number; spin: number; mats: Mats }> = ({ angle, spin, mats }) => {
  const mill = useMemo(makeMill, []);
  const gold = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#f2c14e", roughness: 0.26, metalness: 1, side: THREE.DoubleSide }),
    [],
  );
  const blur = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#f2c14e", roughness: 0.3, metalness: 0.8, transparent: true, depthWrite: false,
      }),
    [],
  );
  blur.opacity = 0.26 * spin;
  return (
    <group>
      <group rotation={[0, angle, 0]}>
        <mesh geometry={mill} material={gold} castShadow />
        <Cyl r={R} h={SHANK - FLUTE} at={[0, FLUTE + (SHANK - FLUTE) / 2, 0]} mat={gold} />
      </group>
      {spin > 0.01 ? (
        <mesh position={[0, FLUTE / 2, 0]} material={blur}>
          <cylinderGeometry args={[R * 1.005, R * 1.005, FLUTE, 40, 1, true]} />
        </mesh>
      ) : null}
      {/* Collet nut and holder */}
      <Cyl r={1.05} r2={1.35} h={0.7} at={[0, SHANK + 0.35, 0]} mat={mats.steelDark} />
      <Cyl r={1.35} h={1.3} at={[0, SHANK + 1.35, 0]} mat={mats.steel} />
      <group rotation={[0, angle, 0]}>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(a) * 1.32, SHANK + 1.35, Math.sin(a) * 1.32]}
              rotation={[0, -a, 0]}
              material={mats.dark}
            >
              <boxGeometry args={[0.16, 0.8, 0.5]} />
            </mesh>
          );
        })}
      </group>
      <Cyl r={1.75} r2={2.1} h={1.2} at={[0, SHANK + 2.6, 0]} mat={mats.steelDark} />
      <Cyl r={2.5} r2={2.8} h={1.4} at={[0, SHANK + 3.9, 0]} mat={mats.iron} />
    </group>
  );
};
export const HEAD_OFFSET = SHANK + 4.6;
