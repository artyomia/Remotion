/**
 * Facts for the Trans Machine version, all taken from
 * trans-machine.com/railroad-cnc-machining/ and trans-machine.com/contact/.
 */
import { BRAND, end } from "./timeline";

export const TM = {
  blue: "#00659a",
  headline: "Railroad parts, machined to your drawing",
  steps: [
    { title: "Cut", detail: "20+ CNC mills and lathes" },
    { title: "Measured", detail: "In-house CMM inspection" },
    { title: "Stocked", detail: "Winston-Salem, North Carolina" },
  ],
  site: "trans-machine.com",
  mail: "tmt@trans-machine.com",
};

export const BRAND_CUE = {
  logo: end("f3", 20),
  headline: BRAND.at("b1", 4),
  /** One per word: cut, measure, stock. */
  steps: [BRAND.at("b2", 0), BRAND.part("b2", 1) - 2, BRAND.within("b2", 0.5)],
  contact: BRAND.at("b3", 2),
};
