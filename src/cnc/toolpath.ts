/**
 * The part, the tool path that makes it, and the G-code that describes the
 * path. Millimetres. The path uses part-centred coordinates; G-code is printed
 * from the stock's lower-left corner, as a machinist would set it.
 */
export const STOCK = { w: 120, d: 80, h: 30 };
export const TOOL_R = 5;

export const PART = {
  halfW: 54,
  halfD: 34,
  corner: 12,
  bossR: 29,
  pocketR: 21,
  holeR: TOOL_R,
  holes: [
    [-43, -23],
    [43, -23],
    [43, 23],
    [-43, 23],
  ] as [number, number][],
  /** Heights, 0 is the raw stock top. */
  top: -1,
  flange: -9,
  pocket: -13,
  bottom: -20,
};

export type Op = "face" | "rough" | "pocket" | "contour" | "drill";

export type Seg = {
  x0: number; y0: number; z0: number;
  x1: number; y1: number; z1: number;
  /** Path distance at the start and end of the segment. */
  s0: number; s1: number;
  rapid: boolean;
  op: Op;
  line: number;
};

export type Token = { t: string; axis?: "x" | "y" | "z"; dim?: boolean };
export type CodeLine = { tokens: Token[]; s0: number; s1: number; op: Op };

const SAFE = 6;
const segs: Seg[] = [];
const code: CodeLine[] = [];
let cx = -70;
let cy = -44;
let cz = SAFE;
let s = 0;
let op: Op = "face";

const fmt = (v: number) => {
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? `${r}.` : `${r}`;
};
const gx = (v: number) => fmt(v + STOCK.w / 2);
const gy = (v: number) => fmt(v + STOCK.d / 2);

const push = (x: number, y: number, z: number, rapid: boolean, line: number) => {
  const len = Math.hypot(x - cx, y - cy, z - cz);
  if (len < 1e-6) return;
  segs.push({
    x0: cx, y0: cy, z0: cz, x1: x, y1: y, z1: z,
    s0: s, s1: s + len, rapid, op, line,
  });
  s += len;
  cx = x;
  cy = y;
  cz = z;
};

const emit = (tokens: Token[], run: (line: number) => void) => {
  const s0 = s;
  run(code.length);
  code.push({ tokens, s0, s1: s, op });
};

const line = (x: number, y: number, rapid = false, feed?: number) => {
  if (Math.hypot(x - cx, y - cy) < 0.05) return;
  const tokens: Token[] = [{ t: rapid ? "G0" : "G1" }];
  if (Math.abs(x - cx) > 0.05) tokens.push({ t: `X${gx(x)}`, axis: "x" });
  if (Math.abs(y - cy) > 0.05) tokens.push({ t: `Y${gy(y)}`, axis: "y" });
  if (feed) tokens.push({ t: `F${feed}`, dim: true });
  emit(tokens, (n) => push(x, y, cz, rapid, n));
};

const depth = (z: number, rapid = false) =>
  emit(
    [{ t: rapid ? "G0" : "G1" }, { t: `Z${fmt(z)}`, axis: "z" }],
    (n) => push(cx, cy, z, rapid, n),
  );

/** Full circle, anticlockwise, from the current angle. */
const circle = (r: number) => {
  const a0 = Math.atan2(cy, cx);
  emit(
    [
      { t: "G3" },
      { t: `X${gx(cx)}`, axis: "x" },
      { t: `Y${gy(cy)}`, axis: "y" },
      { t: `I${fmt(-cx)}`, dim: true },
    ],
    (n) => {
      const steps = Math.max(24, Math.ceil((2 * Math.PI * r) / 1.5));
      for (let i = 1; i <= steps; i++) {
        const a = a0 + (i / steps) * Math.PI * 2;
        push(r * Math.cos(a), r * Math.sin(a), cz, false, n);
      }
    },
  );
};

const closed = (pts: [number, number][]) => [...pts, pts[0]];

/** Rounded rectangle point by angle-like parameter u in 0..1, anticlockwise. */
export const roundedRect = (hw: number, hd: number, r: number, n = 10) => {
  const pts: [number, number][] = [];
  const corners: [number, number, number][] = [
    [hw - r, -hd + r, -Math.PI / 2],
    [hw - r, hd - r, 0],
    [-hw + r, hd - r, Math.PI / 2],
    [-hw + r, -hd + r, Math.PI],
  ];
  for (const [x, y, a0] of corners) {
    for (let i = 0; i <= n; i++) {
      const a = a0 + (i / n) * (Math.PI / 2);
      pts.push([x + r * Math.cos(a), y + r * Math.sin(a)]);
    }
  }
  return pts;
};

// 1. Face the top.
op = "face";
{
  let dir = 1;
  line(-68, -38, true);
  depth(PART.top);
  for (let y = -38; y <= 38.01; y += 7.6) {
    line(cx, y);
    line(68 * dir, y, false, y === -38 ? 1200 : undefined);
    dir = -dir;
  }
  depth(SAFE, true);
}

// 2. Lower the flange around the round boss, in loops from outside to inside.
op = "rough";
const roughLoop = (k: number) => {
  if (k === 1) return closed(roundedRect(64, 44, 3));
  const pts: [number, number][] = [];
  const n = 160;
  const hw = 63;
  const hd = 43;
  for (let i = 0; i <= n; i++) {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    const c = Math.cos(a);
    const q = Math.sin(a);
    const rRect = Math.min(hw / Math.max(1e-6, Math.abs(c)), hd / Math.max(1e-6, Math.abs(q)));
    const r = (PART.bossR + TOOL_R) * (1 - k) + rRect * k;
    pts.push([r * c, r * q]);
  }
  return pts;
};
for (const z of [-5, PART.flange]) {
  for (const k of [1, 0.8, 0.6, 0.4, 0.2, 0]) {
    const pts = roughLoop(k);
    line(pts[0][0], pts[0][1], k === 1);
    if (k === 1) depth(z);
    if (k === 0) {
      circle(PART.bossR + TOOL_R);
    } else {
      for (const [x, y] of pts.slice(1)) line(x, y);
    }
  }
  depth(SAFE, true);
}

// 3. Pocket inside the boss, three layers.
op = "pocket";
line(0, 0, true);
for (const z of [-5, -9, PART.pocket]) {
  depth(z);
  for (const r of [5.4, 10.8, PART.pocketR - TOOL_R]) {
    line(r, 0);
    circle(r);
  }
  line(0, 0);
}
depth(SAFE, true);

// 4. Outer contour, three layers.
op = "contour";
{
  const r = PART.corner + TOOL_R;
  const pts = roundedRect(PART.halfW + TOOL_R, PART.halfD + TOOL_R, r);
  line(pts[0][0] - 30, pts[0][1], true);
  for (const z of [-12, -16, PART.bottom]) {
    depth(z);
    // Clear the corners first, then the finishing pass along the part.
    for (const [x, y] of closed(roundedRect(61, 41, 6))) line(x, y);
    for (const [x, y] of closed(pts)) line(x, y);
    line(pts[0][0] - 30, pts[0][1]);
  }
  depth(SAFE, true);
}

// 5. Four holes.
op = "drill";
for (const [x, y] of PART.holes) {
  line(x, y, true);
  depth(-19);
  depth(SAFE, true);
}
line(0, 0, true);
depth(60, true);

export const SEGS = segs;
export const CODE = code;
export const PATH_LENGTH = s;

export const opRange = (o: Op): [number, number] => {
  const list = segs.filter((g) => g.op === o);
  return [list[0].s0, list[list.length - 1].s1];
};

/** Tool position at path distance s. */
export const pathAt = (dist: number) => {
  const d = Math.max(0, Math.min(PATH_LENGTH - 1e-6, dist));
  let lo = 0;
  let hi = segs.length - 1;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (segs[m].s1 <= d) lo = m + 1;
    else hi = m;
  }
  const g = segs[lo];
  const k = (d - g.s0) / (g.s1 - g.s0);
  return {
    x: g.x0 + (g.x1 - g.x0) * k,
    y: g.y0 + (g.y1 - g.y0) * k,
    z: g.z0 + (g.z1 - g.z0) * k,
    dx: (g.x1 - g.x0) / (g.s1 - g.s0),
    dy: (g.y1 - g.y0) / (g.s1 - g.s0),
    seg: g,
  };
};
