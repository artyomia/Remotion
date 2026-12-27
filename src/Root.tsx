import "./fonts";
import React from "react";
import { Composition } from "remotion";
import { DURATION_IN_FRAMES, FPS } from "./brand";
import { CncExplainer } from "./cnc/CncExplainer";
import { CNC_DURATION, FPS as CNC_FPS } from "./cnc/timeline";
import { PADBrandDebut } from "./PADBrandDebut";
import { DEBUT_DURATION, DEBUT_FPS } from "./debut/config";
import { PADLogoDebut } from "./debut/PADLogoDebut";
import { PADDebutFilm } from "./film/PADDebutFilm";
import { RailExplainer } from "./rail/RailExplainer";
import { BRAND, FPS as RAIL_FPS, RAIL_DURATION } from "./rail/timeline";
import { PADSocialDebut } from "./social/PADSocialDebut";
import { SOCIAL_DURATION, SOCIAL_FPS } from "./social/timeline";

/**
 * Two compositions share the same scenes. Every scene reads the frame size
 * through useVideoConfig() and adapts its layout for vertical.
 */
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="CncExplainer"
        component={CncExplainer}
        defaultProps={{ subtitles: true }}
        durationInFrames={CNC_DURATION}
        fps={CNC_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="RailExplainer"
        component={RailExplainer}
        defaultProps={{ subtitles: true, brand: false }}
        durationInFrames={RAIL_DURATION}
        fps={RAIL_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="RailExplainerTransMachine"
        component={RailExplainer}
        defaultProps={{ subtitles: true, brand: true }}
        durationInFrames={BRAND.duration}
        fps={RAIL_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="PADBrandDebut"
        component={PADBrandDebut}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="PADBrandDebutVertical"
        component={PADBrandDebut}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="PADLogoDebut"
        component={PADLogoDebut}
        durationInFrames={DEBUT_DURATION}
        fps={DEBUT_FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="PADDebutFilm"
        component={PADDebutFilm}
        durationInFrames={SOCIAL_DURATION}
        fps={SOCIAL_FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="PADDebutFilm-4x5"
        component={PADDebutFilm}
        durationInFrames={SOCIAL_DURATION}
        fps={SOCIAL_FPS}
        width={1080}
        height={1350}
      />
      <Composition
        id="PADSocialDebut"
        component={PADSocialDebut}
        durationInFrames={SOCIAL_DURATION}
        fps={SOCIAL_FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="PADSocialDebut-4x5"
        component={PADSocialDebut}
        durationInFrames={SOCIAL_DURATION}
        fps={SOCIAL_FPS}
        width={1080}
        height={1350}
      />
    </>
  );
};
