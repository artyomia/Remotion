/**
 * What everything is doing at every frame. Pure functions of the frame, so the
 * 3D scene, the overlays and the sound always agree.
 */
import { Easing, interpolate } from "remotion";
import type { V3 } from "../lib/shots";
import { at, end, part, RAIL_DURATION, S, within } from "./timeline";

const io = Easing.bezier(0.45, 0, 0.25, 1);
export const settle = Easing.bezier(0.16, 1, 0.3, 1);
export const linear = Easing.linear;

export const ramp = (f: number, a: number, b: number, easing: (t: number) => number = io) =>
  interpolate(f, [a, b], [0, 1], { easing, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/* ------------------------------------------------------------------ train */

/** The train rolls in and brakes to a stop, then leaves at the end. */
const STOP = end("h1", 6);
const BRAKE = 74;
const SPEED = 1.5;
export const GO = part("f3", 1) - 6;
export const trainX = (f: number) => {
  if (f < STOP) {
    const left = STOP - f;
    // Constant speed, then constant braking.
    return left > BRAKE
      ? -(SPEED * BRAKE) / 2 - SPEED * (left - BRAKE)
      : (-SPEED * left * left) / (2 * BRAKE);
  }
  if (f > GO) {
    const t = f - GO;
    return t < 120 ? (0.72 * t * t) / 240 : 0.36 * 120 + 0.72 * (t - 120);
  }
  return 0;
};

/** Scanner position along the car. Behind it (lower x) the paint is gone. */
export const SCAN = { from: within("h2", 0.62), to: at("x1", -10) };
export const UNSCAN = { from: at("f3", -6), to: part("f3", 1) - 12 };
const REACH = 47;
export const scanX = (f: number) =>
  f < S.back
    ? mix(-REACH, REACH, ramp(f, SCAN.from, SCAN.to, Easing.bezier(0.4, 0, 0.5, 1)))
    : mix(REACH, -REACH, ramp(f, UNSCAN.from, UNSCAN.to, Easing.bezier(0.4, 0, 0.5, 1)));
/** 0 = daylight studio, 1 = dark see-through view. */
export const night = (f: number) =>
  f < S.lathe
    ? ramp(f, SCAN.from + 4, SCAN.to - 8, linear)
    : f < S.back ? 0 : 1 - ramp(f, UNSCAN.from + 8, UNSCAN.to, linear);

export type Kind = "axle" | "valve" | "link" | "pin" | "adapter";

/** Glow of each kind of part in the see-through car, 0..1. */
export const glow = (f: number, kind: Kind) => {
  if (f < S.lathe) {
    const word = { axle: 0.17, valve: 0.4, link: 0.64, pin: 0.8, adapter: 0 }[kind];
    const base = kind === "adapter" ? ramp(f, at("x2", 10), at("x2", 34)) : ramp(f, within("x1", word) - 4, within("x1", word) + 10, settle);
    return base;
  }
  // The recap names them again, by how they were made: one group lit at a time.
  const turn = { axle: 0, pin: 0, valve: 1, link: 2, adapter: 2 }[kind];
  const lit = (i: number) => ramp(f, part("f2", i) - 6, part("f2", i) + 4, linear);
  const on = turn === 2 ? lit(2) : lit(turn) * (1 - lit(turn + 1));
  return Math.max(1 - lit(0), on, ramp(f, end("f2", 6), end("f2", 18), linear));
};

/** Parts returning to the car: 0 = far away, 1 = home. */
export const RETURN = { from: at("f1", 4), len: 40, step: 2.1 };
export const home = (f: number, i: number) =>
  f < S.back ? 1 : ramp(f, RETURN.from + i * RETURN.step, RETURN.from + i * RETURN.step + RETURN.len, Easing.bezier(0.3, 0, 0.15, 1));

/** One axle leaves the car while the narrator talks about the drawing. */
export const LIFT = { from: at("x3", -16), to: at("x3", 44) };
export const lift = (f: number) => (f < S.lathe ? ramp(f, LIFT.from, LIFT.to) : 0);

/* ------------------------------------------------------------------ lathe */

/** Axle profile: radius at x. Axis along x, 40 units long, centred. */
export const AXLE = { half: 20, journal: 1.5, guard: 1.78, seat: 2.25, body: 1.84, raw: 2.68, rough: 2.44 };
const step = (x: number, a: number, b: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const axleRadius = (x: number) => {
  const a = Math.abs(x);
  const waist = AXLE.body + 0.16 * Math.min(1, (a / 10.4) ** 2);
  let r = mix(waist, AXLE.seat, step(a, 10.3, 11));
  r = mix(r, AXLE.guard, step(a, 15.05, 15.3));
  r = mix(r, AXLE.journal, step(a, 15.9, 16.2));
  return a > 19.7 ? r - (a - 19.7) * 0.9 : r;
};

const T_CLOSE = at("t3", -8);
export const T_DONE = at("t4", -16);
const TIP_CLEAR = 1.6;

type Pass = { from: number; to: number; x0: number; x1: number; limit: number };
const roughing: Pass = { from: within("t2", 0.42), to: T_CLOSE + 120, x0: 21.4, x1: -21, limit: AXLE.rough };
const third = (T_DONE - T_CLOSE) / 3;
/** Jump cut: the close-up shows the last three passes on one end. */
const FINISH: Pass[] = [2.16, 1.84, 0].map((limit, i) => ({
  from: T_CLOSE + i * third, to: T_CLOSE + i * third + third * 0.84, x0: 21.2, x1: [11.2, 11.2, 11.2][i], limit,
}));

export type LatheState = {
  radius: (x: number) => number;
  /** 0 = raw skin, 1 = cut metal. */
  bare: (x: number) => number;
  tool: { x: number; r: number; cutting: boolean };
};
export const latheAt = (f: number): LatheState => {
  if (f >= T_DONE) {
    return {
      radius: axleRadius, bare: () => 1,
      tool: { x: 21.5, r: AXLE.journal + TIP_CLEAR + 7 * ramp(f, T_DONE, T_DONE + 24), cutting: false },
    };
  }
  if (f < T_CLOSE) {
    const p = roughing;
    const k = (f - p.from) / (p.to - p.from);
    const x = mix(p.x0, p.x1, Math.max(0, k));
    const approach = 1 - ramp(f, p.from - 26, p.from - 2);
    return {
      radius: (q) => (Math.abs(q) > 19.7 ? AXLE.raw - (Math.abs(q) - 19.7) : q > x ? p.limit : AXLE.raw),
      bare: (q) => (q > x ? 1 : 0),
      tool: { x, r: p.limit + approach * 6, cutting: k > 0.01 },
    };
  }
  let base: (x: number) => number = (q) => (Math.abs(q) > 19.7 ? AXLE.rough - (Math.abs(q) - 19.7) : AXLE.rough);
  let tool = { x: 21.2, r: AXLE.rough + TIP_CLEAR, cutting: false };
  FINISH.forEach((p, i) => {
    if (f < p.from) return;
    const k = Math.min(1, (f - p.from) / (p.to - p.from));
    const x = mix(p.x0, p.x1, k);
    const under = base;
    base = (q) => (q > x ? Math.min(under(q), Math.max(axleRadius(q), p.limit)) : under(q));
    const surface = Math.max(axleRadius(Math.min(20, x)), p.limit);
    if (k < 1) tool = { x, r: surface, cutting: x < 20 };
    else {
      const next = FINISH[i + 1]?.from ?? T_DONE;
      const b = ramp(f, p.to, next);
      tool = { x: mix(p.x1, p.x0, b), r: AXLE.rough + TIP_CLEAR * Math.sin(Math.min(1, b * 3) * (Math.PI / 2)), cutting: false };
    }
  });
  return { radius: base, bare: () => 1, tool };
};

/** Spindle angle, integrated once so spin-up and spin-down are continuous. */
const SPIN: number[] = [];
const spinRate = (f: number) =>
  0.36 * ramp(f, at("t2", 4), within("t2", 0.36)) * (1 - ramp(f, within("t4", 0.2), within("t4", 0.56)));
for (let f = S.lathe, a = 0; f <= S.mill; f++) SPIN.push((a += spinRate(f)));
export const spindleAngle = (f: number) => SPIN[Math.max(0, Math.min(SPIN.length - 1, f - S.lathe))];
export const spindleSpeed = (f: number) => spinRate(f) / 0.36;

/* ------------------------------------------------------------------- mill */

/** Valve block in centimetres, centred on x and z; y = 0 is mid height. */
export const BLOCK = { x: 12, y: 6, z: 7.9, skin: 0.34 };
export const PORT = { x: 3, r: 0.72, deep: 4 };
export const FACE = { from: within("m2", 0.94), to: within("m3", 0.4), r: 2.3, z: [-1.9, 1.9] };
export const DRILL_CUT = within("m3", 0.4);
const DRILL = { from: DRILL_CUT + 14, len: 36, hop: 20 };
export const DRILLS = [-PORT.x, PORT.x].map((x, i) => {
  const from = DRILL.from + i * (DRILL.len + DRILL.hop);
  return { x, from, to: from + DRILL.len };
});

/** Facing progress in passes: 0..2. */
export const facing = (f: number) => 2 * ramp(f, FACE.from, FACE.to, linear);

export type MillState = {
  tool: "face" | "drill";
  /** Tool tip in block coordinates, centimetres. */
  p: V3;
  spin: number;
  cutting: boolean;
  faced: number;
  holes: { x: number; depth: number }[];
};
export const millAt = (f: number): MillState => {
  const top = BLOCK.y / 2;
  if (f < DRILL_CUT) {
    const s = facing(f);
    const i = Math.min(1, Math.floor(s));
    const u = s - i;
    const across = BLOCK.x / 2 + FACE.r + 0.6;
    const x = i === 0 ? mix(across, -across, u) : mix(-across, across, u);
    const z = i === 0 ? FACE.z[0] : mix(FACE.z[0], FACE.z[1], Math.min(1, u / 0.12));
    const down = ramp(f, within("m2", 0.1), FACE.from - 2);
    return {
      tool: "face", p: [x, top + 9 * (1 - down), z],
      spin: ramp(f, within("m2", 0.3), within("m2", 0.62)), cutting: s > 0.08 && s < 1.95, faced: s, holes: [],
    };
  }
  const holes = DRILLS.map((d) => ({ x: d.x, depth: PORT.deep * ramp(f, d.from, d.to - 6, Easing.bezier(0.3, 0, 0.7, 1)) }));
  const [a, b] = DRILLS;
  const x = mix(a.x, b.x, ramp(f, a.to + 3, b.from - 4));
  const lifted = 1.1;
  const y = f < a.to
    ? top + lifted * (1 - ramp(f, a.from - 10, a.from)) - holes[0].depth * (1 - ramp(f, a.to - 5, a.to))
    : f < b.from
      ? top + lifted * ramp(f, a.to, a.to + 5) * (1 - ramp(f, b.from - 6, b.from))
      : top - holes[1].depth * (1 - ramp(f, b.to - 5, b.to)) + 3 * ramp(f, b.to, b.to + 14);
  const cutting = (f > a.from && f < a.to - 6) || (f > b.from && f < b.to - 6);
  return { tool: "drill", p: [x, y, 0], spin: 1, cutting, faced: 2, holes };
};

/* ---------------------------------------------------------------- section */

/** Section view: block stands on the floor, y runs 0..6. */
export const DUCT = { top: BLOCK.y, bottom: BLOCK.y - PORT.deep, r: PORT.r, miss: 0.98, hit: 2.25, left: -PORT.x - PORT.r };
export const OPEN = { from: S.section + 10, to: S.section + 40 };
export const CROSS = { from: S.section + 34, to: end("m4", 2) };
export const AIR = { from: at("m5", -4), hit: part("m5", 1) - 12 };
/** Height of the cross hole: first a near miss, then right. */
export const crossY = (f: number) => mix(DUCT.miss, DUCT.hit, ramp(f, AIR.hit, AIR.hit + 12));
/** Left end of the cross hole while it is drilled from the right side. */
export const crossX = (f: number) => mix(BLOCK.x / 2 + 0.01, DUCT.left + 0.2, ramp(f, CROSS.from, CROSS.to, Easing.bezier(0.3, 0, 0.6, 1)));

/* ------------------------------------------------------------------ rough */

export const LINK = { a: -6.2, b: 6.2, ra: 3.1, rb: 2.4, ia: 1.6, ib: 1.15, top: 1.75 };
export const ADAPTER = { w: 10, h: 6.4, d: 6.6, bore: 3.45 };
/** Where the two rough parts stand. */
export const LINK_AT: V3 = [7.3, 1.75, 0.6];
export const ADAPTER_AT: V3 = [-9.3, 0, -0.4];
const c3 = at("c3");
export const JOB = {
  mark: c3 - 4,
  eyeA: { from: c3 + 10, to: c3 + 38 },
  eyeB: { from: c3 + 50, to: c3 + 74 },
  top: { from: c3 + 88, to: at("c4", 12) },
  bore: { from: c3 + 22, to: c3 + 84 },
};
export const jobAt = (f: number) => {
  const turn = (j: { from: number; to: number }) => ramp(f, j.from, j.to, linear);
  return { mark: ramp(f, JOB.mark, JOB.mark + 16), eyeA: turn(JOB.eyeA), eyeB: turn(JOB.eyeB), top: turn(JOB.top), bore: turn(JOB.bore) };
};
/** Upright cutter tip, world units. It comes and goes from high up, so its
 * shadow is out of the picture too when it appears or leaves. It visits eye A, eye B, then the adapter top. */
export const cutterAt = (f: number): V3 => {
  const j = jobAt(f);
  const eye = (x: number, ri: number, ro: number, k: number): V3 => {
    const a = k * Math.PI * 2;
    const r = (ri + ro) / 2;
    return [LINK_AT[0] + x + Math.cos(a) * r, LINK_AT[1] + LINK.top, LINK_AT[2] - Math.sin(a) * r];
  };
  const pa = eye(LINK.a, LINK.ia, LINK.ra, j.eyeA);
  const pb = eye(LINK.b, LINK.ib, LINK.rb, j.eyeB);
  const s = j.top * 3;
  const i = Math.min(2, Math.floor(s));
  const u = s - i;
  const w = ADAPTER.w / 2 + 0.6;
  const pt: V3 = [
    ADAPTER_AT[0] + (i % 2 === 0 ? mix(w, -w, u) : mix(-w, w, u)),
    ADAPTER_AT[1] + ADAPTER.h,
    ADAPTER_AT[2] + [-2.1, 0, 2.1][i],
  ];
  const hop = (p: V3, q: V3, a: number, b: number): V3 => {
    const k = ramp(f, a, b);
    return [mix(p[0], q[0], k), mix(p[1], q[1], k) + Math.sin(k * Math.PI) * 3.2, mix(p[2], q[2], k)];
  };
  const up = (p: V3, h: number): V3 => [p[0], p[1] + h, p[2]];
  if (f < JOB.eyeA.from) return up(pa, 46 * (1 - ramp(f, JOB.eyeA.from - 34, JOB.eyeA.from)));
  if (f < JOB.eyeA.to) return pa;
  if (f < JOB.eyeB.from) return hop(pa, pb, JOB.eyeA.to, JOB.eyeB.from);
  if (f < JOB.eyeB.to) return pb;
  if (f < JOB.top.from) return hop(pb, pt, JOB.eyeB.to, JOB.top.from);
  if (f < JOB.top.to) return pt;
  return up(pt, 60 * ramp(f, JOB.top.to, JOB.top.to + 34));
};
export const cutterBusy = (f: number) =>
  [JOB.eyeA, JOB.eyeB, JOB.top].some((j) => f >= j.from && f < j.to);

/* -------------------------------------------------------------------- fit */

export const EYE = { r: 3.3, bore: 1.5, h: 4, y: 3.2 };
export const STATIONS = [-11, 0, 11] as const;
const tryBig = part("p2", 0) + 22;
const dropSmall = part("p2", 1) + 6;
const slide = within("p3", 0.42);
export const FIT = { tryBig, dropSmall, slide };
const HOVER = 12.4;
const TOP = EYE.y + EYE.h;
export const PIN_LEN = 6.4;
/** Pin state per station: height of the shank tip, sideways play and tilt. */
export const pinAt = (f: number, i: number): { r: number; y: number; dx: number; tilt: number; bore: number } => {
  const bob = Math.sin((f + i * 23) / 17) * 0.12;
  if (i === 0) {
    // Two tries, both stopped at the rim.
    const hit = (t0: number, from: number) => mix(from, TOP, ramp(f, t0, t0 + 11, Easing.in(Easing.quad)));
    let y = HOVER + bob;
    if (f >= tryBig) y = hit(tryBig, HOVER);
    if (f >= tryBig + 11) y = TOP + 1.5 * Math.sin(Math.PI * ramp(f, tryBig + 11, tryBig + 33, linear));
    if (f >= tryBig + 33) y = TOP + 0.35 * Math.sin(Math.PI * ramp(f, tryBig + 33, tryBig + 41, linear));
    return { r: EYE.bore + 0.42, y, dx: 0, tilt: 0, bore: EYE.bore };
  }
  if (i === 1) {
    const fall = ramp(f, dropSmall, dropSmall + 13, Easing.in(Easing.quad));
    const seat = TOP - PIN_LEN;
    const t = f - dropSmall - 14;
    const wear = 0.34 * ramp(f, dropSmall + 34, end("p2", 6), linear);
    const play = EYE.bore + wear - 0.98;
    // Knocks from side to side: quick crossing, short rest against the wall.
    const beat = t / 8.5;
    const side = t < 0 ? 0 : Math.sin(Math.PI * beat);
    const s = Math.sign(side) * Math.min(1, Math.abs(side) * 1.8) * (f < S.back ? 1 : 0) * (1 - ramp(f, at("p3", 6), at("p3", 24)));
    return { r: 0.98, y: f < dropSmall ? HOVER + bob : mix(HOVER, seat, fall), dx: s * play * 0.7, tilt: s * 0.07, bore: EYE.bore + wear };
  }
  const k = ramp(f, slide, slide + 34, Easing.bezier(0.5, 0, 0.2, 1));
  return { r: EYE.bore - 0.025, y: k > 0 ? mix(HOVER, TOP - PIN_LEN, k) : HOVER + bob, dx: 0, tilt: 0, bore: EYE.bore };
};

export const LAST = RAIL_DURATION - 1;
