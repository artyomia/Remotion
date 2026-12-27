/**
 * Material removal. For every cell of the stock and every depth level we store
 * the path distance at which the tool first swept over that cell. The surface
 * at any moment is then a lookup, so frames can render in any order.
 *
 * Cells next to a wall are snapped onto the exact edge of the cut, which keeps
 * walls smooth without a very fine grid.
 */
import * as THREE from "three";
import { SEGS, STOCK, TOOL_R } from "./toolpath";

const CELL = 0.32;
export const NX = Math.round(STOCK.w / CELL) + 1;
export const NY = Math.round(STOCK.d / CELL) + 1;
const DX = STOCK.w / (NX - 1);
const DY = STOCK.d / (NY - 1);
const N = NX * NY;

type Level = {
  z: number;
  /** Path distance of first contact, Infinity when never cut. */
  time: Float32Array;
  /** Segments near each coarse tile, for exact wall positions. */
  tiles: number[][];
};

const TILE = 4;
const TX = Math.ceil(STOCK.w / TILE) + 1;
const TY = Math.ceil(STOCK.d / TILE) + 1;

let cache: Level[] | null = null;

const levels = (): Level[] => {
  if (!cache) cache = compute();
  return cache;
};

const compute = (): Level[] => {
  const zs = [...new Set(SEGS.filter((g) => !g.rapid).map((g) => g.z1))]
    .filter((z) => z < 0)
    .sort((a, b) => b - a);
  const out: Level[] = zs.map((z) => ({
    z,
    time: new Float32Array(N).fill(Infinity),
    tiles: Array.from({ length: TX * TY }, () => []),
  }));
  const reach = TOOL_R + CELL * 2;
  const r2 = TOOL_R * TOOL_R;
  SEGS.forEach((g, gi) => {
    if (g.rapid || g.z1 >= 0) return;
    const plunge = Math.abs(g.z1 - g.z0) > 1e-6;
    const lvl = out[zs.indexOf(g.z1)];
    const ax = g.x0;
    const ay = g.y0;
    const vx = g.x1 - g.x0;
    const vy = g.y1 - g.y0;
    const vv = vx * vx + vy * vy;
    const len = g.s1 - g.s0;
    const i0 = Math.max(0, Math.floor((Math.min(g.x0, g.x1) - reach + STOCK.w / 2) / DX));
    const i1 = Math.min(NX - 1, Math.ceil((Math.max(g.x0, g.x1) + reach + STOCK.w / 2) / DX));
    const j0 = Math.max(0, Math.floor((Math.min(g.y0, g.y1) - reach + STOCK.d / 2) / DY));
    const j1 = Math.min(NY - 1, Math.ceil((Math.max(g.y0, g.y1) + reach + STOCK.d / 2) / DY));
    for (let v = Math.floor((j0 * DY) / TILE); v <= Math.floor((j1 * DY) / TILE); v++) {
      for (let u = Math.floor((i0 * DX) / TILE); u <= Math.floor((i1 * DX) / TILE); u++) {
        lvl.tiles[v * TX + u].push(gi);
      }
    }
    for (let j = j0; j <= j1; j++) {
      const py = j * DY - STOCK.d / 2;
      for (let i = i0; i <= i1; i++) {
        const px = i * DX - STOCK.w / 2;
        const wx = px - ax;
        const wy = py - ay;
        const k = vv > 1e-9 ? Math.max(0, Math.min(1, (wx * vx + wy * vy) / vv)) : 0;
        const ex = wx - k * vx;
        const ey = wy - k * vy;
        const d2 = ex * ex + ey * ey;
        const c = j * NX + i;
        if (d2 > r2) continue;
        // First instant the leading edge of the tool reaches this cell.
        let when = g.s0;
        if (plunge) {
          when = g.s0 + len * 0.98;
        } else if (vv > 1e-9) {
          const b = wx * vx + wy * vy;
          const disc = b * b - vv * (wx * wx + wy * wy - r2);
          const q = disc > 0 ? (b - Math.sqrt(disc)) / vv : k;
          when = g.s0 + Math.max(0, Math.min(1, q)) * len;
        }
        if (when < lvl.time[c]) lvl.time[c] = when;
      }
    }
  });
  return out;
};

const near = { d: 0, x: 0, y: 0 };
/** Nearest point of the path already travelled at this level. */
const nearest = (l: Level, x: number, y: number, s: number) => {
  const u = Math.floor((x + STOCK.w / 2) / TILE);
  const v = Math.floor((y + STOCK.d / 2) / TILE);
  let best = 1e9;
  for (const gi of l.tiles[v * TX + u]) {
    const g = SEGS[gi];
    if (g.s0 > s) continue;
    const vx = g.x1 - g.x0;
    const vy = g.y1 - g.y0;
    const vv = vx * vx + vy * vy;
    const done = Math.min(1, (s - g.s0) / (g.s1 - g.s0));
    const wx = x - g.x0;
    const wy = y - g.y0;
    const k = vv > 1e-9 ? Math.max(0, Math.min(done, (wx * vx + wy * vy) / vv)) : 0;
    const ex = wx - k * vx;
    const ey = wy - k * vy;
    const d2 = ex * ex + ey * ey;
    if (d2 < best) {
      best = d2;
      near.x = ex;
      near.y = ey;
    }
  }
  near.d = Math.sqrt(best);
  near.x /= near.d || 1;
  near.y /= near.d || 1;
  return near;
};

export const buildIndex = () => {
  const index = new Uint32Array((NX - 1) * (NY - 1) * 6);
  let o = 0;
  for (let j = 0; j < NY - 1; j++) {
    for (let i = 0; i < NX - 1; i++) {
      const a = j * NX + i;
      const b = a + 1;
      const c = a + NX;
      const d = c + 1;
      index[o++] = a;
      index[o++] = b;
      index[o++] = d;
      index[o++] = a;
      index[o++] = d;
      index[o++] = c;
    }
  }
  return index;
};

const heights = new Float32Array(N);
const own = new Int8Array(N);

/** Fill position and normal arrays (centimetres, y up, part-centred). */
export const writeSurface = (
  s: number,
  pos: Float32Array,
  nor: Float32Array,
  col: Float32Array,
) => {
  const L = levels();
  for (let c = 0; c < N; c++) {
    let h = 0;
    let who = -1;
    for (let l = L.length - 1; l >= 0; l--) {
      if (L[l].time[c] <= s) {
        h = L[l].z;
        who = l;
        break;
      }
    }
    heights[c] = h;
    own[c] = who;
  }
  const maxSnap = CELL * 1.45;
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const c = j * NX + i;
      let x = i * DX - STOCK.w / 2;
      let y = j * DY - STOCK.d / 2;
      const h = heights[c];
      let lower = 0;
      let lowerBy = -1;
      let higher = 0;
      for (let q = 0; q < 8; q++) {
        const ii = i + (q === 0 || q === 4 || q === 5 ? 1 : q === 1 || q === 6 || q === 7 ? -1 : 0);
        const jj = j + (q === 2 || q === 4 || q === 6 ? 1 : q === 3 || q === 5 || q === 7 ? -1 : 0);
        if (ii < 0 || jj < 0 || ii >= NX || jj >= NY) continue;
        const nh = heights[jj * NX + ii];
        if (nh < h - 0.5 && nh < lower) {
          lower = nh;
          lowerBy = own[jj * NX + ii];
        }
        if (nh > h + 0.5) higher = Math.max(higher, nh - h);
      }
      let nX = 0;
      let nY = 1;
      let nZ = 0;
      const wall = lowerBy >= 0 ? lowerBy : higher > 0 ? own[c] : -1;
      if (wall >= 0) {
        const f = nearest(L[wall], x, y, s);
        const off = f.d - TOOL_R;
        const ux = f.x;
        const uy = f.y;
        if (Math.abs(off) < maxSnap) {
          x -= ux * off;
          y -= uy * off;
        }
        // Rim and foot of the wall face away from the material.
        const up = lowerBy >= 0 ? 0.75 : 0.45;
        nX = -ux;
        nZ = uy;
        nY = up;
      } else if (own[c] >= 0) {
        // Feed marks: faint ridges that follow the cutter's trailing edge.
        const f = L[own[c]];
        const w = Math.sin((f.time[c] * Math.PI * 2) / 1.9);
        const gxT = i + 1 < NX && own[c + 1] === own[c] ? f.time[c + 1] - f.time[c] : 0;
        const gyT = j + 1 < NY && own[c + NX] === own[c] ? f.time[c + NX] - f.time[c] : 0;
        const m = Math.hypot(gxT, gyT);
        if (m > 1e-5 && m < 3) {
          nX = (gxT / m) * w * 0.045;
          nZ = -(gyT / m) * w * 0.045;
        }
      }
      const inv = 1 / Math.hypot(nX, nY, nZ);
      pos[c * 3] = x / 10;
      pos[c * 3 + 1] = h / 10;
      pos[c * 3 + 2] = -y / 10;
      nor[c * 3] = nX * inv;
      nor[c * 3 + 1] = nY * inv;
      nor[c * 3 + 2] = nZ * inv;
      // Raw saw-cut skin is duller than freshly cut metal; deep cells sit in
      // a little occlusion.
      const raw = own[c] < 0;
      const v = raw ? 0.56 : 1 - Math.min(0.3, Math.max(0, higher) * 0.02);
      col[c * 3] = v;
      col[c * 3 + 1] = raw ? v * 1.0 : v;
      col[c * 3 + 2] = raw ? v * 1.02 : v;
    }
  }
};

/** Vertical skirt around the stock, from the current rim down to the base. */
const RING: number[] = (() => {
  const r: number[] = [];
  for (let i = 0; i < NX; i++) r.push(i);
  for (let j = 1; j < NY; j++) r.push(j * NX + NX - 1);
  for (let i = NX - 2; i >= 0; i--) r.push((NY - 1) * NX + i);
  for (let j = NY - 2; j >= 0; j--) r.push(j * NX);
  return r;
})();
export const SKIRT_VERTS = RING.length * 2;

export const buildSkirtIndex = () => {
  const idx: number[] = [];
  for (let k = 0; k < RING.length - 1; k++) {
    const a = k * 2;
    idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
  }
  return new Uint32Array(idx);
};

export const writeSkirt = (top: Float32Array, pos: Float32Array, nor: Float32Array) => {
  RING.forEach((c, k) => {
    const x = top[c * 3];
    const y = top[c * 3 + 1];
    const z = top[c * 3 + 2];
    const i = c % NX;
    const j = (c - i) / NX;
    const nx = i === 0 ? -1 : i === NX - 1 ? 1 : 0;
    const nz = nx !== 0 ? 0 : j === 0 ? 1 : -1;
    for (let q = 0; q < 2; q++) {
      const o = (k * 2 + q) * 3;
      pos[o] = x;
      pos[o + 1] = q === 0 ? y : -STOCK.h / 10;
      pos[o + 2] = z;
      nor[o] = nx;
      nor[o + 1] = 0;
      nor[o + 2] = nz;
    }
  });
};

export const VERTS = N;

export const makeSurfaceGeometry = () => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  g.setIndex(new THREE.BufferAttribute(buildIndex(), 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9);
  return g;
};

export const makeSkirtGeometry = () => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(SKIRT_VERTS * 3), 3));
  g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(SKIRT_VERTS * 3), 3));
  g.setIndex(new THREE.BufferAttribute(buildSkirtIndex(), 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9);
  return g;
};
