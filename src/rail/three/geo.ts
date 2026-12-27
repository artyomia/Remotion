/** Geometry helpers: every static object is merged down to one mesh per material. */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type Geo = THREE.BufferGeometry;
type Axis = "x" | "y" | "z";

const flat = (g: Geo) => {
  const q = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(q.attributes)) if (!["position", "normal", "uv"].includes(k)) q.deleteAttribute(k);
  return q;
};
export const merge = (list: Geo[]) => mergeGeometries(list.map(flat))!;

export const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0, rot: [number, number, number] = [0, 0, 0]) => {
  const g = new THREE.BoxGeometry(w, h, d);
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)));
  return g.translate(x, y, z);
};

export const along = <T extends Geo>(g: T, axis: Axis) => {
  if (axis === "x") g.rotateZ(-Math.PI / 2);
  if (axis === "z") g.rotateX(Math.PI / 2);
  return g;
};

export const cyl = (r: number, h: number, axis: Axis, x = 0, y = 0, z = 0, seg = 28, r2 = r) =>
  along(new THREE.CylinderGeometry(r2, r, h, seg), axis).translate(x, y, z);

/** Solid of revolution from (radius, height) pairs, turned onto an axis. */
export const turned = (pts: [number, number][], axis: Axis, seg = 48, from = 0, sweep = Math.PI * 2) =>
  along(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg, from, sweep), axis);

export const polygon = (pts: [number, number][], holes: [number, number][][] = []) => {
  const s = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
  s.holes = holes.map((h) => new THREE.Path(h.map(([a, b]) => new THREE.Vector2(a, b))));
  return s;
};

/** Extrudes an x/y outline along z, centred on z = 0. */
export const slab = (s: THREE.Shape, depth: number, bevel = 0, curveSegments = 24) => {
  const g = new THREE.ExtrudeGeometry(s, {
    depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel,
    bevelOffset: -bevel, bevelSegments: 3, curveSegments,
  });
  return g.translate(0, 0, -(depth - bevel * 2) / 2);
};

/** Outline around two circles on the x axis: the body of a link. */
export const linkOutline = (a: number, ra: number, b: number, rb: number, inset = 0) => {
  const d = b - a;
  const k = Math.acos((ra - rb) / d);
  const s = new THREE.Shape();
  s.absarc(a, 0, ra - inset, k, Math.PI * 2 - k, false);
  s.absarc(b, 0, rb - inset, -k, k, false);
  s.closePath();
  return s;
};

/** Texture coordinates in world units, taken from the side each face looks at. */
export const worldUv = <T extends Geo>(g: T): T => {
  const p = g.getAttribute("position");
  const n = g.getAttribute("normal");
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const [a, b, c] = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))];
    uv[i * 2] = a > b && a > c ? p.getZ(i) : p.getX(i);
    uv[i * 2 + 1] = b >= a && b > c ? p.getZ(i) : p.getY(i);
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
};

/** Grey noise for bump maps. `scale` is the size of one tile in world units. */
export const noiseTexture = (seed: number, scale: number, kind: "cast" | "lines") => {
  const n = 512;
  const c = document.createElement("canvas");
  c.width = n;
  c.height = n;
  const g = c.getContext("2d")!;
  g.fillStyle = "#808080";
  g.fillRect(0, 0, n, n);
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  if (kind === "cast") {
    for (let i = 0; i < 5200; i++) {
      const v = Math.round(60 + rnd() * 140);
      const r = 2 + rnd() * 9;
      const x = rnd() * n;
      const y = rnd() * n;
      g.fillStyle = `rgba(${v},${v},${v},0.28)`;
      // Wrap around the edges so the tile repeats without a seam.
      for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) {
        if (x + ox < -12 || x + ox > n + 12 || y + oy < -12 || y + oy > n + 12) continue;
        g.beginPath();
        g.arc(x + ox, y + oy, r, 0, 7);
        g.fill();
      }
    }
  } else {
    for (let y = 0; y < n; y += 4) {
      const v = Math.round(128 + (rnd() - 0.5) * 120);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(0, y, n, 3);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / scale, 1 / scale);
  return t;
};
