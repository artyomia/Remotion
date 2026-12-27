/** Trans Machine version: logo over the opening shot, contact card at the end. */
import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { Heading, rise } from "../../cnc/overlays/kit";
import { BRAND_CUE, TM } from "../brand";
import { SCAN } from "../story";
import { R, SANS } from "../theme";
import { BRAND } from "../timeline";

const LOGO = staticFile("rail/trans-machine-logo.png");
const HOLD = BRAND.duration + 30;

export const Brand: React.FC = () => {
  const f = useCurrentFrame();
  const { logo, headline, steps, contact } = BRAND_CUE;
  return (
    <AbsoluteFill>
      {f < SCAN.from ? (
        <div style={{ position: "absolute", left: 96, top: 54, ...rise(f, 6, SCAN.from - 14) }}>
          <Img src={LOGO} style={{ height: 168, display: "block" }} />
        </div>
      ) : null}
      {f >= logo - 4 ? (
        <AbsoluteFill style={{ alignItems: "center" }}>
          <div style={{ marginTop: 58, ...rise(f, logo, HOLD) }}>
            <Img src={LOGO} style={{ height: 262, display: "block" }} />
          </div>
          <Heading size={76} style={{ marginTop: 34, whiteSpace: "nowrap", ...rise(f, headline, HOLD) }}>{TM.headline}</Heading>
          <div style={{ position: "relative", width: 1620, height: 170, marginTop: 26 }}>
            <div style={{ position: "absolute", inset: 0, display: "flex" }}>
              {TM.steps.map((s, i) => (
                <div key={s.title} style={{ flex: 1, textAlign: "center", fontFamily: SANS, ...rise(f, steps[i], contact - 4) }}>
                  <div style={{ fontWeight: 700, fontSize: 58, lineHeight: 1.2, color: TM.blue }}>{s.title}</div>
                  <div style={{ fontWeight: 500, fontSize: 36, lineHeight: 1.35, color: R.inkSoft }}>{s.detail}</div>
                </div>
              ))}
            </div>
            <div style={{ position: "absolute", inset: 0, textAlign: "center", fontFamily: SANS, ...rise(f, contact + 4, HOLD) }}>
              <div style={{ fontWeight: 700, fontSize: 82, lineHeight: 1.15, color: TM.blue }}>{TM.site}</div>
              <div style={{ fontWeight: 500, fontSize: 42, lineHeight: 1.35, color: R.inkSoft }}>{TM.mail}</div>
            </div>
          </div>
          <div style={{ position: "absolute", bottom: 40, fontFamily: SANS, fontWeight: 500, fontSize: 30, color: R.inkSoft, ...rise(f, BRAND.end("b3", 20), HOLD) }}>
            Illustrations for reference only
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
