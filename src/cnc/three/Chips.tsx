/** Metal chips thrown from the cutter. Ballistic and fully frame-driven. */
import React, { useMemo } from "react";
import { random } from "remotion";
import * as THREE from "three";
import { STOCK_TOP } from "../camera";
import { rigAt } from "../rig";

const LIFE = 22;
const PER_FRAME = 5;
const COUNT = LIFE * PER_FRAME;

const curl = () => {
  // A short open spiral ribbon.
  const n = 14;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 1.25;
    const r = 0.13 + i * 0.004;
    const w = 0.09 * Math.sin((0.12 + 0.8 * (i / n)) * Math.PI);
    for (const y of [-w, w]) {
      pos.push(r * Math.cos(a), y + i * 0.012, r * Math.sin(a));
    }
    if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

export const Chips: React.FC<{ frame: number; since: number }> = ({ frame, since }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(
      curl(),
      new THREE.MeshStandardMaterial({
        color: "#eef2f4", metalness: 1, roughness: 0.22, side: THREE.DoubleSide,
      }),
      COUNT,
    );
    m.frustumCulled = false;
    m.castShadow = true;
    return m;
  }, []);
  const mat = new THREE.Matrix4();
  const e = new THREE.Euler();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const sc = new THREE.Vector3();
  let n = 0;
  for (let age = 0; age < LIFE; age++) {
    const born = frame - age;
    const src = born >= since ? rigAt(born) : null;
    for (let i = 0; i < PER_FRAME; i++) {
      const k = `${born}-${i}`;
      let s = 0;
      if (src && src.cutting && src.z < 0) {
        const t = (age + random(`${k}t`)) / 30;
        const a = random(`${k}a`) * Math.PI * 2;
        const v = 9 + random(`${k}v`) * 17;
        const up = 10 + random(`${k}u`) * 20;
        p.set(
          Math.cos(a) * (0.5 + v * t),
          STOCK_TOP + src.z / 10 + 0.3 + up * t - 62 * t * t,
          Math.sin(a) * (0.5 + v * t),
        );
        s = (0.4 + random(`${k}s`) * 0.75) * Math.min(1, (LIFE - age) / 5);
        if (p.y < 12.2 && Math.abs(p.x) < 13) s = 0;
      }
      if (s === 0) p.set(0, -50, 0);
      e.set(random(`${k}x`) * 6 + age * 0.5, random(`${k}y`) * 6 + age * 0.4, random(`${k}z`) * 6);
      q.setFromEuler(e);
      sc.setScalar(Math.max(1e-4, s));
      mat.compose(p, q, sc);
      mesh.setMatrixAt(n++, mat);
    }
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};
