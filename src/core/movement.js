// src/core/movement.js — how bodies move and pick targets. No behavior policy here.
import { N } from "../config.js";
import { dist, clamp } from "./util.js";

export function stepToward(e, tx, ty, dt) {
  const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1;
  const sp = e.speed * (e.slow > 0 ? 0.5 : 1) * dt;
  e.x += (dx / d) * sp;
  e.y += (dy / d) * sp;
}

// Cheap crowd separation so bodies read as individuals, not one blob.
export function separate(e, group, dt) {
  for (const o of group) {
    if (o === e || o.dead) continue;
    const dx = e.x - o.x, dy = e.y - o.y, d = Math.hypot(dx, dy);
    if (d > 0 && d < 0.62) {
      const push = (0.62 - d) * dt * 2.2;
      e.x += (dx / d) * push;
      e.y += (dy / d) * push;
    }
  }
  e.x = clamp(e.x, 0.3, N - 0.3);
  e.y = clamp(e.y, 0.3, N - 0.3);
}

export function nearest(e, list, pred) {
  let best = null, bd = Infinity;
  for (const o of list) {
    if (o.dead || (pred && !pred(o))) continue;
    const d = dist(e, o);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}

export function lowestHp(list, pred) {
  let best = null, bh = Infinity;
  for (const o of list) {
    if (o.dead || (pred && !pred(o))) continue;
    if (o.hp < bh) { bh = o.hp; best = o; }
  }
  return best;
}
