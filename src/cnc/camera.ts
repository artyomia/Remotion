/**
 * One camera, one world. Keyframes ease from hold to hold; `cut` jumps.
 * `project` maps a world point to screen pixels so overlay labels and drawings
 * stay locked to the 3D scene.
 */
import { Easing, interpolate } from "remotion";
import * as THREE from "three";
import { CUT_SHOTS, SWAP } from "./rig";
import { at, CNC_DURATION, end, S } from "./timeline";

type V3 = [number, number, number];
type Shot = { f: number; p: V3; t: V3; fov: number; cut?: boolean };

export const W = 1920;
export const H = 1080;

/** World height of the raw stock top, centimetres. */
export const STOCK_TOP = 16.2;

const WIDE: Pick<Shot, "p" | "t" | "fov"> = { p: [58, 40, 90], t: [-5, 18.9, 0], fov: 34.5 };

export const SHOTS: Shot[] = [
  { f: 0, p: [15, 25, 25], t: [-2.6, 15.6, 0], fov: 24, cut: true },
  { f: S.what, p: [11, 23.5, 27], t: [-3.4, 15.8, 0], fov: 24 },

  { f: S.what, p: [66, 46, 94], t: [-10, 18.8, 0], fov: 34.5, cut: true },
  { f: at("w2", -4), ...WIDE },
  { f: SWAP - 10, p: [52, 38, 94], t: [-6, 18.9, 0], fov: 34.5 },
  { f: S.axes - 14, p: [44, 35, 97], t: [-6, 18.9, 0], fov: 34.5 },
  { f: at("a1", 18), p: [38, 33, 92], t: [3, 21, 0], fov: 34 },
  { f: end("a1", 6), p: [37, 33, 91], t: [3, 21, 0], fov: 34 },

  { f: at("a2", 16), p: [22, 38, 74], t: [9, 17, 0], fov: 27 },
  { f: end("a2", 8), p: [20, 38, 74], t: [9, 17, 0], fov: 27 },
  { f: at("a3", 4), p: [58, 42, 62], t: [15.5, 17, -4], fov: 24 },
  { f: end("a3", 8), p: [60, 42, 60], t: [15.5, 17, -4], fov: 24 },
  { f: at("a4", 4), p: [44, 32, 92], t: [9, 25, 0], fov: 31 },
  { f: end("a4", 8), p: [42, 32, 93], t: [9, 25, 0], fov: 31 },
  { f: at("a5", 20), p: [14, 34, 31], t: [3.2, 16.4, 0], fov: 29 },
  { f: at("c1", -26), p: [12, 35, 31], t: [3.2, 16.4, 0], fov: 29 },

  { f: at("c1", 14), p: [17, 36, 30], t: [0.4, 14.8, 0], fov: 27 },
  { f: at("c2", -6), p: [20, 37, 27], t: [0.4, 14.8, 0], fov: 27 },
  { f: at("c3", 10), p: [16, 39, 30], t: [5.4, 16.4, 0], fov: 30 },
  { f: at("c4", -10), p: [14, 40, 30], t: [5.4, 16.4, 0], fov: 30 },
  { f: at("c4", 14), p: [3, 38, 24], t: [7, 15.6, 0.4], fov: 27 },
  { f: at("d1", -20), p: [2, 37.4, 25], t: [7, 15.6, 0.4], fov: 27 },

  { f: at("d1", 14), p: [0, 28, 102], t: [-6, 18.5, 0], fov: 31 },
  { f: at("d2", 34), p: [2, 26, 98], t: [-6, 18, 0], fov: 31 },
  { f: at("d3", 14), p: [11, 17.5, 55], t: [8.6, 12, 0], fov: 30 },
  { f: at("d4", -14), p: [10, 17, 53], t: [8.6, 12, 0], fov: 30 },
  { f: at("d4", 16), p: [2, 13.6, 24], t: [-1.2, 10.5, 0], fov: 26 },
  { f: end("d4", 8), p: [1.4, 13.4, 23.6], t: [-1.2, 10.5, 0], fov: 26 },
  { f: at("d5", 18), p: [2, 24, 100], t: [-5, 18, 0], fov: 31 },
  { f: S.cut, p: [-1, 24, 98], t: [-5, 18, 0], fov: 31 },

  { f: CUT_SHOTS[0].from, p: [30, 34, 42], t: [5, 17, 0], fov: 28, cut: true },
  { f: CUT_SHOTS[0].to, p: [25, 31, 38], t: [5, 16.6, 0], fov: 28 },
  { f: CUT_SHOTS[1].from, p: [-6, 27, 30], t: [6.6, 15.6, 0], fov: 32, cut: true },
  { f: CUT_SHOTS[1].to, p: [-3, 28, 29], t: [6.6, 15.6, 0], fov: 32 },
  { f: CUT_SHOTS[2].from, p: [9, 31, 16], t: [4.4, 15.4, 0], fov: 32, cut: true },
  { f: CUT_SHOTS[2].to, p: [11, 29.5, 17], t: [4.4, 15.4, 0], fov: 32 },
  { f: CUT_SHOTS[3].from, p: [18, 22, 24], t: [6.6, 15.4, 0], fov: 31, cut: true },
  { f: CUT_SHOTS[3].to, p: [17, 23, 24], t: [6.6, 15.4, 0], fov: 31 },
  { f: CUT_SHOTS[4].from, p: [13, 31, 27], t: [4.4, 16, 0], fov: 29, cut: true },
  { f: S.result, p: [14, 33, 27], t: [4.4, 16, 0], fov: 29 },

  // Finished parts, on their own ground.
  { f: S.result, p: [15, 13, 22], t: [3.6, 0.4, 0], fov: 26, cut: true },
  { f: at("r2", -10), p: [9, 14, 24], t: [3.6, 0.4, 0], fov: 26 },
  { f: at("r2", 34), p: [30, 62, 118], t: [0, 0, -34], fov: 32 },
  { f: S.end, p: [22, 66, 122], t: [0, 0, -36], fov: 32 },

  { f: S.end, p: [50, 40, 104], t: [0, 24, 0], fov: 31, cut: true },
  { f: at("e2", -14), p: [46, 38, 102], t: [0, 24, 0], fov: 31 },
  { f: at("e2", 18), p: [44, 34, 82], t: [-13, 21, 0], fov: 31 },
  { f: CNC_DURATION, p: [38, 32, 80], t: [-13, 21, 0], fov: 31 },
];

const ease = Easing.bezier(0.5, 0, 0.2, 1);
const linear = Easing.linear;

export const cameraAt = (f: number) => {
  let i = 0;
  while (i < SHOTS.length - 1 && SHOTS[i + 1].f <= f) i++;
  const a = SHOTS[i];
  const b = SHOTS[Math.min(i + 1, SHOTS.length - 1)];
  if (b.cut || b === a || b.f === a.f) return { p: a.p, t: a.t, fov: a.fov };
  // Slow drifts run at constant speed; big moves accelerate and settle.
  const far = Math.hypot(...a.p.map((v, q) => v - b.p[q])) + Math.hypot(...a.t.map((v, q) => v - b.t[q]));
  const k = interpolate(f, [a.f, b.f], [0, 1], {
    easing: far / (b.f - a.f) < 0.09 ? linear : ease,
  });
  const mix = (u: V3, v: V3) => u.map((q, n) => q + (v[n] - q) * k) as V3;
  return { p: mix(a.p, b.p), t: mix(a.t, b.t), fov: a.fov + (b.fov - a.fov) * k };
};

const cam = new THREE.PerspectiveCamera();
const tmp = new THREE.Vector3();

export const aim = (camera: THREE.PerspectiveCamera, f: number) => {
  const c = cameraAt(f);
  camera.position.set(...c.p);
  camera.up.set(0, 1, 0);
  camera.fov = c.fov;
  camera.aspect = W / H;
  camera.near = 1;
  camera.far = 600;
  camera.lookAt(...c.t);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
};

/** Returns a projector for one frame: world centimetres to pixels. */
export const projector = (f: number) => {
  aim(cam, f);
  const m = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  return (x: number, y: number, z: number): [number, number] => {
    tmp.set(x, y, z).applyMatrix4(m);
    return [((tmp.x + 1) / 2) * W, ((1 - tmp.y) / 2) * H];
  };
};
