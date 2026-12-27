/** Metal chips thrown from a cutter. Ballistic and fully frame-driven. */
import React, { useMemo } from "react";
import { random } from "remotion";
import * as THREE from "three";
import type { V3 } from "../../lib/shots";

const LIFE = 24;

const curl = () => {
  // A short open spiral ribbon.
  const n = 16;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 1.5;
    const r = 0.16 + i * 0.005;
    const w = 0.1 * Math.sin((0.12 + 0.8 * (i / n)) * Math.PI);
    for (const y of [-w, w]) pos.push(r * Math.cos(a), y + i * 0.014, r * Math.sin(a));
    if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

/** `source` gives the cutting point at a frame, or null while nothing is cut. */
export const Chips: React.FC<{
  frame: number;
  id: string;
  source: (f: number) => V3 | null;
  /** Mean launch direction, units per second. */
  aim?: V3;
  spread?: number;
  size?: number;
  perFrame?: number;
  floor?: number;
}> = ({ frame, id, source, aim = [0, 18, 0], spread = 14, size = 1, perFrame = 4, floor = 0 }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(
      curl(),
      new THREE.MeshStandardMaterial({ color: "#eef2f4", metalness: 1, roughness: 0.22, side: THREE.DoubleSide }),
      LIFE * perFrame,
    );
    m.frustumCulled = false;
    m.castShadow = true;
    return m;
  }, [perFrame]);
  const mat = new THREE.Matrix4();
  const e = new THREE.Euler();
  const q = new THREE.Quaternion();
  const p = new THREE.Vector3();
  const sc = new THREE.Vector3();
  let n = 0;
  for (let age = 0; age < LIFE; age++) {
    const born = frame - age;
    const src = source(born);
    for (let i = 0; i < perFrame; i++) {
      const k = `${id}${born}-${i}`;
      let s = 0;
      if (src) {
        const t = (age + random(`${k}t`)) / 30;
        const j = (c: string) => (random(k + c) - 0.5) * 2 * spread;
        p.set(
          src[0] + (aim[0] + j("a")) * t,
          src[1] + (aim[1] + j("b") * 0.5) * t - 58 * t * t,
          src[2] + (aim[2] + j("c")) * t,
        );
        s = size * (0.45 + random(`${k}s`) * 0.8) * Math.min(1, (LIFE - age) / 5);
        if (p.y < floor) s = 0;
      }
      if (s === 0) p.set(0, -50, 0);
      e.set(random(`${k}x`) * 6 + age * 0.5, random(`${k}y`) * 6 + age * 0.4, random(`${k}z`) * 6);
      q.setFromEuler(e);
      sc.setScalar(Math.max(1e-4, s));
      mesh.setMatrixAt(n++, mat.compose(p, q, sc));
    }
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};
