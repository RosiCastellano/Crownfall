// src/behaviors/horde.js — the invaders. Each role teaches the player something.
import { dist } from "../core/util.js";
import { stepToward, separate, nearest } from "../core/movement.js";
import { strike, marchThrone } from "./shared.js";

// Generic advance: fight any defender in reach, else press the throne.
// Respects a Paladin's taunt via e.forced.
function advance(world, e, dt) {
  const tgt = e.forced && !e.forced.dead
    ? e.forced
    : nearest(e, world.units, (u) => dist(e, u) < 2.6);
  e.forced = null;
  if (tgt) {
    e.target = tgt;
    if (dist(e, tgt) > e.range) stepToward(e, tgt.x, tgt.y, dt);
    else strike(world, e, tgt);
  } else {
    e.target = null;
    marchThrone(world, e, dt);
  }
  separate(e, world.mons, dt);
}

export const swarm = advance;    // Skeleton — cheap, numerous
export const splitter = advance; // Slime — split handled in combat.kill
export const brute = advance;    // Golem — slow, huge, hits like a truck

// Wolf: ignores the frontline and dives your softest backliner.
export function flanker(world, e, dt) {
  const prey =
    nearest(e, world.units, (u) => u.role === "heal" || u.role === "bolt") ||
    nearest(e, world.units);
  if (!prey) { marchThrone(world, e, dt); return; }
  e.target = prey;
  if (dist(e, prey) > e.range) stepToward(e, prey.x, prey.y, dt);
  else strike(world, e, prey);
  separate(e, world.mons, dt);
}
