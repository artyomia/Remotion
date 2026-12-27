/**
 * "Máy CNC hoạt động thế nào?" A narrated explainer in one 3D world.
 * Narration sets the timing (timeline.ts), the rig state (rig.ts) moves the
 * machine, and the overlays read both.
 */
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { Axes } from "./overlays/Axes";
import { Code } from "./overlays/Code";
import { Cut } from "./overlays/Cut";
import { DriveScene } from "./overlays/Drive";
import { End, Result } from "./overlays/Finish";
import { Hook, What } from "./overlays/Intro";
import { Subtitles } from "./overlays/kit";
import { SoundTrack } from "./SoundTrack";
import { World } from "./three/World";
import { CNC_DURATION, S } from "./timeline";

/** Subtitles can be turned off, for example to add captions elsewhere. */
export type CncProps = { subtitles: boolean };

const Subs: React.FC = () => <Subtitles f={useCurrentFrame()} />;

export const CncExplainer: React.FC<CncProps> = ({ subtitles }) => (
  <AbsoluteFill>
    <Sequence name="Máy 3D" layout="none">
      <World />
    </Sequence>
    <Sequence name="1 Mở đầu" from={S.hook} durationInFrames={S.what - S.hook}>
      <Hook />
    </Sequence>
    <Sequence name="2 CNC là gì" from={S.what} durationInFrames={S.axes - S.what + 6}>
      <What />
    </Sequence>
    <Sequence name="3 Ba trục" from={S.axes} durationInFrames={S.code - S.axes + 6}>
      <Axes />
    </Sequence>
    <Sequence name="4 Bản vẽ tới mã lệnh" from={S.code} durationInFrames={S.drive - S.code + 6}>
      <Code />
    </Sequence>
    <Sequence name="5 Con số thành chuyển động" from={S.drive} durationInFrames={S.cut - S.drive}>
      <DriveScene />
    </Sequence>
    <Sequence name="6 Cắt gọt" from={S.cut} durationInFrames={S.result - S.cut}>
      <Cut />
    </Sequence>
    <Sequence name="7 Kết quả" from={S.result} durationInFrames={S.end - S.result}>
      <Result />
    </Sequence>
    <Sequence name="8 Tóm tắt" from={S.end} durationInFrames={CNC_DURATION - S.end}>
      <End />
    </Sequence>
    {subtitles ? (
      <Sequence name="Phụ đề">
        <Subs />
      </Sequence>
    ) : null}
    <SoundTrack />
  </AbsoluteFill>
);
