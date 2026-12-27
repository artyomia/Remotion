/** The stock being cut, the CAD model, and the finished parts. */
import React, { useMemo } from "react";
import { random } from "remotion";
import * as THREE from "three";
import { makeSkirtGeometry, makeSurfaceGeometry, writeSkirt, writeSurface } from "../heightfield";
import { PART, roundedRect } from "../toolpath";

const alu = (p: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color: "#dfe4e7", metalness: 1, roughness: 0.27, ...p });

/** Raw or partly cut stock. Origin at the centre of the raw top face. */
export const Stock: React.FC<{ cut: number; opacity?: number }> = ({ cut, opacity = 1 }) => {
  const surface = useMemo(makeSurfaceGeometry, []);
  const skirt = useMemo(makeSkirtGeometry, []);
  const top = useMemo(() => alu({ vertexColors: true }), []);
  const side = useMemo(() => alu({ color: "#b4bcc0", roughness: 0.46 }), []);

  useMemo(() => {
    const p = surface.getAttribute("position") as THREE.BufferAttribute;
    const n = surface.getAttribute("normal") as THREE.BufferAttribute;
    const c = surface.getAttribute("color") as THREE.BufferAttribute;
    writeSurface(cut, p.array as Float32Array, n.array as Float32Array, c.array as Float32Array);
    p.needsUpdate = true;
    n.needsUpdate = true;
    c.needsUpdate = true;
    const sp = skirt.getAttribute("position") as THREE.BufferAttribute;
    const sn = skirt.getAttribute("normal") as THREE.BufferAttribute;
    writeSkirt(p.array as Float32Array, sp.array as Float32Array, sn.array as Float32Array);
    sp.needsUpdate = true;
    sn.needsUpdate = true;
  }, [cut, surface, skirt]);

  for (const m of [top, side]) {
    m.transparent = opacity < 0.999;
    m.opacity = opacity;
  }
  if (opacity < 0.01) return null;
  return (
    <group>
      <mesh geometry={surface} material={top} castShadow receiveShadow />
      <mesh geometry={skirt} material={side} castShadow receiveShadow />
    </group>
  );
};

/** The finished part as solid geometry, y up, top of the boss at y = 0. */
export const makePart = (detail: "high" | "low") => {
  const curve = detail === "high" ? 48 : 10;
  const bevel = detail === "high" ? 0.06 : 0;
  const mm = 0.1;
  const flange = new THREE.Shape(
    roundedRect(PART.halfW * mm, PART.halfD * mm, PART.corner * mm, detail === "high" ? 16 : 4).map(
      ([x, y]) => new THREE.Vector2(x, y),
    ),
  );
  for (const [x, y] of PART.holes) {
    const h = new THREE.Path();
    h.absarc(x * mm, y * mm, PART.holeR * mm, 0, Math.PI * 2, true);
    flange.holes.push(h);
  }
  const extrude = (shape: THREE.Shape, from: number, to: number) => {
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: (to - from) * mm - bevel * 2,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
      curveSegments: curve,
    });
    g.translate(0, 0, bevel);
    g.rotateX(-Math.PI / 2);
    g.translate(0, from * mm, 0);
    return g;
  };
  const ring = new THREE.Shape();
  ring.absarc(0, 0, PART.bossR * mm, 0, Math.PI * 2, false);
  const inner = new THREE.Path();
  inner.absarc(0, 0, PART.pocketR * mm, 0, Math.PI * 2, true);
  ring.holes.push(inner);
  // The pocket goes deeper than the flange top: open it all the way, then
  // close it again with a floor disc.
  const sink = new THREE.Path();
  sink.absarc(0, 0, PART.pocketR * mm, 0, Math.PI * 2, true);
  flange.holes.push(sink);
  const floor = new THREE.CylinderGeometry(
    PART.pocketR * mm + 0.02, PART.pocketR * mm + 0.02, (PART.pocket - PART.bottom) * mm, curve * 2,
  );
  floor.translate(0, ((PART.pocket + PART.bottom) / 2) * mm, 0);
  return {
    base: extrude(flange, PART.bottom, PART.flange),
    flange: floor,
    ring: extrude(ring, PART.flange, PART.top),
  };
};

/** Concentric tool marks for the hero part, drawn once into a bump map. */
const useMarks = () =>
  useMemo(() => {
    const n = 1024;
    const c = document.createElement("canvas");
    c.width = n;
    c.height = n;
    const g = c.getContext("2d")!;
    g.fillStyle = "#808080";
    g.fillRect(0, 0, n, n);
    for (let i = 0; i < 260; i++) {
      const v = 128 + (random(`m${i}`) - 0.5) * 70;
      g.strokeStyle = `rgba(${v},${v},${v},0.6)`;
      g.lineWidth = 1.6;
      g.beginPath();
      g.arc(n / 2, n / 2, 3 + i * 2.8, 0, Math.PI * 2);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    // Part coordinates are used directly as UVs: 12 cm across the image.
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / 12, 1 / 12);
    t.offset.set(0.5, 0.5);
    return t;
  }, []);

export const HeroPart: React.FC<{ angle: number }> = ({ angle }) => {
  const g = useMemo(() => makePart("high"), []);
  const marks = useMarks();
  const m = useMemo(() => alu({ bumpMap: marks, bumpScale: 0.6, roughness: 0.25 }), [marks]);
  return (
    <group rotation={[0, angle, 0]} position={[0, 2, 0]}>
      {[g.base, g.flange, g.ring].map((q, i) => (
        <mesh key={i} geometry={q} material={m} castShadow receiveShadow />
      ))}
    </group>
  );
};

/** CAD view of the same solid. */
export const CadPart: React.FC<{ opacity: number }> = ({ opacity }) => {
  const g = useMemo(() => makePart("high"), []);
  const m = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#9fb4c4", roughness: 0.6, metalness: 0, transparent: true }),
    [],
  );
  m.opacity = opacity;
  m.transparent = opacity < 0.999;
  if (opacity < 0.01) return null;
  return (
    <group>
      {[g.base, g.flange, g.ring].map((q, i) => (
        <mesh key={i} geometry={q} material={m} castShadow receiveShadow />
      ))}
    </group>
  );
};

const COLS = 25;
const ROWS = 40;
export const FIELD = COLS * ROWS;
const PITCH: [number, number] = [14, 10.4];

/** One thousand copies, revealed outwards from the first. */
export const PartField: React.FC<{ reveal: number; angle: number }> = ({ reveal, angle }) => {
  const g = useMemo(() => makePart("low"), []);
  const m = useMemo(() => alu({ roughness: 0.3 }), []);
  const meshes = useMemo(
    () => [g.base, g.flange, g.ring].map((q) => {
      const im = new THREE.InstancedMesh(q, m, FIELD);
      im.frustumCulled = false;
      im.castShadow = true;
      im.receiveShadow = true;
      return im;
    }),
    [g, m],
  );
  const mat = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, angle, 0));
  let n = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = (c - (COLS - 1) / 2) * PITCH[0];
      const z = -(r - 4) * PITCH[1];
      const first = x === 0 && z === 0;
      const d = Math.hypot(x, z) / 330;
      const k = first ? 0 : Math.max(0, Math.min(1, (reveal * 1.25 - d) / 0.12));
      const e = 1 - Math.pow(1 - k, 3);
      const sc = Math.max(1e-4, e);
      mat.compose(new THREE.Vector3(x, 2 * sc, z), q, new THREE.Vector3(sc, sc, sc));
      for (const im of meshes) im.setMatrixAt(n, mat);
      n++;
    }
  }
  for (const im of meshes) im.instanceMatrix.needsUpdate = true;
  return (
    <>
      {meshes.map((im, i) => (
        <primitive key={i} object={im} />
      ))}
    </>
  );
};
