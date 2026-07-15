// src/ui/input.js — canvas pointer handling. Translates pixels to tiles and
// calls run methods; never touches simulation state directly.
import { TILE } from "../config.js";

export function attachInput(canvas, world, defs, run, view, controls) {
  const toTile = (ev) => {
    const r = canvas.getBoundingClientRect();
    const x = ((ev.clientX - r.left) / r.width) * canvas.width;
    const y = ((ev.clientY - r.top) / r.height) * canvas.height;
    return { tx: Math.floor(x / TILE), ty: Math.floor(y / TILE), fx: x / TILE, fy: y / TILE };
  };

  canvas.addEventListener("mousemove", (ev) => { view.hover = toTile(ev); });
  canvas.addEventListener("mouseleave", () => { view.hover = null; });

  canvas.addEventListener("click", (ev) => {
    if (world.phase !== "place") return;
    const { tx, ty, fx, fy } = toTile(ev);

    // Click a placed Knight (with nothing selected) to convert its variant.
    const knight = world.units.find(
      (u) => u.baseKey === "knight" && !u.dead && Math.hypot(u.x - fx, u.y - fy) < 0.5
    );
    if (knight && !view.sel) {
      view.editing = knight;
      view.selVariant = knight.variantKey;
      document.getElementById("vrow").style.display = "flex";
      controls.setEditing();
      return;
    }

    if (!view.sel) return;
    const variant = view.sel === "knight" ? view.selVariant : null;
    const res = run.placeUnit(view.sel, variant, tx, ty);
    if (!res.ok) { if (res.msg) controls.log(res.msg); return; }
    if (!run.pool.includes(view.sel)) view.sel = null;
    view.editing = null;
    document.getElementById("vrow").style.display = view.sel === "knight" ? "flex" : "none";
    controls.refresh();
  });
}
