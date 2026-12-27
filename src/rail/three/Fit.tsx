/** One hole, three pins. The eye is cut in half so the gap can be seen. */
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Mats } from "../../cnc/three/kit";
import { EYE, PIN_LEN, pinAt, STATIONS } from "../story";
import { R } from "../theme";
import { box, merge, noiseTexture, turned } from "./geo";
import { pinGeo } from "./parts";

const hatchTexture = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#7d8c95";
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = "#4c5a62";
  g.lineWidth = 12;
  for (const o of [-128, 0, 128]) {
    g.beginPath();
    g.moveTo(o - 10, 138);
    g.lineTo(o + 138, -10);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.repeat.set(1.6, 1.6);
  return t;
};

const Station: React.FC<{ frame: number; i: number; mats: Mats; m: Record<"skin" | "bore" | "saw" | "pin", THREE.Material> }> = ({ frame, i, mats, m }) => {
  const s = pinAt(frame, i);
  const { r, h, y } = EYE;
  const bore = s.bore;
  const g = useMemo(() => {
    // Back half only: from the +x side round behind to the -x side.
    const shell = turned([[bore, 0], [r - 0.15, 0], [r, 0.15], [r, h - 0.15], [r - 0.15, h], [bore, h]], "y", 48, Math.PI / 2, Math.PI);
    const inner = turned([[bore, h], [bore, 0]], "y", 48, Math.PI / 2, Math.PI);
    const cut = (a: number, b: number) => new THREE.PlaneGeometry(b - a, h).translate((a + b) / 2, h / 2, 0);
    const uv = (q: THREE.BufferGeometry) => {
      const p = q.getAttribute("position");
      const t = q.getAttribute("uv");
      for (let k = 0; k < p.count; k++) t.setXY(k, p.getX(k) * 0.55, p.getY(k) * 0.55);
      return q;
    };
    return { shell, inner, cuts: merge([uv(cut(-r, -bore)), uv(cut(bore, r))]) };
  }, [bore, r, h]);
  const stand = useMemo(() => merge([box(2, y, 3.2, -r + 0.6, y / 2, -1.7), box(2, y, 3.2, r - 0.6, y / 2, -1.7), box(r * 2 + 1.6, 0.5, 5, 0, 0.25, -1.2)]), [r, y]);
  const pin = useMemo(() => pinGeo(s.r, PIN_LEN), [s.r]);
  return (
    <group position={[STATIONS[i], 0, 0]}>
      <mesh geometry={stand} material={mats.dark} castShadow receiveShadow />
      <group position={[0, y, 0]}>
        <mesh geometry={g.shell} material={m.skin} castShadow receiveShadow />
        <mesh geometry={g.inner} material={m.bore} receiveShadow />
        <mesh geometry={g.cuts} material={m.saw} receiveShadow />
      </group>
      <group position={[s.dx, s.y, 0]} rotation={[0, 0, s.tilt]}>
        <mesh geometry={pin} material={m.pin} castShadow receiveShadow />
      </group>
    </group>
  );
};

export const Fit: React.FC<{ frame: number; mats: Mats }> = ({ frame, mats }) => {
  const m = useMemo(() => {
    const cast = noiseTexture(23, 5, "cast");
    return {
      skin: new THREE.MeshStandardMaterial({ color: "#4b525a", metalness: 0.4, roughness: 0.62, bumpMap: cast, bumpScale: 1.6, side: THREE.DoubleSide }),
      bore: new THREE.MeshStandardMaterial({ color: R.cut, metalness: 0.45, roughness: 0.4, side: THREE.DoubleSide }),
      saw: new THREE.MeshStandardMaterial({ map: hatchTexture(), roughness: 0.7, metalness: 0.1, side: THREE.DoubleSide }),
      pin: new THREE.MeshStandardMaterial({ color: "#d5dbde", metalness: 0.95, roughness: 0.3 }),
    };
  }, []);
  return (
    <group>
      {STATIONS.map((_, i) => <Station key={i} frame={frame} i={i} mats={mats} m={m} />)}
    </group>
  );
};
