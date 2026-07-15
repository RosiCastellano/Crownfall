// src/meta/Run.js
// The between-battle brain: muster pool, wave progression, placement and
// conversion rules. It drives the world but talks to the UI only through
// optional hooks, so it runs headlessly in tests with no changes.
import { tick } from "../core/World.js";
import { makeUnit, makeMonster, applyVariant } from "../core/Entity.js";
import { inPlacementZone, occupied } from "../core/grid.js";
import { N } from "../config.js";
import { rand } from "../core/util.js";

export function createRun(world, hooks = {}) {
  const ui = {
    telegraph: hooks.telegraph || (() => {}),
    banner: hooks.banner || (() => {}),
    refresh: hooks.refresh || (() => {}),
  };

  const run = {
    world,
    pool: [],

    reset() {
      Object.assign(world, {
        units: [], mons: [], projs: [], floats: [], beams: [],
        throneHp: world.defs.run.throneHp, waveIdx: 0, phase: "place", t: 0,
      });
      run.pool = [...world.defs.run.startingRoster];
      world.log("Muster your line. The horde gathers to the north.");
      ui.telegraph(world.defs.waves[0].tele);
      ui.refresh();
    },

    // returns { ok, msg }
    placeUnit(baseKey, variantKey, tx, ty) {
      if (world.phase !== "place") return { ok: false, msg: "Battle is under way." };
      if (!run.pool.includes(baseKey)) return { ok: false, msg: "None left to place." };
      if (!inPlacementZone(tx, ty)) return { ok: false, msg: "Place within your own half." };
      if (occupied(world, tx, ty)) return { ok: false, msg: "Tile taken." };
      world.units.push(makeUnit(world.defs, baseKey, variantKey, tx, ty));
      run.pool.splice(run.pool.indexOf(baseKey), 1);
      ui.refresh();
      return { ok: true };
    },

    convert(unit, variantKey) {
      if (world.phase !== "place") return { ok: false, msg: "Convert only before battle." };
      applyVariant(world.defs, unit, variantKey);
      world.log(`${unit.name} retrained \u2192 ${world.defs.variants[unit.baseKey][variantKey].label}.`);
      ui.refresh();
      return { ok: true };
    },

    start() {
      if (world.phase !== "place") return { ok: false };
      if (world.units.filter((u) => !u.dead).length === 0)
        return { ok: false, msg: "Muster at least one defender." };
      world.phase = "battle";
      spawnWave(world, world.waveIdx);
      world.log(`\u2014 Wave ${world.waveIdx + 1} \u2014`, "good");
      ui.telegraph(world.defs.waves[world.waveIdx].tele);
      ui.refresh();
      return { ok: true };
    },

    // Call every frame. Steps the sim and handles resolution.
    update(dt) {
      const result = tick(world, dt);
      if (result) resolve(result);
    },
  };

  function resolve(result) {
    if (result === "lost") {
      world.phase = "lost";
      world.log("The kingdom is overrun.", "big");
      ui.banner("lost");
      return;
    }
    if (result === "won") {
      world.phase = "won";
      world.log("Final wave cleared. Victory.", "good");
      ui.banner("won");
      return;
    }
    // cleared: heal survivors, advance, back to placement
    world.waveIdx++;
    world.phase = "place";
    const heal = world.defs.run.healBetweenWaves;
    for (const u of world.units) {
      if (u.dead) continue;
      u.hp = Math.min(u.maxHp, u.hp + heal);
      u.shield = 0; u.stun = 0; u.slow = 0;
      if (u.y < N - 4) u.y = N - 3;
    }
    world.mons = []; world.projs = []; world.beams = []; world.floats = [];
    world.log("Wave cleared \u2014 survivors mend. Reposition, then advance.", "good");
    ui.telegraph(`Wave cleared. Survivors recover ${heal} HP. Reposition, then sound the charge.`);
    ui.refresh();
  }

  return run;
}

function spawnWave(world, i) {
  let n = 0;
  for (const [key, count] of world.defs.waves[i].spawn) {
    for (let k = 0; k < count; k++) {
      const x = Math.min(N - 0.5, 1 + (n % 6) * 1.1 + rand(0, 0.4));
      const y = 0.4 + Math.floor(n / 6) * 0.7;
      world.mons.push(makeMonster(world.defs, key, x, y));
      n++;
    }
  }
}
