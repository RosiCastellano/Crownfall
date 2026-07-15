// src/core/World.js
// Owns all mutable battle state and advances it one step. Knows nothing about
// canvas or the DOM — tick() returns a result string the caller (Run) reacts to.
import { runBehavior } from "../behaviors/index.js";
import { damage } from "./combat.js";

export function createWorld(defs, hooks = {}) {
  return {
    defs,
    units: [], mons: [], projs: [], floats: [], beams: [],
    throneHp: defs.run.throneHp,
    waveIdx: 0,
    phase: "place", // place | battle | between | won | lost
    t: 0,
    log: hooks.log || (() => {}),
  };
}

// Advance the simulation. Returns null while fighting, or one of
// 'cleared' | 'won' | 'lost' at the moment a battle resolves.
export function tick(world, dt) {
  if (world.phase !== "battle") return null;
  world.t += dt;

  for (const e of [...world.units, ...world.mons]) {
    if (e.dead) continue;
    e.cd -= dt;
    e.flash = Math.max(0, e.flash - dt);
    if (e.stun > 0) { e.stun -= dt; continue; }
    if (e.slow > 0) e.slow -= dt;
    runBehavior(world, e, dt);
  }

  // projectiles
  for (const p of world.projs) {
    if (p.tgt.dead) { p.done = true; continue; }
    const dx = p.tgt.x - p.x, dy = p.tgt.y - p.y, d = Math.hypot(dx, dy);
    if (d < 0.25) { damage(world, p.src, p.tgt, p.dmg); p.done = true; }
    else { p.x += (dx / d) * p.spd * dt; p.y += (dy / d) * p.spd * dt; }
  }
  world.projs = world.projs.filter((p) => !p.done);

  for (const b of world.beams) b.life -= dt;
  world.beams = world.beams.filter((b) => b.life > 0);
  for (const f of world.floats) { f.life -= dt; f.y += f.vy * dt; }
  world.floats = world.floats.filter((f) => f.life > 0);

  // cull the dead after a short fade
  world.units = world.units.filter((u) => !u.dead || (u.deadT += dt) < 0.4);
  world.mons = world.mons.filter((m) => !m.dead || (m.deadT += dt) < 0.4);

  const liveMons = world.mons.filter((m) => !m.dead).length;
  const liveUnits = world.units.filter((u) => !u.dead).length;

  if (world.throneHp <= 0) return "lost";
  if (liveUnits === 0) return "lost";
  if (liveMons === 0) return world.waveIdx >= world.defs.waves.length - 1 ? "won" : "cleared";
  return null;
}
