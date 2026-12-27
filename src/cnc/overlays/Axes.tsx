/** Three axes, one at a time, then three numbers for one point. */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { projector, STOCK_TOP } from "../camera";
import { POINTS, ramp, readout, rigAt } from "../rig";
import { AXIS, type AxisName, C, SANS } from "../theme";
import { at, S } from "../timeline";
import { Arrow, Cased, type P2, presence, rise, Svg, vn } from "./kit";

const NOTE: Record<AxisName, string> = { x: "trái, phải", y: "trước, sau", z: "lên, xuống" };
const WHEN: Record<AxisName, [number, number]> = {
  x: [at("a2", 2), at("a3", -6)],
  y: [at("a3", 2), at("a4", -6)],
  z: [at("a4", 2), at("a5", -4)],
};

export const Axes: React.FC = () => {
  const f = useCurrentFrame() + S.axes;
  const project = projector(f);
  const rig = rigAt(f);
  const next = rigAt(f + 1);
  const r = readout(rig);
  const sz = rig.y / 10;

  // World-space ends of each arrow, chosen to sit beside the moving part.
  const ends: Record<AxisName, [P2, P2]> = {
    x: [project(-13, 14.6, 9 + sz), project(13, 14.6, 9 + sz)],
    y: [project(17.5, 13.6, 10), project(17.5, 13.6, -10)],
    z: [project(8, 26, 4), project(8, 41, 4)],
  };
  // Table travel is opposite to the tool coordinate.
  const v: Record<AxisName, number> = { x: rig.x - next.x, y: rig.y - next.y, z: next.z - rig.z };

  const pt = presence(f, POINTS[0].f - 16, S.code + 2);
  const corner: [number, number, number] = [-rig.x / 10 - 6, STOCK_TOP, sz + 4];
  const o = project(...corner);
  const px = project(0, STOCK_TOP, sz + 4);
  const py = project(0, STOCK_TOP, 0);
  const pz = project(0, STOCK_TOP + rig.z / 10, 0);

  return (
    <AbsoluteFill>
      {(["x", "y", "z"] as const).map((a) => {
        const [i, o2] = WHEN[a];
        const all = presence(f, at("a1", 14 + "xyz".indexOf(a) * 7), at("a2", -2));
        const p = Math.max(all, presence(f, i, o2));
        if (p <= 0) return null;
        const s = Math.min(1, Math.abs(v[a]) * 1.2);
        return (
          <React.Fragment key={a}>
            <Svg opacity={p}>
              <Arrow a={ends[a][0]} b={ends[a][1]} color={AXIS[a]} toA={v[a] < 0 ? s : 0} toB={v[a] > 0 ? s : 0} />
              {all > 0 && f < at("a2", -2) ? (
                <text
                  x={ends[a][1][0] + (a === "z" ? 64 : a === "x" ? 78 : 66)}
                  y={ends[a][1][1] + (a === "z" ? 10 : a === "x" ? 84 : 30)}
                  fontFamily={SANS} fontWeight={700} fontSize={96} fill={AXIS[a]}
                  stroke="#fff" strokeWidth={12} paintOrder="stroke" textAnchor="middle"
                >
                  {a.toUpperCase()}
                </text>
              ) : null}
            </Svg>
            {f >= i ? (
              <div style={{ position: "absolute", left: 1300, top: 110, width: 520, ...rise(f, i, o2) }}>
                <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 280, lineHeight: 0.9, color: AXIS[a] }}>
                  {a.toUpperCase()}
                </div>
                <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 88, lineHeight: 1.2, color: C.ink, marginTop: 22 }}>
                  {NOTE[a]}
                </div>
                <div style={{ fontFamily: SANS, fontVariantNumeric: "tabular-nums", fontWeight: 500, fontSize: 60, color: C.inkSoft, marginTop: 8 }}>
                  {vn(r[a], 1)} mm
                </div>
              </div>
            ) : null}
          </React.Fragment>
        );
      })}

      {pt > 0 ? (
        <>
          <Svg opacity={pt}>
            <Cased points={[o, px]} color={AXIS.x} w={11} />
            <Cased points={[px, py]} color={AXIS.y} w={11} />
            {rig.z > 0.5 ? <Cased points={[py, pz]} color={AXIS.z} w={11} /> : null}
            <circle cx={o[0]} cy={o[1]} r={13} fill="#fff" stroke={C.ink} strokeWidth={6} />
            <text
              x={o[0] - 18} y={o[1] + 62} fontFamily={SANS} fontWeight={700} fontSize={46} fill={C.ink}
              stroke="#fff" strokeWidth={9} paintOrder="stroke" textAnchor="middle"
            >
              0
            </text>
            <circle cx={pz[0]} cy={pz[1]} r={15} fill={C.ink} stroke="#fff" strokeWidth={6} />
          </Svg>
          <div style={{ position: "absolute", left: 1330, top: 170, opacity: pt }}>
            {(["x", "y", "z"] as const).map((a, i) => (
              <div
                key={a}
                style={{
                  display: "flex", justifyContent: "space-between", alignItems: "baseline", width: 440,
                  fontSize: 132, fontWeight: 700, lineHeight: 1.22,
                  opacity: ramp(f, POINTS[0].f - 14 + i * 5, POINTS[0].f - 4 + i * 5),
                }}
              >
                <span style={{ fontFamily: SANS, color: AXIS[a] }}>{a.toUpperCase()}</span>
                <span style={{ fontFamily: SANS, fontVariantNumeric: "tabular-nums", color: C.ink }}>{Math.round(r[a])}</span>
              </div>
            ))}
          </div>
        </>
      ) : null}
    </AbsoluteFill>
  );
};
