# Living Chess

A real-time chess-**defense** auto-battler. You muster a small line of chess
pieces, position them on an 8×8 board, then watch them hold — in real time —
against escalating waves of monsters marching on your throne. Between waves you
reposition survivors and retrain unit *classes*. If the throne falls, the run ends.

This repository is a **vertical slice**: one full battle loop, built to answer a
single question before any meta systems get written — *does real-time combat on
an 8×8 board read clearly enough to be fun?*

---

## Run it

The game uses native ES modules and fetches its data as JSON, so it needs to be
served over HTTP (opening `index.html` from disk won't work — browsers block
module + fetch access over `file://`).

```bash
# any static server works; two zero-install options:
python3 -m http.server 8080      # then open http://localhost:8080
npx serve                        # then open the printed URL
```

Run the headless test suite (no browser needed):

```bash
npm test        # or: node test/smoke.mjs
```

---

## The one idea the whole codebase is built around

**Composition, not inheritance.** There is no `class Knight` and no `class
Dragon` anywhere. A unit is assembled at runtime from three data layers:

```
   base template   +   variant (class)   +   a named behavior
   (bases.json)        (variants.json)       (behaviors/)
```

A *Lancer* is `bases.knight` overlaid with `variants.knight.lancer`, wired to the
`charge` behavior. A *Paladin* is the same base with a different overlay and the
`tank` behavior. This is how six chess pieces yield 18–30 distinct units without
a class explosion — and why **adding a new unit is usually one data entry plus one
behavior function**, touching zero engine code.

The engine never names a piece. It only reads fields off `defs` and looks up a
behavior by string. That single discipline is what keeps a 30-unit roster
balanceable and what makes the data files the real "design surface".

---

## Architecture

The codebase is split so that the **simulation is completely decoupled from
rendering**. Everything in `core/`, `behaviors/`, `meta/`, and `data/` is
DOM-free and runs under Node — which is exactly why `test/smoke.mjs` can play
full battles headlessly. Only `render/` and `ui/` touch the browser.

```
living-chess/
├─ index.html                 UI markup + styling; loads src/main.js as a module
├─ package.json               dev server + test scripts
├─ src/
│  ├─ main.js                 composition root: load data, wire modules, run loop
│  ├─ config.js               board geometry (grid size, tile, throne)
│  │
│  ├─ data/                   ← the game is authored here, not in code
│  │  ├─ bases.json           the 6 chess pieces (role families)
│  │  ├─ variants.json        class overlays: Lancer / Paladin / Dragoon …
│  │  ├─ monsters.json        bestiary: stats + tag (undead/beast) + behavior
│  │  ├─ waves.json           encounter script + telegraph copy
│  │  ├─ run.json             starting muster, throne HP, between-wave heal
│  │  └─ index.js             the ONLY IO module (browser fetch; freezes defs)
│  │
│  ├─ core/                   the engine — knows nothing about "chess" or "dragons"
│  │  ├─ Entity.js            composition factory: base + variant + live state
│  │  ├─ World.js             state container + the simulation tick()
│  │  ├─ combat.js            damage, death, death-triggered splits
│  │  ├─ movement.js          stepping, crowd separation, target selection
│  │  ├─ grid.js              tile coords + placement zone
│  │  └─ util.js              distance / clamp / rand
│  │
│  ├─ behaviors/              role → AI. THE dispatch table (data-driven core)
│  │  ├─ index.js             role-string → update(world, e, dt)
│  │  ├─ shared.js            fragments: approach, strike, march-on-throne…
│  │  ├─ kingdom.js           melee · charge · tank · leap · heal · bolt · control
│  │  └─ horde.js             swarm · splitter · brute · flanker
│  │
│  ├─ meta/
│  │  └─ Run.js               waves, muster pool, placement + conversion rules
│  │                          (UI-agnostic: talks to the UI only through hooks)
│  │
│  ├─ render/
│  │  └─ Renderer.js          all canvas drawing; reads state, mutates nothing
│  │
│  └─ ui/
│     ├─ Controls.js          muster tray, variant buttons, log, HUD, banner
│     └─ input.js             canvas clicks/hover → placement & conversion
│
└─ test/
   └─ smoke.mjs               plays full battles with no DOM (proves decoupling)
```

### Dependency direction

```
        data ─────────────┐
                          ▼
 config → core → behaviors → meta ──► main ◄── render
                                         ▲        ▲
                                         └── ui ──┘
```

Nothing in `core`/`behaviors` imports up toward `meta`, `ui`, or `render`; state
flows down and results bubble back as plain return values (`tick()` returns
`'cleared' | 'won' | 'lost'`). That's what makes the sim testable in isolation.

---

## Each monster is a lesson

Enemies aren't stat blocks; each one punishes a different comfortable strategy,
so the player learns to read fights and rebuild:

| Monster  | Behavior   | The lesson it teaches                              |
|----------|------------|---------------------------------------------------|
| Skeleton | `swarm`    | numbers punish single-target teams                |
| Slime    | `splitter` | splits on death — overkill is wasted              |
| Wolf     | `flanker`  | dives your backline — screen your Bishop          |
| Golem    | `brute`    | slow HP sponge — the target your Knight hunts      |

Because monsters carry a `tag` (`undead` / `beast`), the same field is what a
future counter-synergy (Holy Order → +vs undead) would read.

---

## What this slice deliberately does *not* have yet

These belong in `meta/` and are intentionally omitted until the battle proves
itself worth building on:

- **Economy / shop** — gold, recruiting, buying between rounds.
- **Core-vs-Class upgrades** — the split where "experience" upgrades transfer on
  conversion and "class" upgrades burn. The variant system is already the branch
  this hangs off.
- **Synergies** — Royal Court, Holy Order, Dragon Slayer, etc. The data hooks
  (`family`, `tag`) exist; the trigger/effect layer does not.

## Known finding from the test harness

`npm test` currently reports **12/12 wins with the throne untouched**. That's not
a pass so much as a *balance signal*: the default full-roster placement trivially
beats three waves, i.e. there's no tension yet. The headless harness is the right
place to tune this — sweep wave sizes and roster until win-rate lands somewhere
interesting, before spending art on it.

---

## License

MIT.
