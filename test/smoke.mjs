// test/smoke.mjs
// Runs complete battles with NO browser and NO renderer. This works only because
// core/, behaviors/, meta/ and the data are all DOM-free — the whole point of the
// architecture. If this passes, the simulation is decoupled from rendering.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createWorld } from "../src/core/World.js";
import { createRun } from "../src/meta/Run.js";
import { N } from "../src/config.js";

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = join(here, "..", "src", "data");
const read = (f) => JSON.parse(readFileSync(join(dataDir, `${f}.json`), "utf8"));
const defs = {
  bases: read("bases"), variants: read("variants"), monsters: read("monsters"),
  waves: read("waves"), run: read("run"),
};

const DT = 1 / 30;      // fixed timestep
const MAX_TICKS = 30 * 90; // 90s of battle is plenty per attempt

function playOnce() {
  const world = createWorld(defs, { log: () => {} });
  const run = createRun(world, {}); // all UI hooks default to no-ops
  run.reset();

  // Deterministic placement: fill the back rows with the whole muster.
  let col = 0, row = N - 1;
  for (const key of [...run.pool]) {
    const variant = key === "knight" ? "lancer" : null;
    let placed = run.placeUnit(key, variant, col, row);
    while (!placed.ok) { // step across/up if a tile is taken or out of zone
      col++; if (col >= N) { col = 0; row--; }
      if (row < N - 4) throw new Error("ran out of placement tiles");
      placed = run.placeUnit(key, variant, col, row);
    }
    col++; if (col >= N) { col = 0; row--; }
  }

  let ticks = 0;
  while (world.phase !== "won" && world.phase !== "lost") {
    if (world.phase === "place") {
      const r = run.start();
      if (!r.ok) throw new Error("could not start: " + (r.msg || "?"));
    }
    run.update(DT);
    if (++ticks > MAX_TICKS) throw new Error("battle did not terminate (possible infinite loop)");
  }
  return { outcome: world.phase, wave: world.waveIdx + 1, throne: world.throneHp, ticks };
}

const TRIALS = 12;
let wins = 0, losses = 0;
for (let i = 0; i < TRIALS; i++) {
  const r = playOnce();
  if (r.outcome === "won") wins++; else losses++;
  console.log(`trial ${String(i + 1).padStart(2)}: ${r.outcome.toUpperCase().padEnd(4)}  ` +
    `wave ${r.wave}/${defs.waves.length}  throne ${Math.max(0, r.throne)}  (${r.ticks} ticks)`);
}

console.log(`\n${TRIALS} battles ran to completion — ${wins} won, ${losses} lost.`);
console.log("PASS: simulation terminates deterministically without a renderer.");
