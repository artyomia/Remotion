/** From a number to motion: controller, motor, screw, table, and feedback. */
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { projector } from "../camera";
import { ramp, readout, rigAt, SCREW_LEAD, TURN } from "../rig";
import { C, SANS } from "../theme";
import { at, part, S, within } from "../timeline";
import { Panel, Pin, presence, Svg, vn } from "./kit";

export const DriveScene: React.FC = () => {
  const f = useCurrentFrame() + S.drive;
  const project = projector(f);
  const rig = rigAt(f);
  const tx = -rig.x / 10;

  const ctrl = project(-35, 30.2, 8);
  const motor = project(25, 11.6, 0);
  const screw = project(14, 10, 0);
  const table = project(tx + 1, 13, 6);

  // Close-up: distance travelled by the nut since the turn began.
  const turn = ramp(f, TURN.from, TURN.to);
  const start = -rigAt(TURN.from).x / 10;
  const noseOf = (x: number) => project(x - 1.5, 10.8, 0);
  const a = noseOf(start);
  const b = noseOf(tx);
  const close = presence(f, at("d4", 12), at("d5", -2));
  const deg = turn * 360;
  const rad = ((deg - 90) * Math.PI) / 180;
  const R = 190;

  // Feedback: a small error is measured, then removed.
  const fb = presence(f, at("d5", 10), S.cut + 4);
  const err = interpolate(f, [part("d5", 1) + 10, part("d5", 1) + 34], [0.015, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const target = readout(rig).x;
  const settled = f > part("d5", 1) + 34;
  const checking = f >= part("d5", 1) - 4;

  return (
    <AbsoluteFill>
      <Pin f={f} from={at("d2", 2)} to={at("d3", -4)} at={ctrl} label={[ctrl[0] + 30, ctrl[1] - 90]} text="Bộ điều khiển" />
      <Pin f={f} from={within("d2", 0.76)} to={at("d3", 16)} at={motor} label={[motor[0] - 30, motor[1] - 170]} text="Động cơ" color={C.x} />
      <Pin f={f} from={within("d3", 0.25)} to={at("d4", -4)} at={screw} label={[screw[0] + 60, screw[1] - 250]} text="Trục vít" />
      <Pin f={f} from={within("d3", 0.72)} to={at("d4", -4)} at={table} label={[table[0] - 260, table[1] - 230]} text="Bàn máy" color={C.x} />

      {close > 0 ? (
        <>
          <Svg opacity={close}>
            {/* Travel of the nut */}
            <line x1={a[0]} y1={a[1] + 20} x2={a[0]} y2={a[1] - 118} stroke={C.ink} strokeWidth={6} />
            <line x1={b[0]} y1={b[1] + 20} x2={b[0]} y2={b[1] - 118} stroke={C.x} strokeWidth={6} />
            <line x1={a[0]} y1={a[1] - 88} x2={b[0]} y2={b[1] - 88} stroke={C.x} strokeWidth={24} />
            {/* Turn dial */}
            <g transform="translate(1530 330)">
              <circle r={R + 34} fill="#fff" />
              <circle r={R} fill="none" stroke="#d3dadd" strokeWidth={30} />
              <circle
                r={R} fill="none" stroke={C.x} strokeWidth={30} strokeLinecap="butt"
                strokeDasharray={`${turn * 2 * Math.PI * R} ${2 * Math.PI * R}`} transform="rotate(-90)"
              />
              <circle cx={Math.cos(rad) * R} cy={Math.sin(rad) * R} r={26} fill={C.ink} stroke="#fff" strokeWidth={6} />
              <text textAnchor="middle" y={4} fontFamily={SANS} fontWeight={700} fontSize={108} fill={C.ink}>
                {turn >= 1 ? "1" : vn(turn, 1)}
              </text>
              <text textAnchor="middle" y={72} fontFamily={SANS} fontWeight={600} fontSize={52} fill={C.inkSoft}>
                vòng
              </text>
            </g>
          </Svg>
          <div
            style={{
              position: "absolute", left: a[0] - 56, top: a[1] - 300, opacity: close, fontFamily: SANS, fontWeight: 700,
              color: C.x, lineHeight: 1, translate: "-100% 0px", whiteSpace: "nowrap",
            }}
          >
            <span style={{ fontFamily: SANS, fontVariantNumeric: "tabular-nums", fontSize: 150 }}>{vn(turn * SCREW_LEAD, 1)}</span>
            <span style={{ fontSize: 84, marginLeft: 22 }}>mm</span>
          </div>
        </>
      ) : null}

      {fb > 0 ? (
        <Panel style={{ left: 1270, top: 84, width: 560, opacity: fb, padding: "36px 48px 38px" }}>
          <Line label="Vị trí cần đến" value={vn(target, 3)} />
          <div style={{ height: 22 }} />
          <Line
            label="Cảm biến đo được"
            value={vn(target - (checking ? err : 0), 3)}
            color={checking ? (settled ? C.yOnDark : "#ffc14d") : undefined}
          />
          <div
            style={{
              marginTop: 24, fontSize: 48, fontWeight: 600, height: 58,
              color: settled ? C.yOnDark : "#ffc14d",
              opacity: presence(f, part("d5", 1) - 4),
            }}
          >
            {settled ? "Đã khớp" : `Lệch ${vn(err, 3)} mm`}
          </div>
        </Panel>
      ) : null}
    </AbsoluteFill>
  );
};

const Line: React.FC<{ label: string; value: string; color?: string }> = ({ label, value, color = C.panelText }) => (
  <div>
    <div style={{ fontSize: 42, fontWeight: 500, color: C.panelDim, lineHeight: 1.2 }}>{label}</div>
    <div style={{ fontFamily: SANS, fontVariantNumeric: "tabular-nums", fontWeight: 700, fontSize: 88, lineHeight: 1.12, color }}>{value}</div>
  </div>
);
