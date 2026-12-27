/** Drawing, tool path, G-code, and one line of code read aloud. */
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { projector, STOCK_TOP } from "../camera";
import { EX, ramp, readout, rigAt } from "../rig";
import { AXIS, C, SANS } from "../theme";
import { at, S, within } from "../timeline";
import { CODE, PART, roundedRect, SEGS, STOCK, type CodeLine } from "../toolpath";
import { Cased, CodeText, Heading, type P2, Panel, presence, pts, rise, Svg } from "./kit";

type P3 = [number, number, number];

const ring = (r: number, z: number, cx = 0, cy = 0, n = 48): P3[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a), z];
  });
const outline = (z: number): P3[] => {
  const p = roundedRect(PART.halfW, PART.halfD, PART.corner);
  return [...p, p[0]].map(([x, y]) => [x, y, z]);
};

/** Edges of the CAD model in the order they are drawn. */
export const EDGES: P3[][] = [
  outline(PART.flange),
  outline(PART.bottom),
  ring(PART.bossR, PART.top),
  ring(PART.pocketR, PART.top),
  ring(PART.bossR, PART.flange),
  ...PART.holes.map(([x, y]) => ring(PART.holeR, PART.flange, x, y, 24)),
];

/** One finishing pass of each operation: enough to read, not a tangle. */
const PATHS: P3[][] = (() => {
  const pick = (op: string, z: number) => {
    const list = SEGS.filter((g) => g.op === op && !g.rapid && g.z1 === z && g.z0 === z);
    return list.length ? [[list[0].x0, list[0].y0, z] as P3, ...list.map((g) => [g.x1, g.y1, z] as P3)] : [];
  };
  return [
    pick("rough", PART.flange),
    pick("pocket", PART.pocket),
    pick("contour", PART.bottom),
    ...PART.holes.map(([x, y]) => [[x, y, 8], [x, y, -9]] as P3[]),
  ];
})();
const lengthOf = (p: P3[]) =>
  p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1], q[2] - p[i - 1][2]) : 0), 0);
const PATH_LEN = PATHS.map(lengthOf);
const TOTAL = PATH_LEN.reduce((a, b) => a + b, 0);

/** The first `len` millimetres of a polyline. */
const cutTo = (p: P3[], len: number): P3[] => {
  if (len <= 0) return [];
  const out: P3[] = [p[0]];
  let left = len;
  for (let i = 1; i < p.length; i++) {
    const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]);
    if (d >= left) {
      const k = d ? left / d : 0;
      out.push(p[i - 1].map((v, q) => v + (p[i][q] - v) * k) as P3);
      return out;
    }
    out.push(p[i]);
    left -= d;
  }
  return out;
};

const HEAD_CODE: Pick<CodeLine, "tokens">[] = [
  { tokens: [{ t: "G21" }, { t: "G90" }] },
  { tokens: [{ t: "S8000", dim: true }, { t: "M3" }] },
];
const roughStart = CODE.findIndex((c) => c.op === "rough");
const LIST = [...HEAD_CODE, ...CODE.slice(0, 4), ...CODE.slice(roughStart + 1, roughStart + 7)];

export const Code: React.FC = () => {
  const f = useCurrentFrame() + S.code;
  const project = projector(f);
  const rig = rigAt(f);
  const tx = -rig.x / 10;
  const sz = rig.y / 10;
  const P = (p: P3): P2 => project(tx + p[0] / 10, STOCK_TOP + p[2] / 10, sz - p[1] / 10);

  const wire = presence(f, at("c1", 4), at("c4", -10));
  const drawn = ramp(f, at("c1", 6), at("c1", 66), (t) => t) * EDGES.length;
  const path = ramp(f, at("c2", 2), at("c3", 6), (t) => t) * TOTAL;
  const segs = useMemo(() => PATHS, []);

  const lines = LIST.length;
  const typed = ramp(f, at("c3", 4), at("c4", -24), (t) => t) * lines * 14;
  const listIn = presence(f, at("c3", -4), at("c4", -2));

  // The example move: rulers on the stock, a line, a target.
  const ex = presence(f, at("c4", 8), S.drive + 4);
  const G = (x: number, y: number, z = 0.2): P2 => P([x - STOCK.w / 2, y - STOCK.d / 2, z]);
  const r = readout(rig);
  const cue = (k: number) => presence(f, within("c4", k), Infinity, 9);

  let used = 0;
  let tip: P3 | null = null;
  const pathLines = segs.map((p, i) => {
    const c = cutTo(p, path - used);
    used += PATH_LEN[i];
    if (c.length) tip = c[c.length - 1];
    return c;
  });
  const tipP = tip && path < TOTAL ? P(tip) : null;

  return (
    <AbsoluteFill>
      <Svg opacity={wire}>
        {EDGES.map((e, i) => {
          const k = Math.max(0, Math.min(1, drawn - i));
          if (k <= 0) return null;
          return (
            <polyline
              key={i}
              points={pts(cutTo(e, lengthOf(e) * k).map(P))}
              fill="none" stroke={C.ink} strokeWidth={4.5} strokeLinejoin="round" strokeLinecap="round"
            />
          );
        })}
        {pathLines.map((c, i) => (c.length > 1 ? <Cased key={i} points={c.map(P)} color="#e08600" w={5} casing={2.5} /> : null))}
        {tipP ? <circle cx={tipP[0]} cy={tipP[1]} r={15} fill="#e08600" stroke="#fff" strokeWidth={6} /> : null}
      </Svg>

      <div style={{ position: "absolute", left: 110, top: 96 }}>
        <div style={{ position: "absolute", whiteSpace: "nowrap", ...rise(f, at("c1", 12), at("c2", -4)) }}>
          <Heading size={104}>Vẽ chi tiết</Heading>
        </div>
        <div style={{ position: "absolute", whiteSpace: "nowrap", ...rise(f, at("c2", 0), at("c3", -4)) }}>
          <Heading size={104}>Tính<br />đường dao</Heading>
        </div>
        <div style={{ position: "absolute", whiteSpace: "nowrap", ...rise(f, at("c3", 0), at("c4", -4)) }}>
          <Heading size={104}>Viết<br />thành lệnh</Heading>
        </div>
      </div>

      {listIn > 0 ? (
        <Panel style={{ left: 1190, top: 96, width: 620, height: 800, opacity: listIn, padding: "34px 44px" }}>
          <div style={{ fontWeight: 600, fontSize: 42, color: C.panelDim, marginBottom: 26 }}>G-code</div>
          {LIST.map((l, i) => (
            <div key={i} style={{ height: 55 }}>
              <CodeText line={l} size={42} chars={typed - i * 14} />
            </div>
          ))}
        </Panel>
      ) : null}

      {ex > 0 ? (
        <>
          <Svg opacity={ex}>
            {Array.from({ length: 13 }, (_, i) => i * 10).map((v) => {
              const a = G(v, 0);
              const b = G(v, v % 20 ? 2.5 : 5);
              return <line key={`x${v}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={AXIS.x} strokeWidth={5} />;
            })}
            {Array.from({ length: 9 }, (_, i) => i * 10).map((v) => {
              const a = G(0, v);
              const b = G(v % 20 ? 2.5 : 5, v);
              return <line key={`y${v}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={AXIS.y} strokeWidth={5} />;
            })}
            <Cased points={[G(0, 0), G(120, 0)]} color={AXIS.x} w={7} casing={3} />
            <Cased points={[G(0, 0), G(0, 80)]} color={AXIS.y} w={7} casing={3} />
            <g opacity={cue(0.35)}>
              <polyline points={pts([G(EX.x1, 0), G(EX.x1, EX.y1)])} fill="none" stroke={AXIS.x} strokeWidth={6} strokeDasharray="4 14" strokeLinecap="round" />
              <Ruler p={G(EX.x1, 0)} dx={0} dy={58} color={AXIS.x} text="40" />
            </g>
            <g opacity={cue(0.56)}>
              <polyline points={pts([G(0, EX.y1), G(EX.x1, EX.y1)])} fill="none" stroke={AXIS.y} strokeWidth={6} strokeDasharray="4 14" strokeLinecap="round" />
              <Ruler p={G(0, EX.y1)} dx={-50} dy={16} color={AXIS.y} text="25" />
            </g>
            <circle cx={G(EX.x1, EX.y1)[0]} cy={G(EX.x1, EX.y1)[1]} r={17} fill="#fff" stroke={C.ink} strokeWidth={7} opacity={cue(0.35)} />
            <Cased points={[G(EX.x0, EX.y0), G(r.x, r.y)]} color="#e08600" w={9} />
          </Svg>
          <Panel style={{ left: 1130, top: 96, width: 700, opacity: ex, padding: "44px 48px 40px" }}>
            <CodeText
              size={62}
              line={{ tokens: [{ t: "G1" }, { t: "X40", axis: "x" }, { t: "Y25", axis: "y" }, { t: "F600" }] }}
            />
            <Row k={cue(0.2)} code="G1" text="cắt thẳng" />
            <Row k={cue(0.35)} code="X40" text="ngang 40 mm" color={C.xOnDark} />
            <Row k={cue(0.56)} code="Y25" text="dọc 25 mm" color={C.yOnDark} />
            <Row k={cue(0.76)} code="F600" text="600 mm mỗi phút" />
          </Panel>
        </>
      ) : null}
    </AbsoluteFill>
  );
};

const Ruler: React.FC<{ p: P2; dx: number; dy: number; color: string; text: string }> = ({ p, dx, dy, color, text }) => (
  <text
    x={p[0] + dx} y={p[1] + dy} textAnchor="middle" fontFamily={SANS} fontWeight={700} fontSize={56}
    fill={color} stroke="#fff" strokeWidth={11} paintOrder="stroke"
  >
    {text}
  </text>
);

const Row: React.FC<{ k: number; code: string; text: string; color?: string }> = ({ k, code, text, color = C.panelText }) => (
  <div
    style={{
      display: "flex", alignItems: "baseline", marginTop: 30, opacity: k, translate: `${(1 - k) * 24}px 0px`,
      fontSize: 46, lineHeight: 1.2,
    }}
  >
    <span style={{ width: 150, fontWeight: 700, color }}>{code}</span>
    <span style={{ fontWeight: 500 }}>{text}</span>
  </div>
);
