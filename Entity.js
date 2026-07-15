// src/core/Entity.js
// The composition bet, made literal. There is no `class Knight`. A unit is a
// base template, optionally overlaid with a variant, plus mutable live state.
// Nothing here knows what a "knight" or a "dragon" is — it only spreads fields.

let UID = 1;
export const resetIds = () => { UID = 1; };

export function makeUnit(defs, baseKey, variantKey, tx, ty) {
  const base = defs.bases[baseKey];
  const e = {
    id: UID++, team: "kingdom", baseKey, variantKey: variantKey || null,
    ...structuredClone(base),
    x: tx + 0.5, y: ty + 0.5,
    hp: base.hp, maxHp: base.hp, shield: 0,
    cd: 0, busy: 0, stun: 0, slow: 0, flash: 0,
    target: null, forced: null, dead: false, deadT: 0, scale: 1,
  };
  if (variantKey) applyVariant(defs, e, variantKey);
  return e;
}

// Swap a unit's CLASS layer while keeping its identity. This is "conversion":
// the variant (role + overrides) changes; base and any earned state persist.
export function applyVariant(defs, e, variantKey) {
  const v = defs.variants[e.baseKey]?.[variantKey];
  if (!v) return e;
  const base = defs.bases[e.baseKey];
  e.variantKey = variantKey;
  e.role = v.role;
  e.maxHp = v.hp ?? base.hp;
  e.hp = Math.min(e.hp || e.maxHp, e.maxHp);
  if (!e.hp) e.hp = e.maxHp;
  e.speed = v.speed ?? base.speed;
  e.dmg = v.dmg ?? base.dmg;
  e.atkCd = v.atkCd ?? base.atkCd;
  return e;
}

export function makeMonster(defs, key, x, y) {
  const m = defs.monsters[key];
  return {
    id: UID++, team: "horde", monKey: key,
    ...structuredClone(m),
    x, y, hp: m.hp, maxHp: m.hp, shield: 0,
    cd: 0, busy: 0, stun: 0, slow: 0, flash: 0,
    target: null, forced: null, dead: false, deadT: 0, scale: 1, fromSplit: false,
  };
}
