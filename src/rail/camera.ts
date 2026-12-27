/** Every shot of the railway film. How shots move is in lib/shots.ts. */
import { makeCamera, type Shot } from "../lib/shots";
import { CROSS, DRILL_CUT, GO, JOB, LIFT, SCAN, T_DONE } from "./story";
import { at, BRAND, end, H, part, RAIL_DURATION, S, W, within } from "./timeline";

export const SHOTS: Shot[] = [
  // Trackside, then up to a three-quarter view for the scan.
  { f: 0, p: [18, 9, 118], t: [1.5, 12.2, 0], fov: 29, cut: true },
  { f: end("h1", -4), p: [22, 10, 116], t: [1.5, 12.2, 0], fov: 29 },
  { f: SCAN.from + 8, p: [66, 34, 98], t: [1, 11, 0], fov: 29 },
  { f: at("x2", -8), p: [72, 31, 92], t: [3, 9.4, 0], fov: 28 },
  // Down to one truck: bearings, adapters, axles.
  { f: at("x2", 40), p: [58, 13, 46], t: [25, 5.2, 0], fov: 30 },
  { f: LIFT.from - 4, p: [54, 12, 47], t: [25, 5.2, 0], fov: 30 },
  { f: LIFT.to, p: [26, 19, 62], t: [26, 15, 34], fov: 27 },
  { f: S.lathe, p: [26, 18.4, 60.5], t: [26, 15, 34], fov: 27 },

  { f: S.lathe, p: [22, 26, 74], t: [1, 11.4, 0], fov: 36, cut: true },
  { f: at("t2", -4), p: [16, 25, 71], t: [1, 11.4, 0], fov: 36 },
  { f: within("t2", 0.5), p: [27, 21, 45], t: [6, 12, -1], fov: 34 },
  { f: at("t3", -8), p: [22, 20.5, 45], t: [3, 12, -1], fov: 34 },
  { f: at("t3", -8), p: [23, 17.6, 21], t: [16.2, 12.4, -0.4], fov: 33, cut: true },
  { f: T_DONE, p: [22, 17.2, 21.5], t: [15.8, 12.4, -0.4], fov: 33 },
  { f: T_DONE + 40, p: [12, 19, 55], t: [3, 12, 0], fov: 35 },
  { f: part("t4", 1) - 20, p: [13, 18.6, 54], t: [3.4, 12, 0], fov: 35 },
  { f: part("t4", 1) + 14, p: [24.5, 15.4, 19], t: [16.4, 12.6, 0], fov: 33 },
  { f: S.mill, p: [24, 15, 18.6], t: [16.4, 12.6, 0], fov: 33 },

  { f: S.mill, p: [56, 40, 92], t: [-6, 23, 0], fov: 32, cut: true },
  { f: end("m1", -10), p: [48, 38, 88], t: [-6, 23, 0], fov: 32 },
  { f: at("m2", 26), p: [19, 28.5, 32], t: [0, 19.2, 0], fov: 33 },
  { f: DRILL_CUT, p: [14, 29, 33], t: [0, 18.8, 0], fov: 33 },
  { f: DRILL_CUT, p: [9, 26.5, 20], t: [0, 18.6, 0], fov: 38, cut: true },
  { f: S.section, p: [6, 27, 20], t: [0, 18.6, 0], fov: 38 },

  { f: S.section, p: [10, 11.5, 24], t: [0.4, 3.9, 0], fov: 32, cut: true },
  { f: CROSS.from - 4, p: [3, 6.6, 24], t: [0.4, 4.4, 0], fov: 33 },
  { f: S.rough, p: [1.4, 6.2, 23.4], t: [0.3, 4.4, 0], fov: 33 },

  { f: S.rough, p: [12, 17, 42], t: [0, 2.6, 0], fov: 29, cut: true },
  { f: at("c3", -10), p: [-3, 16, 42], t: [0, 2.6, 0], fov: 29 },
  { f: at("c3", 14), p: [-1, 19, 40], t: [0.4, 3.4, 0], fov: 29 },
  { f: JOB.top.to, p: [3, 19, 39], t: [0.2, 3.2, 0], fov: 29 },
  { f: S.fit, p: [8, 15.6, 38], t: [0, 2.6, 0], fov: 29 },

  { f: S.fit, p: [6, 14, 52], t: [0, 8.8, 0], fov: 28, cut: true },
  { f: end("p1", 2), p: [2, 13, 50], t: [0, 8.8, 0], fov: 28 },
  { f: part("p2", 0) + 20, p: [-9, 10.4, 29], t: [-10, 7.3, 0], fov: 36 },
  { f: part("p2", 1) - 14, p: [-9.4, 10.4, 28.4], t: [-10, 7.3, 0], fov: 36 },
  { f: part("p2", 1) + 8, p: [1.4, 10.4, 28], t: [1, 6.4, 0], fov: 35 },
  { f: end("p2", 4), p: [1, 10, 27], t: [1, 6.4, 0], fov: 35 },
  { f: at("p3", 16), p: [12.6, 10.4, 28], t: [12, 6.8, 0], fov: 35 },
  { f: S.back, p: [12, 10, 26.6], t: [12, 6.2, 0], fov: 35 },

  { f: S.back, p: [62, 36, 106], t: [2, 13, 0], fov: 31, cut: true },
  { f: at("f2", -20), p: [70, 31, 94], t: [-6, 15.6, 0], fov: 31 },
  { f: end("f2", 10), p: [74, 29, 90], t: [-6, 15.6, 0], fov: 31 },
  { f: GO - 4, p: [40, 12, 112], t: [2, 16, 0], fov: 33 },
  { f: RAIL_DURATION, p: [34, 9, 114], t: [4, 17.5, 0], fov: 33 },
];

const LENS = { width: W, height: H, near: 1, far: 900, drift: 0.12 };
export const { aim, projector } = makeCamera(SHOTS, LENS);

/** Trans Machine version: the last shot pulls up, leaving sky for the logo above the train. */
export const brandAim = makeCamera([
  ...SHOTS.slice(0, -1),
  { f: end("f3", -14), p: [38, 11.6, 113], t: [3, 16.6, 0], fov: 33 },
  { f: BRAND.at("b1", -4), p: [26, 15, 152], t: [4, 37.5, 0], fov: 36 },
  { f: BRAND.duration, p: [14, 14, 154], t: [4, 37.5, 0], fov: 36 },
], LENS).aim;
