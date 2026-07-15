// src/behaviors/index.js
// The dispatch table. Data files reference roles by string; this maps each to
// its function. A new unit type usually means: one variant entry + one behavior.
import * as K from "./kingdom.js";
import * as H from "./horde.js";

export const BEHAVIORS = {
  // kingdom
  melee: K.melee,
  charge: K.charge,
  tank: K.tank,
  leap: K.leap,
  heal: K.heal,
  bolt: K.bolt,
  control: K.control,
  // horde
  swarm: H.swarm,
  splitter: H.splitter,
  brute: H.brute,
  flanker: H.flanker,
};

export function runBehavior(world, e, dt) {
  (BEHAVIORS[e.role] || K.melee)(world, e, dt);
}
