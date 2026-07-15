// src/behaviors/kingdom.js — the defenders. Each export is a role's whole AI.
import { dist } from "../core/util.js";
import { stepToward, separate, nearest, lowestHp } from "../core/movement.js";
import { damage } from "../core/combat.js";
import { approachAndHit, regroup, strike, enemiesOf, densestCluster } from "./shared.js";

export function melee(world, e, dt) { approachAndHit(world, e, dt); }

// Lancer: winds up, then dashes through — big hit + stun on impact.
export function charge(world, e, dt) {
  const foe = (e.target = nearest(e, world.mons));
  if (!foe) { regroup(world, e, dt); return; }
  if (e.busy > 0) {
    stepToward(e, foe.x, foe.y, dt * 3.4);
    if (dist(e, foe) < e.range) {
      damage(world, e, foe, e.dmg);
      foe.stun = Math.max(foe.stun, 1.1);
      world.floats.push({ x: foe.x, y: foe.y - 0.5, txt: "STUN", life: 0.8, vy: -0.8, col: "#b8892b" });
      e.busy = 0; e.cd = e.atkCd;
    }
    e.busy -= dt; return;
  }
  if (e.cd <= 0 && dist(e, foe) > 1.2) { e.busy = 0.5; return; }
  approachAndHit(world, e, dt);
}

// Paladin: taunts nearby monsters onto itself and shields — screens the backline.
export function tank(world, e, dt) {
  if (e.shield < 40 && e.cd <= 0) {
    e.shield = 90; e.cd = 6;
    world.floats.push({ x: e.x, y: e.y - 0.5, txt: "SHIELD", life: 0.8, vy: -0.8, col: "#b8892b" });
  }
  for (const m of world.mons) if (!m.dead && dist(e, m) < 2.2) m.forced = e;
  approachAndHit(world, e, dt);
}

// Dragoon: leaps to the densest cluster and splashes.
export function leap(world, e, dt) {
  const foe = (e.target = densestCluster(world));
  if (!foe) { regroup(world, e, dt); return; }
  if (e.cd <= 0 && dist(e, foe) > 1.4) {
    e.x = foe.x; e.y = foe.y - 0.2; e.cd = e.atkCd;
    for (const m of world.mons) if (!m.dead && dist(e, m) < 1.1) damage(world, e, m, e.dmg);
    world.floats.push({ x: e.x, y: e.y - 0.5, txt: "SPLASH", life: 0.7, vy: -0.8, col: "#b8892b" });
    return;
  }
  approachAndHit(world, e, dt);
}

// Bishop/Priest: mends the lowest ally in range, kites away from danger.
export function heal(world, e, dt) {
  const hurt = lowestHp(world.units, (u) => u !== e && u.hp < u.maxHp && dist(e, u) < e.range);
  if (hurt && e.cd <= 0) {
    hurt.hp = Math.min(hurt.maxHp, hurt.hp + 34);
    e.cd = e.atkCd;
    world.floats.push({ x: hurt.x, y: hurt.y - 0.5, txt: "+34", life: 0.7, vy: -1, col: "#2f7d3f" });
    world.beams.push({ ax: e.x, ay: e.y, bx: hurt.x, by: hurt.y, life: 0.25, col: "#3a9a4a" });
  }
  const m = nearest(e, world.mons);
  if (m && dist(e, m) < 2.4) stepToward(e, e.x + (e.x - m.x), e.y + (e.y - m.y), dt);
  separate(e, world.units, dt);
}

// Queen: ranged magic bolt on the nearest threat.
export function bolt(world, e, dt) {
  const foe = (e.target = nearest(e, world.mons));
  if (!foe) { regroup(world, e, dt); return; }
  if (dist(e, foe) > e.range) stepToward(e, foe.x, foe.y, dt);
  else if (e.cd <= 0) {
    world.projs.push({ x: e.x, y: e.y, tgt: foe, src: e, dmg: e.dmg, spd: 9, col: "#7d3f9a" });
    e.cd = e.atkCd;
  }
  separate(e, world.units, dt);
}

// Rook: holds ground, slams + knocks back everything close — area control.
export function control(world, e, dt) {
  const foe = (e.target = nearest(e, world.mons));
  if (!foe) return;
  if (dist(e, foe) > e.range) stepToward(e, foe.x, foe.y, dt * 0.9);
  if (e.cd <= 0) {
    let hit = false;
    for (const m of world.mons) {
      if (m.dead || dist(e, m) > e.range + 0.4) continue;
      damage(world, e, m, e.dmg);
      const dx = m.x - e.x, dy = m.y - e.y, l = Math.hypot(dx, dy) || 1;
      m.x += (dx / l) * 0.9; m.y += (dy / l) * 0.9; hit = true;
    }
    if (hit) {
      e.cd = e.atkCd;
      world.floats.push({ x: e.x, y: e.y - 0.6, txt: "SLAM", life: 0.6, vy: -0.7, col: "#b8892b" });
    }
  }
}
