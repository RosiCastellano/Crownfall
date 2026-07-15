// src/main.js — composition root. Loads data, builds the world, wires render +
// UI, and runs the frame loop. This is the only file that reaches into the DOM
// to find elements; everything below it receives what it needs.
import { loadData } from "./data/index.js";
import { CANVAS } from "./config.js";
import { createWorld } from "./core/World.js";
import { createRun } from "./meta/Run.js";
import { createRenderer } from "./render/Renderer.js";
import { createControls } from "./ui/Controls.js";
import { attachInput } from "./ui/input.js";

const $ = (id) => document.getElementById(id);

const defs = await loadData();

const canvas = $("cv");
canvas.width = canvas.height = CANVAS;

// Shared view state (placement ghost, hover, toggles) read by renderer + UI.
const view = { sel: null, selVariant: "lancer", hover: null, editing: null, showLines: false };

const world = createWorld(defs, { log: (m, c) => controls.log(m, c) });

// Run needs UI hooks; UI needs run. Create run first with lazy hooks.
let controls;
const run = createRun(world, {
  telegraph: (t) => controls.telegraph(t),
  banner: (k) => controls.banner(k),
  refresh: () => controls.refresh(),
});

controls = createControls(
  {
    tray: $("tray"), vrow: $("vrow"), log: $("log"),
    throneEl: $("throne"), waveEl: $("wn"), hint: $("phase-hint"),
    startBtn: $("start"), tele: $("tele"),
    banner: $("banner"), bannerT: $("bt"), bannerD: $("bd"), bannerBtn: $("bbtn"),
    linesToggle: $("lines"),
  },
  world, defs, run, view
);

$("reset").addEventListener("click", () => run.reset());

const renderer = createRenderer(canvas, world, defs, view);
attachInput(canvas, world, defs, run, view, controls);

run.reset();

let last = performance.now();
function frame(now) {
  let dt = (now - last) / 1000;
  last = now;
  dt = Math.min(dt, 0.05); // clamp long frames (tab switch)
  run.update(dt);
  renderer.draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
