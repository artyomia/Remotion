/**
 * What the machine is doing at every frame. Pure functions of the frame, so
 * the 3D scene, the overlays and the screen readouts always agree.
 *
 * x, y, z are the tool tip in part-centred millimetres (z 0 = raw stock top).
 */
import { Easing, interpolate } from "remotion";
import { at, CNC_DURATION, end, FPS, S, within } from "./timeline";
import { opRange, pathAt, PATH_LENGTH, STOCK } from "./toolpath";

const io = Easing.bezier(0.45, 0, 0.25, 1);

type Key = [frame: number, value: number];

/** Eased keyframes: every move starts and stops like a servo axis does. */
export const track = (f: number, keys: Key[], easing = io) => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [f1, v1] = keys[i];
    if (f <= f1) {
      const [f0, v0] = keys[i - 1];
      if (v0 === v1) return v1;
      return interpolate(f, [f0, f1], [v0, v1], { easing });
    }
  }
  return keys[keys.length - 1][1];
};

export const ramp = (f: number, a: number, b: number, easing = io) =>
  interpolate(f, [a, b], [0, 1], {
    easing,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

/** G-code coordinates to part-centred millimetres. */
const gx = (v: number) => v - STOCK.w / 2;
const gy = (v: number) => v - STOCK.d / 2;

export type CutShot = { from: number; to: number; s0: number; s1: number };

const rough = opRange("rough");
const face = opRange("face");
const pocket = opRange("pocket");
const contour = opRange("contour");
const drill = opRange("drill");

export const HOOK_SHOT: CutShot = {
  from: 0,
  to: S.what,
  s0: rough[1] - 700,
  s1: rough[1] - 130,
};

/** The cutting scene jumps ahead between shots, like a time-lapse edit. */
export const CUT_SHOTS: CutShot[] = [
  { from: S.cut, to: at("k2", -8), s0: face[0], s1: face[0] + 190 },
  { from: at("k2", -8), to: end("k2", 6), s0: rough[0] + 1330, s1: rough[0] + 1700 },
  { from: end("k2", 6), to: at("k4", -6), s0: pocket[0] + 60, s1: pocket[0] + 480 },
  { from: at("k4", -6), to: at("k4", 42), s0: contour[1] - 420, s1: contour[1] - 100 },
  { from: at("k4", 42), to: S.result, s0: drill[0] + 330, s1: PATH_LENGTH },
];

export const cutShotAt = (f: number): CutShot | null => {
  if (f < S.what) return HOOK_SHOT;
  if (f < S.cut || f >= S.result) return null;
  return CUT_SHOTS.find((c) => f >= c.from && f < c.to) ?? null;
};

/** One full screw turn = 10 mm. */
export const SCREW_LEAD = 10;
export const TURN = { from: within("d4", 0.3), to: within("d4", 0.97) };

/** Frame when handwheels give way to motors. */
export const SWAP = within("w3", 0.24);

/** Points visited while the narrator explains that three numbers are enough. */
export const POINTS = [
  { f: at("a5", 34), x: 40, y: 25, z: 5 },
  { f: within("a5", 0.74), x: 95, y: 60, z: 20 },
  { f: end("a5", 26), x: 70, y: 15, z: 0 },
];

/** The example move, in G-code coordinates. */
export const EX = { x0: 5, y0: 5, x1: 40, y1: 25, from: within("c4", 0.16), to: within("c4", 0.98) };

export type Rig = {
  x: number;
  y: number;
  z: number;
  /** Path distance for material removal, 0 = raw stock. */
  cut: number;
  cutting: boolean;
  spin: number;
  wheels: number;
  motors: number;
  /** 1 = table drawn as an x-ray so the screw shows. */
  xray: number;
  /** Raw stock visibility, 0..1. */
  stock: number;
};

const manual = (f: number) => {
  const a = at("w2", 2);
  const b = end("w2", 4);
  const d = (b - a) / 3;
  const s0 = SWAP + 16;
  const e = S.axes;
  const m = (e - s0) / 2;

  const p1 = POINTS[0].f;
  const p2 = POINTS[1].f;
  const p3 = POINTS[2].f;

  const l = (id: string, k: number) => within(id, k);
  const exHold = EX.from - 16;

  const x = track(f, [
    [a, -20], [a + d, 22], [s0, 22], [s0 + m, -30], [e - 4, 0],
    [l("a2", 0.42), 0], [l("a2", 0.72), 42], [end("a2", 12), -42], [end("a2", 30), 0],
    [p1 - 22, 0], [p1, gx(POINTS[0].x)], [p2 - 18, gx(POINTS[0].x)], [p2, gx(POINTS[1].x)],
    [p3 - 18, gx(POINTS[1].x)], [p3, gx(POINTS[2].x)],
    [at("c1", 30), gx(POINTS[2].x)], [at("c1", 60), 0],
    [exHold - 30, 0], [exHold, gx(EX.x0)], [EX.from, gx(EX.x0)], [EX.to, gx(EX.x1)],
    [at("d1", 4), gx(EX.x1)], [at("d2"), 0],
    [at("d3", 2), 0], [at("d4", -12), 35], [TURN.from, 35], [TURN.to, 35 + SCREW_LEAD],
    [at("d5", 4), 45], [within("d5", 0.45), 20], [end("d5", 8), 20],
    [S.end, 20], [S.end + 1, 0],
  ]);
  const y = track(f, [
    [a + d, 0], [a + 2 * d, 22], [s0, 22], [s0 + m, -18], [e - 4, 0],
    [l("a3", 0.42), 0], [l("a3", 0.7), 34], [end("a3", 12), -34], [end("a3", 30), 0],
    [p1 - 22, 0], [p1, gy(POINTS[0].y)], [p2 - 18, gy(POINTS[0].y)], [p2, gy(POINTS[1].y)],
    [p3 - 18, gy(POINTS[1].y)], [p3, gy(POINTS[2].y)],
    [at("c1", 30), gy(POINTS[2].y)], [at("c1", 60), 0],
    [exHold - 30, 0], [exHold, gy(EX.y0)], [EX.from, gy(EX.y0)], [EX.to, gy(EX.y1)],
    [at("d1", 4), gy(EX.y1)], [at("d2"), 0],
  ]);
  const z = track(f, [
    [a + 2 * d, 60], [b, 22], [s0, 22], [s0 + m, 60], [e - 4, 40],
    [l("a4", 0.38), 40], [l("a4", 0.68), 84], [end("a4", 14), 12], [end("a4", 26), 12],
    [p1 - 22, 12], [p1, POINTS[0].z], [p2 - 18, POINTS[0].z], [p2, POINTS[1].z],
    [p3 - 18, POINTS[1].z], [p3, POINTS[2].z],
    [at("c1", 4), POINTS[2].z], [at("c1", 34), 110],
    [exHold - 40, 110], [exHold, 0.6], [EX.to, 0.6], [EX.to + 8, 0.6], [at("d1", 4), 60],
    [S.end, 60], [S.end + 1, 26],
  ]);
  return { x, y, z };
};

/** Gentle coordinated motion behind the closing title. */
const closing = (f: number) => {
  const t = (f - S.end) / FPS;
  return {
    x: 40 * Math.sin(t * 0.95),
    y: 26 * Math.sin(t * 1.9 + 0.6),
    z: 24 + 10 * Math.sin(t * 1.4),
  };
};

export const rigAt = (f: number): Rig => {
  const shot = cutShotAt(f);
  if (shot) {
    const k = (f - shot.from) / (shot.to - shot.from);
    const s = shot.s0 + (shot.s1 - shot.s0) * k;
    const p = pathAt(s);
    return {
      x: p.x, y: p.y, z: p.z,
      cut: s, cutting: !p.seg.rapid,
      spin: 1, wheels: 0, motors: 1, xray: 0, stock: 1,
    };
  }
  const closingScene = f >= S.end;
  const pos = closingScene ? closing(f) : manual(f);
  return {
    ...pos,
    cut: closingScene ? PATH_LENGTH : 0,
    cutting: false,
    spin: f > EX.from - 30 && f < at("d1") ? 1 : 0,
    wheels: 1 - ramp(f, SWAP - 8, SWAP + 2),
    motors: ramp(f, SWAP, SWAP + 14, Easing.bezier(0.2, 1.5, 0.4, 1)),
    xray: ramp(f, at("d2", 20), at("d3", 8)) * (1 - ramp(f, S.cut - 2, S.cut)),
    stock: f < S.code ? 1 : ramp(f, at("c4", -26), at("c4", -10)) + (1 - ramp(f, at("c1", -4), at("c1", 14))),
  };
};

/** Coordinates as shown to the viewer. */
export const readout = (r: Rig) => ({
  x: r.x + STOCK.w / 2,
  y: r.y + STOCK.d / 2,
  z: r.z,
});

export const LAST = CNC_DURATION - 1;
