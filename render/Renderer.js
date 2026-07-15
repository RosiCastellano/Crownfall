// src/render/Renderer.js
// The only place that knows about pixels. Reads world state + a small `view`
// object (placement ghost, hover, toggles) and paints. Pure output: it never
// mutates game state.
import { N, TILE, THRONE } from "../config.js";
import { inPlacementZone } from "../core/grid.js";

const VARIANT_RING = { lancer: "#7a2a24", paladin: "#b8892b", dragoon: "#4a6b3a" };

export function createRenderer(canvas, world, defs, view) {
  const ctx = canvas.getContext("2d");

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBoard();
    if (world.phase === "place") drawPlacementZone();
    drawGrid();
    drawThrone();
    if (view.showLines) drawTargetLines();
    drawBeams();
    for (const m of world.mons) drawEntity(m, false);
    for (const u of world.units) drawEntity(u, true);
    drawProjectiles();
    drawGhost();
    drawFloats();
  }

  function drawBoard() {
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? "#e9ddc2" : "#d8c7a0";
        ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
      }
    const g = ctx.createLinearGradient(0, 0, 0, 2 * TILE);
    g.addColorStop(0, "rgba(74,107,58,.5)");
    g.addColorStop(1, "rgba(74,107,58,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, 2 * TILE);
  }

  function drawPlacementZone() {
    ctx.fillStyle = "rgba(184,137,43,.14)";
    ctx.fillRect(0, 4 * TILE, N * TILE, 4 * TILE);
    ctx.strokeStyle = "rgba(184,137,43,.5)";
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(1, 4 * TILE, N * TILE - 2, 4 * TILE - 1);
    ctx.setLineDash([]);
  }

  function drawGrid() {
    ctx.strokeStyle = "rgba(60,50,35,.25)";
    for (let i = 0; i <= N; i++) {
      ctx.beginPath(); ctx.moveTo(i * TILE, 0); ctx.lineTo(i * TILE, N * TILE); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * TILE); ctx.lineTo(N * TILE, i * TILE); ctx.stroke();
    }
  }

  function drawThrone() {
    const x = THRONE.x * TILE, y = THRONE.y * TILE;
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = "#c99a3a"; ctx.strokeStyle = "#5b4f3f"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#3a2f1f"; ctx.font = "30px Georgia";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("\u2654", 0, 2);
    const p = Math.max(0, world.throneHp / defs.run.throneHp);
    ctx.strokeStyle = p > 0.3 ? "#2f7d3f" : "#7a2a24"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 33, -Math.PI / 2, -Math.PI / 2 + p * 7.0); ctx.stroke();
    ctx.restore();
    ctx.textAlign = "start"; ctx.textBaseline = "alphabetic";
  }

  function drawTargetLines() {
    ctx.strokeStyle = "rgba(90,70,40,.35)"; ctx.lineWidth = 1;
    for (const e of [...world.units, ...world.mons]) {
      if (e.dead || !e.target || e.target.dead) continue;
      ctx.beginPath();
      ctx.moveTo(e.x * TILE, e.y * TILE);
      ctx.lineTo(e.target.x * TILE, e.target.y * TILE);
      ctx.stroke();
    }
  }

  function drawBeams() {
    for (const b of world.beams) {
      ctx.strokeStyle = b.col; ctx.lineWidth = 3; ctx.globalAlpha = b.life * 4;
      ctx.beginPath(); ctx.moveTo(b.ax * TILE, b.ay * TILE); ctx.lineTo(b.bx * TILE, b.by * TILE);
      ctx.stroke(); ctx.globalAlpha = 1; ctx.lineWidth = 1;
    }
  }

  function drawProjectiles() {
    for (const p of world.projs) {
      ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.arc(p.x * TILE, p.y * TILE, 6, 0, 7); ctx.fill();
      ctx.globalAlpha = 0.4;
      ctx.beginPath(); ctx.arc(p.x * TILE, p.y * TILE, 11, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function drawFloats() {
    for (const f of world.floats) {
      ctx.globalAlpha = Math.min(1, f.life * 2);
      ctx.fillStyle = f.col; ctx.font = "bold 20px Georgia"; ctx.textAlign = "center";
      ctx.fillText(f.txt, f.x * TILE, f.y * TILE);
      ctx.globalAlpha = 1;
    }
    ctx.textAlign = "start";
  }

  function drawGhost() {
    const { sel, hover, selVariant } = view;
    if (world.phase !== "place" || !sel || !hover) return;
    if (!inPlacementZone(hover.tx, hover.ty)) return;
    const b = defs.bases[sel];
    ctx.globalAlpha = 0.5;
    disc((hover.tx + 0.5) * TILE, (hover.ty + 0.5) * TILE, b.glyph, true, 1, 0,
      sel === "knight" ? selVariant : null);
    ctx.globalAlpha = 1;
  }

  function drawEntity(e, friendly) {
    const s = e.scale || 1;
    ctx.globalAlpha = e.dead ? Math.max(0, 1 - (e.deadT || 0) / 0.4) : 1;
    disc(e.x * TILE, e.y * TILE, friendly ? e.glyph : e.letter, friendly, s, e.flash, e.variantKey);
    const w = 30 * s, hp = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = "rgba(30,24,18,.55)"; ctx.fillRect(e.x * TILE - w / 2, e.y * TILE - 22 * s, w, 4);
    ctx.fillStyle = friendly ? "#2f7d3f" : "#7a2a24";
    ctx.fillRect(e.x * TILE - w / 2, e.y * TILE - 22 * s, w * hp, 4);
    if (e.shield > 0) {
      ctx.fillStyle = "#e0b24e";
      ctx.fillRect(e.x * TILE - w / 2, e.y * TILE - 25 * s, w * Math.min(1, e.shield / 90), 3);
    }
    if (e.stun > 0) {
      ctx.strokeStyle = "#e0b24e"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(e.x * TILE, e.y * TILE, 19 * s, 0, 7); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function disc(px, py, glyph, friendly, s, flash, variant) {
    ctx.beginPath(); ctx.arc(px, py, 17 * s, 0, 7);
    if (friendly) {
      ctx.fillStyle = flash > 0 ? "#fff" : "#efe4c8"; ctx.fill();
      ctx.lineWidth = variant ? 3 : 2;
      ctx.strokeStyle = variant ? VARIANT_RING[variant] : "#3a2f1f"; ctx.stroke();
      ctx.fillStyle = "#26201a";
    } else {
      ctx.fillStyle = flash > 0 ? "#fff" : "#4a6b3a"; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = "#2c3d22"; ctx.stroke();
      ctx.fillStyle = "#e8dcc0";
    }
    ctx.font = `${friendly ? 22 : 16 * s}px Georgia`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(glyph, px, py + 1);
    ctx.textAlign = "start"; ctx.textBaseline = "alphabetic";
  }

  return { draw };
}
