/** Hook, title, and "what CNC means". */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { projector, STOCK_TOP } from "../camera";
import { readout, rigAt, SWAP } from "../rig";
import { AXIS, C, SANS } from "../theme";
import { at, end, S, within } from "../timeline";
import { Heading, presence, rise, Svg, vn } from "./kit";

export const Hook: React.FC = () => {
  const f = useCurrentFrame() + S.hook;
  const rig = rigAt(f);
  const r = readout(rig);
  const [tx, ty] = projector(f)(0, STOCK_TOP + rig.z / 10 + 1.6, 0);
  const show = presence(f, at("h3", -4), end("h3", 14));
  const title = end("h3", 12);
  return (
    <AbsoluteFill>
      {show > 0 ? (
        <>
          <Svg opacity={show}>
            <polyline points={`${tx - 36},${ty} ${tx - 150},${ty - 90} 640,${ty - 90}`} fill="none" stroke={C.ink} strokeWidth={5} />
            <circle cx={tx - 36} cy={ty} r={11} fill="#fff" stroke={C.ink} strokeWidth={6} />
          </Svg>
          <div style={{ position: "absolute", left: 130, top: ty - 90 - 190, opacity: show }}>
            {(["x", "y", "z"] as const).map((a) => (
              <div
                key={a}
                style={{
                  display: "flex", alignItems: "baseline", width: 500, justifyContent: "space-between",
                  fontSize: 104, lineHeight: 1.22, fontWeight: 700,
                }}
              >
                <span style={{ fontFamily: SANS, color: AXIS[a] }}>{a.toUpperCase()}</span>
                <span style={{ fontFamily: SANS, fontVariantNumeric: "tabular-nums", color: C.ink }}>{vn(r[a], 1)}</span>
              </div>
            ))}
          </div>
        </>
      ) : null}
      <div style={{ position: "absolute", left: 120, top: 120, ...rise(f, title, S.what + 20, 40) }}>
        <Heading size={196} style={{ lineHeight: 1 }}>Máy CNC</Heading>
        <Heading size={104} style={{ marginTop: 18, fontWeight: 600 }}>hoạt động thế nào?</Heading>
      </div>
    </AbsoluteFill>
  );
};

const WORDS = [
  { l: "C", en: "omputer", vi: "máy tính", k: 0.78 },
  { l: "N", en: "umerical", vi: "bằng số", k: 0.49 },
  { l: "C", en: "ontrol", vi: "điều khiển", k: 0.36 },
];

export const What: React.FC = () => {
  const f = useCurrentFrame() + S.what;
  const outAt = at("w2", 2);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 130, top: 210 }}>
        {WORDS.map((w, i) => {
          const lit = presence(f, within("w1", w.k), Infinity, 8);
          return (
            <div key={i} style={{ ...rise(f, at("w1", -4 + i * 4), outAt), marginBottom: 22 }}>
              <div style={{ fontFamily: SANS, fontSize: 132, lineHeight: 1, fontWeight: 700, color: C.ink }}>
                {w.l}
                <span style={{ fontWeight: 500, fontSize: 84, color: C.inkSoft }}>{w.en}</span>
              </div>
              <div style={{ fontFamily: SANS, fontSize: 56, lineHeight: 1.25, fontWeight: 600, color: C.x, opacity: lit }}>
                {w.vi}
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 130, top: 96 }}>
        <div style={{ position: "absolute", whiteSpace: "nowrap", ...rise(f, at("w2", 4), SWAP + 2) }}>
          <Heading size={104}>Ngày trước:<br />quay bằng tay</Heading>
        </div>
        <div style={{ position: "absolute", whiteSpace: "nowrap", ...rise(f, SWAP + 2, S.axes + 4) }}>
          <Heading size={104}>Bây giờ:<br />động cơ quay</Heading>
        </div>
      </div>
    </AbsoluteFill>
  );
};
