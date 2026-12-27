/**
 * "Look past the paint": what CNC machining does for the railway industry.
 * Narration sets the timing (timeline.ts), story.ts says what moves when, and
 * the 3D scenes, labels and sound all read from there.
 */
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { Subtitles } from "../cnc/overlays/kit";
import { Brand } from "./overlays/Brand";
import { Labels } from "./overlays/Labels";
import { SoundTrack } from "./SoundTrack";
import { World } from "./three/World";
import { BRAND, LINES } from "./timeline";

export type RailProps = {
  /** Can be turned off, for example to add captions elsewhere. */
  subtitles: boolean;
  /** Trans Machine version: logo at the start, closing lines and contact at the end. */
  brand: boolean;
};

const Subs: React.FC<{ brand: boolean }> = ({ brand }) => <Subtitles f={useCurrentFrame()} lines={brand ? BRAND.lines : LINES} />;

export const RailExplainer: React.FC<RailProps> = ({ subtitles, brand }) => (
  <AbsoluteFill>
    <Sequence name="3D" layout="none">
      <World brand={brand} />
    </Sequence>
    <Sequence name="Labels">
      <Labels title={!brand} />
    </Sequence>
    {brand ? (
      <Sequence name="Trans Machine">
        <Brand />
      </Sequence>
    ) : null}
    {subtitles ? (
      <Sequence name="Subtitles">
        <Subs brand={brand} />
      </Sequence>
    ) : null}
    <SoundTrack brand={brand} />
  </AbsoluteFill>
);
