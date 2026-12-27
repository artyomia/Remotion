/**
 * Visual tokens for the CNC explainer.
 *
 * One rule carries the whole film: each machine axis owns one colour, and that
 * colour is used everywhere the axis appears (motor, screw, arrow, G-code
 * token, coordinate readout). X red, Y green, Z blue, the CAD convention.
 */
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";
import { loadFont as loadSaira } from "@remotion/google-fonts/Saira";

export const SANS = loadSaira("normal", {
  weights: ["500", "600", "700"],
  subsets: ["latin", "latin-ext", "vietnamese"],
}).fontFamily;

export const MONO = loadMono("normal", {
  weights: ["500", "700"],
  subsets: ["latin", "latin-ext", "vietnamese"],
}).fontFamily;

export const C = {
  ink: "#15191b",
  inkSoft: "#4a5458",
  paper: "#ffffff",
  /** Studio backdrop, top to bottom. */
  bgTop: "#cfd8db",
  bgBottom: "#e9edee",
  panel: "#1b2023",
  panelLine: "#363f44",
  panelText: "#e8eef0",
  panelDim: "#8b989e",
  x: "#e8412b",
  y: "#1f9d4d",
  z: "#2467e6",
  /** Lighter versions for code on the dark panel. */
  xOnDark: "#ff7a66",
  yOnDark: "#5fd98a",
  zOnDark: "#7fabff",
  tool: "#d9a521",
  castIron: "#46525a",
  body: "#eef1f1",
} as const;

export const AXIS = { x: C.x, y: C.y, z: C.z } as const;
export type AxisName = keyof typeof AXIS;
