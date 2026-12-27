/**
 * "Look past the paint": what CNC machining does for the railway industry.
 * Narration sets the timing (timeline.ts), story.ts says what moves when, and
 * the 3D scenes, labels and sound all read from there.
 */
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { Subtitles } from "../cnc/overlays/kit";
import { Labels } from "./overlays/Labels";
import { SoundTrack } from "./SoundTrack";
import { World } from "./three/World";
import { LINES } from "./timeline";

/** Subtitles can be turned off, for example to add captions elsewhere. */
export type RailProps = { subtitles: boolean };

const Subs: React.FC = () => <Subtitles f={useCurrentFrame()} lines={LINES} />;

export const RailExplainer: React.FC<RailProps> = ({ subtitles }) => (
  <AbsoluteFill>
    <Sequence name="3D" layout="none">
      <World />
    </Sequence>
    <Sequence name="Labels">
      <Labels />
    </Sequence>
    {subtitles ? (
      <Sequence name="Subtitles">
        <Subs />
      </Sequence>
    ) : null}
    <SoundTrack />
  </AbsoluteFill>
);
