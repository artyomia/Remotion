/**
 * Visual tokens for the railway film.
 *
 * One rule carries the film: orange marks a surface or part that CNC cuts.
 * Everything else stays neutral, or blue once the paint turns see-through.
 */
export { MONO, SANS } from "../cnc/theme";

export const R = {
  ink: "#15191b",
  inkSoft: "#4a5458",
  dayTop: "#cfd8db",
  dayBottom: "#e9edee",
  nightTop: "#081019",
  nightBottom: "#12293d",
  cut: "#f26a10",
  /** Orange that still reads as text on the light ground. */
  cutInk: "#c94d06",
  paint: "#1c5d8c",
  ghost: "#62b2ff",
  air: "#1273ea",
  bad: "#d3261a",
  good: "#1b8a45",
  rough: "#566168",
  steel: "#dfe4e7",
} as const;
