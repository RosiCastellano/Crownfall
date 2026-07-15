// src/core/combat.js — damage application and death. Emits visual "floats" as
// data (the renderer reads them); this module itself draws nothing.
import { makeMonster } from "./Entity.js";

export function damage(world, src, tgt, amt) {
  if (tgt.dead) return;
  if (tgt.shield > 0) {
    const a = Math.min(tgt.shield, amt);
    tgt.shield -= a; amt -= a;
  }
  tgt.hp -= amt;
  tgt.flash = 0.18;
  if (amt > 0) {
    world.floats.push({
      x: tgt.x, y: tgt.y - 0.4, txt: Math.round(amt), life: 0.7, vy: -1.1,
      col: tgt.team === "horde" ? "#7a2a24" : "#4a3",
    });
  }
  if (tgt.hp <= 0) kill(world, tgt);
}

export function kill(world, tgt) {
  if (tgt.dead) return;
  tgt.dead = true;
  // Slime lesson: dying splits into two weaklings — punishes overkill.
  if (tgt.team === "horde" && tgt.role === "splitter" && !tgt.fromSplit) {
    for (let i = 0; i < 2; i++) {
      const s = makeMonster(world.defs, tgt.monKey, tgt.x + (i ? 0.4 : -0.4), tgt.y);
      s.maxHp = s.hp = 34; s.dmg = 7; s.fromSplit = true; s.scale = 0.66;
      world.mons.push(s);
    }
    world.log("A Slime splits in two.");
  }
}
