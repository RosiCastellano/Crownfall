// src/ui/Controls.js
// Builds and updates the side panel. Reads run.pool + world; mutates `view`
// and calls into `run` for anything that changes game state.
export function createControls(dom, world, defs, run, view) {
  const { tray, vrow, log: logEl, throneEl, waveEl, hint, startBtn, banner, bannerT, bannerD, bannerBtn, linesToggle } = dom;

  linesToggle.addEventListener("change", () => { view.showLines = linesToggle.checked; });

  vrow.querySelectorAll(".vbtn").forEach((btn) => {
    btn.addEventListener("click", () => {
      view.selVariant = btn.dataset.v;
      syncVariantButtons();
      if (view.editing) run.convert(view.editing, view.selVariant);
    });
  });

  startBtn.addEventListener("click", () => {
    const r = run.start();
    if (!r.ok && r.msg) log(r.msg);
  });
  bannerBtn.addEventListener("click", () => { hideBanner(); run.reset(); });

  function log(msg, cls) {
    const d = document.createElement("div");
    if (cls) d.className = cls;
    d.textContent = msg;
    logEl.prepend(d);
    while (logEl.children.length > 40) logEl.lastChild.remove();
  }

  function syncHud() {
    throneEl.textContent = Math.max(0, world.throneHp);
    waveEl.textContent = `${world.waveIdx + 1} / ${defs.waves.length}`;
  }

  function syncVariantButtons() {
    [...vrow.children].forEach((b) => b.classList.toggle("on", b.dataset.v === view.selVariant));
  }

  function buildTray() {
    tray.innerHTML = "";
    const counts = {};
    run.pool.forEach((k) => (counts[k] = (counts[k] || 0) + 1));
    Object.keys(counts).forEach((k) => {
      const b = defs.bases[k];
      const chip = document.createElement("div");
      chip.className = "chip" + (view.sel === k ? " sel" : "");
      chip.innerHTML =
        `<span class="g">${b.glyph}</span>` +
        `<span class="n">${b.name}${counts[k] > 1 ? " \u00d7" + counts[k] : ""}</span>`;
      chip.addEventListener("click", () => {
        view.sel = view.sel === k ? null : k;
        view.editing = null;
        vrow.style.display = view.sel === "knight" ? "flex" : "none";
        syncVariantButtons();
        buildTray();
      });
      tray.appendChild(chip);
    });
    hint.textContent =
      world.phase !== "place"
        ? "The line is set. Watch it hold — read who dies first, and why."
        : view.sel
        ? `Placing ${defs.bases[view.sel].name}. Click a highlighted tile in your half.`
        : "Pick a piece, then click your half of the board. Click a placed Knight to convert it.";
    startBtn.disabled = world.phase !== "place";
  }

  function refresh() { buildTray(); syncHud(); }

  function telegraph(txt) {
    dom.tele.textContent = txt;
    dom.tele.classList.add("show");
    clearTimeout(telegraph._h);
    telegraph._h = setTimeout(() => dom.tele.classList.remove("show"), 4200);
  }

  function showBanner(kind) {
    if (kind === "lost") {
      bannerT.textContent = "The Throne Falls"; bannerT.style.color = "#c0563a";
      bannerD.textContent = world.throneHp <= 0 ? "The horde reached the king." : "No defenders remain.";
      bannerBtn.textContent = "Begin anew";
    } else {
      bannerT.textContent = "The Realm Holds"; bannerT.style.color = "#e0b24e";
      bannerD.textContent = "Every wave broken against your line. This is the loop that works.";
      bannerBtn.textContent = "Play again";
    }
    banner.classList.add("show");
  }
  function hideBanner() { banner.classList.remove("show"); }

  return { log, refresh, telegraph, banner: showBanner, hideBanner, setEditing() { syncVariantButtons(); } };
}
