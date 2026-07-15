// src/data/index.js
// The single place the game reads its definitions. In the browser we fetch the
// JSON files; a headless harness (see test/) reads the same files with fs. Either
// way the rest of the engine receives a plain `defs` object and never does IO.

const FILES = ["bases", "variants", "monsters", "waves", "run"];

export async function loadData(base = "src/data") {
  const parts = await Promise.all(
    FILES.map((f) =>
      fetch(`${base}/${f}.json`).then((r) => {
        if (!r.ok) throw new Error(`Failed to load ${f}.json (${r.status})`);
        return r.json();
      })
    )
  );
  const defs = Object.fromEntries(FILES.map((f, i) => [f, parts[i]]));
  return deepFreeze(defs);
}

export function deepFreeze(o) {
  for (const k of Object.keys(o)) {
    if (o[k] && typeof o[k] === "object") deepFreeze(o[k]);
  }
  return Object.freeze(o);
}
