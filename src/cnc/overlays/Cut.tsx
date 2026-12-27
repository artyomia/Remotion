/** The program scrolls in step with the tool. */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { projector, STOCK_TOP } from "../camera";
import { ramp, readout, rigAt } from "../rig";
import { C, SANS } from "../theme";
import { end, S } from "../timeline";
import { CODE } from "../toolpath";
import { EDGES } from "./Code";
import { CodeText, Heading, Panel, presence, pts, rise, Svg, vn } from "./kit";

const ROW = 62;

const lineAt = (s: number) => {
  let lo = 0;
  let hi = CODE.length - 1;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (CODE[m].s1 <= s) lo = m + 1;
    else hi = m;
  }
  const c = CODE[lo];
  return lo + Math.max(0, Math.min(1, (s - c.s0) / Math.max(1e-6, c.s1 - c.s0)));
};

export const Cut: React.FC = () => {
  const f = useCurrentFrame() + S.cut;
  const rig = rigAt(f);
  const r = readout(rig);
  const pos = lineAt(rig.cut);
  const cur = Math.floor(pos);
  // Long moves hold still, short ones flow: scroll only near a line's end.
  const len = CODE[cur].s1 - CODE[cur].s0;
  const frac = Math.max(0, (pos - cur) * len - (len - Math.min(len, 6))) / Math.min(len, 6);
  const p = presence(f, S.cut + 6, S.result - 4);
  const matchAt = end("k4", -4);
  const match = ramp(f, matchAt, matchAt + 26);
  const project = projector(f);
  return (
    <AbsoluteFill>
      <Panel style={{ left: 1290, top: 84, width: 540, height: 800, opacity: p }}>
        <div style={{ padding: "26px 40px 22px", borderBottom: `3px solid ${C.panelLine}` }}>
          {(["x", "y", "z"] as const).map((a) => (
            <div key={a} style={{ display: "flex", justifyContent: "space-between", fontSize: 58, lineHeight: 1.24, fontWeight: 700 }}>
              <span style={{ fontFamily: SANS, color: { x: C.xOnDark, y: C.yOnDark, z: C.zOnDark }[a] }}>{a.toUpperCase()}</span>
              <span style={{ fontFamily: SANS, fontVariantNumeric: "tabular-nums" }}>{vn(r[a], 1)}</span>
            </div>
          ))}
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 268, bottom: 0, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: ROW * 3.5, height: ROW, background: C.panelLine }}>
            <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 10, background: "#f2c14e" }} />
          </div>
          {Array.from({ length: 13 }, (_, i) => cur - 5 + i).map((n) => {
            if (n < 0 || n >= CODE.length) return null;
            const y = ROW * 3.5 + (n - cur - frac) * ROW;
            return (
              <div key={n} style={{ position: "absolute", left: 40, top: y, height: ROW, display: "flex", alignItems: "center", opacity: n === Math.round(cur + frac) ? 1 : 0.5 }}>
                <CodeText line={CODE[n]} size={38} />
              </div>
            );
          })}
        </div>
      </Panel>
      {match > 0 ? (
        <>
          {/* The drawing from earlier, laid over the finished part. */}
          <Svg opacity={presence(f, matchAt, S.result - 2)}>
            {EDGES.map((e, n) => (
              <polyline
                key={n}
                points={pts(e.map(([x, y, z]) => project((x - rig.x) / 10, STOCK_TOP + z / 10, (rig.y - y) / 10)))}
                pathLength={1}
                strokeDasharray={`${match} 2`}
                fill="none" stroke="#e08600" strokeWidth={6} strokeLinejoin="round"
              />
            ))}
          </Svg>
          <div style={{ position: "absolute", left: 110, top: 84, ...rise(f, matchAt + 16, S.result - 2) }}>
            <Heading size={92}>Đúng như<br />bản vẽ</Heading>
          </div>
        </>
      ) : null}
    </AbsoluteFill>
  );
};
