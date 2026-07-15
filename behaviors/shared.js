// src/behaviors/shared.js — fragments composed by the role behaviors.
import { THRONE } from "../config.js";
import { dist } from "../core/util.js";
import { stepToward, separate, nearest } from "../core/movement.js";
import { damage } from "../core/combat.js";

export const enemiesOf = (world, e) =>
  e.team === "kingdom" ? world.mons : world.units;
export const alliesOf = (world, e) =>
  e.team === "kingdom" ? world.units : world.mons;

export function strike(world, e, foe) {
  if (e.cd <= 0) { damage(world, e, foe, e.dmg); e.cd = e.atkCd; e.flash = 0.1; }
}

export function approachAndHit(world, e, dt) {
  const foe = (e.target = nearest(e, enemiesOf(world, e)));
  if (!foe) { regroup(world, e, dt); return; }
  if (dist(e, foe) > e.range) stepToward(e, foe.x, foe.y, dt);
  else strike(world, e, foe);
  separate(e, alliesOf(world, e), dt);
}

// No foe in sight: kingdom units fall back to a screen in front of the throne.
export function regroup(world, e, dt) {
  stepToward(e, THRONE.x, THRONE.y - 1.2, dt * 0.6);
  separate(e, world.units, dt);
}

// Horde with no reachable defender marches on the throne and chips it.
export function marchThrone(world, e, dt) {
  stepToward(e, THRONE.x, THRONE.y, dt);
  if (dist(e, THRONE) < 0.7 && e.cd <= 0) {
    const dmg = Math.ceil(e.dmg / 2);
    world.throneHp -= dmg;
    e.cd = e.atkCd;
    world.log(`${e.name} strikes the throne!`, "big");
    world.floats.push({ x: THRONE.x, y: THRONE.y - 0.6, txt: "-" + dmg, life: 0.8, vy: -1, col: "#7a2a24" });
  }
}

export function densestCluster(world) {
  let best = null, bc = -1;
  for (const m of world.mons) {
    if (m.dead) continue;
    let c = 0;
    for (const o of world.mons) if (!o.dead && dist(m, o) < 1.1) c++;
    if (c > bc) { bc = c; best = m; }
  }
  return best;
}
