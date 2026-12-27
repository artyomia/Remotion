/** Facing and drilling the valve block on the mill from the first film. */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Rig } from "../../cnc/rig";
import { STOCK_TOP } from "../../cnc/camera";
import { Machine } from "../../cnc/three/Machine";
import { Cyl, type Mats } from "../../cnc/three/kit";
import type { V3 } from "../../lib/shots";
import { BLOCK, FACE, millAt, PORT } from "../story";
import { R } from "../theme";
import { Chips } from "./Chips";
import { box, cyl, merge, noiseTexture, worldUv } from "./geo";

const gold = () => new THREE.MeshStandardMaterial({ color: "#f2c14e", roughness: 0.26, metalness: 1, side: THREE.DoubleSide });

/** Face mill: a disc with carbide teeth. Origin at the tip. */
export const FaceMill: React.FC<{ angle: number; mats: Mats }> = ({ angle, mats }) => {
  const g = useMemo(() => ({
    body: merge([
      cyl(FACE.r - 0.16, 1.1, "y", 0, 0.85, 0, 48, FACE.r - 0.5), cyl(1.35, 1.1, "y", 0, 1.9, 0, 36), cyl(1.05, 1.6, "y", 0, 3.1, 0, 36),
    ]),
    teeth: merge([0, 1, 2, 3, 4, 5].map((i) => box(0.5, 0.75, 0.28, FACE.r - 0.25, 0.375, 0).rotateY((i / 6) * Math.PI * 2))),
    slots: merge([0, 1, 2, 3, 4, 5].map((i) => box(0.75, 0.95, 0.5, FACE.r - 0.42, 0.75, 0.36).rotateY((i / 6) * Math.PI * 2))),
    m: gold(),
  }), []);
  return (
    <group>
      <group rotation={[0, angle, 0]}>
        <mesh geometry={g.body} material={mats.steel} castShadow />
        <mesh geometry={g.slots} material={mats.dark} />
        <mesh geometry={g.teeth} material={g.m} castShadow />
      </group>
      <Cyl r={1.75} r2={2.1} h={1.4} at={[0, 4.4, 0]} mat={mats.steelDark} />
      <Cyl r={2.5} r2={2.8} h={3} at={[0, 6.4, 0]} mat={mats.iron} />
    </group>
  );
};

/** Twist drill with two flutes and a pointed tip. Origin at the tip. */
const drillGeo = (R0: number, flute: number) => {
  const around = 56;
  const up = 90;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= up; i++) {
    const y = (i / up) * flute;
    const cone = Math.min(1, y / (R0 * 0.6));
    for (let j = 0; j <= around; j++) {
      const a = (j / around) * Math.PI * 2;
      const u = (((2 * (a + y * 1.05)) / (Math.PI * 2)) % 1 + 1) % 1;
      const r = R0 * cone * (u < 0.46 ? 0.52 + 0.48 * Math.abs(Math.cos((u / 0.46) * Math.PI)) : 1);
      pos.push(r * Math.cos(a), y, r * Math.sin(a));
    }
  }
  const row = around + 1;
  for (let i = 0; i < up; i++) for (let j = 0; j < around; j++) {
    const a = i * row + j;
    idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
export const Drill: React.FC<{ angle: number; mats: Mats; flute?: number; holder?: boolean }> = ({ angle, mats, flute = 5.6, holder = true }) => {
  const g = useMemo(() => ({ drill: drillGeo(PORT.r, flute), m: gold() }), [flute]);
  return (
    <group>
      <group rotation={[0, angle, 0]}>
        <mesh geometry={g.drill} material={g.m} castShadow />
        <Cyl r={PORT.r} h={1.2} at={[0, flute + 0.6, 0]} mat={g.m} />
      </group>
      {holder ? (
        <>
          <Cyl r={1.25} r2={1.6} h={1.3} at={[0, flute + 1.6, 0]} mat={mats.steelDark} />
          <Cyl r={1.9} r2={2.3} h={1.3} at={[0, flute + 2.9, 0]} mat={mats.steel} />
        </>
      ) : null}
    </group>
  );
};

/** What is left of a skin removed in strips. Passes alternate direction along x. */
export const Strips: React.FC<{
  w: number; h: number; bands: [number, number][]; progress: number; reach: number; mat: THREE.Material;
}> = ({ w, h, bands, progress, reach, mat }) => (
  <>
    {bands.map(([z0, z1], i) => {
      const u = Math.max(0, Math.min(1, progress - i));
      const edge = w / 2 + reach - u * (w + 2 * reach);
      const left = Math.max(0, Math.min(w, edge + w / 2));
      if (left <= 0.001) return null;
      const x = (-w / 2 + left / 2) * (i % 2 ? -1 : 1);
      return (
        <mesh key={i} position={[x, h / 2, (z0 + z1) / 2]} material={mat} castShadow receiveShadow>
          <boxGeometry args={[left, h, z1 - z0]} />
        </mesh>
      );
    })}
  </>
);

const Block: React.FC<{ frame: number }> = ({ frame }) => {
  const s = millAt(frame);
  const { x, y, z, skin } = BLOCK;
  const mats = useMemo(() => {
    const cast = noiseTexture(11, 4, "cast");
    const swirl = noiseTexture(3, 1, "lines");
    swirl.repeat.set(0.1, 0.16);
    return {
      raw: new THREE.MeshStandardMaterial({ color: "#6d787e", metalness: 0.4, roughness: 0.66, bumpMap: cast, bumpScale: 1.4 }),
      cut: new THREE.MeshStandardMaterial({ color: R.steel, metalness: 1, roughness: 0.27, bumpMap: swirl, bumpScale: 0.14 }),
      bore: new THREE.MeshStandardMaterial({ color: "#8b959a", metalness: 0.9, roughness: 0.4, side: THREE.BackSide }),
      end: new THREE.MeshStandardMaterial({ color: "#59646a", metalness: 0.8, roughness: 0.5 }),
    };
  }, []);
  const open = s.holes.filter((h) => h.depth > 0.02).length;
  const top = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-x / 2, -z / 2); shape.lineTo(x / 2, -z / 2); shape.lineTo(x / 2, z / 2); shape.lineTo(-x / 2, z / 2); shape.closePath();
    for (const p of [-PORT.x, PORT.x].slice(0, open)) {
      const h = new THREE.Path();
      h.absarc(p, 0, PORT.r, 0, Math.PI * 2, true);
      shape.holes.push(h);
    }
    return new THREE.ShapeGeometry(shape, 40).rotateX(-Math.PI / 2);
  }, [open, x, z]);
  const sides = useMemo(() => worldUv(merge([
    box(x, y, 0.02, 0, 0, z / 2 - 0.01), box(x, y, 0.02, 0, 0, -z / 2 + 0.01),
    box(0.02, y, z, x / 2 - 0.01, 0, 0), box(0.02, y, z, -x / 2 + 0.01, 0, 0), box(x, 0.02, z, 0, -y / 2 + 0.01, 0),
  ])), [x, y, z]);
  return (
    <group>
      <mesh geometry={sides} material={mats.raw} castShadow receiveShadow />
      <mesh geometry={top} position={[0, y / 2, 0]} material={mats.cut} castShadow receiveShadow />
      <group position={[0, y / 2, 0]}>
        <Strips w={x} h={skin} bands={[[-z / 2, 0.25], [0.25, z / 2]]} progress={s.faced} reach={FACE.r + 0.6} mat={mats.raw} />
      </group>
      {s.holes.map((h) => h.depth > 0.02 ? (
        <group key={h.x} position={[h.x, y / 2 - h.depth / 2, 0]}>
          <mesh material={mats.bore}><cylinderGeometry args={[PORT.r, PORT.r, h.depth, 40, 1, true]} /></mesh>
          <mesh material={mats.end} position={[0, -h.depth / 2, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[PORT.r, 40]} /></mesh>
        </group>
      ) : null)}
    </group>
  );
};

const BASE = STOCK_TOP;

const source = (f: number): V3 | null => {
  const s = millAt(f);
  return s.cutting ? [0, BASE + BLOCK.y / 2 + 0.2, 0] : null;
};

export const Mill: React.FC<{ frame: number; mats: Mats }> = ({ frame, mats }) => {
  const s = millAt(frame);
  const own = useMemo(() => {
    const blue = new THREE.MeshStandardMaterial({ color: R.paint, roughness: 0.42 });
    return { ...mats, x: blue, y: blue, z: blue };
  }, [mats]);
  const rig: Rig = {
    x: s.p[0] * 10, y: -s.p[2] * 10, z: s.p[1] * 10,
    cut: 0, cutting: false, spin: s.spin, wheels: 0, motors: 1, xray: 0, stock: 1,
  };
  const angle = -frame * 0.5 * s.spin;
  return (
    <group>
      <Machine
        rig={rig} mats={own} frame={frame}
        tool={s.tool === "face" ? <FaceMill angle={angle} mats={own} /> : <Drill angle={angle} mats={own} />}
      >
        <Block frame={frame} />
      </Machine>
      <Chips frame={frame} id="m" source={source} aim={[0, 14, 6]} spread={s.tool === "face" ? 20 : 9} perFrame={s.tool === "face" ? 6 : 3} floor={13.5} />
    </group>
  );
};
