// MODO DE PRUEBA TEMPORAL (Giovani, 2026-12-09): con «-1» en la tirada VI (Habitantes), la cámara muestra
// TODOS los resultados de la Tabla D a la vez, cada uno con sus derivadas ya tiradas, para revisar cómo se ven.
// Para quitarlo: borrar este archivo, su import en js/main.js, su línea en sw.js y el bloque «MODO DE PRUEBA» de css/app.css.
// No toca chamber.js: envuelve algunos métodos de ChamberView y, sin el «-1», todo sigue igual.
import { ChamberView } from "./chamber.js";
import { h } from "./util.js";
import { lang } from "./i18n.js";

const FLAG = "-1";
const P = ChamberView.prototype;
const orig = {};
for (const k of ["setRoll", "section", "manifest", "beastTab", "rollBox", "rollStrip", "render", "tally"]) orig[k] = P[k];

const on = (v) => !!v.d.allInhab;
const es = () => lang() === "es";

/** Los resultados distintos de la Tabla D, en orden: «6 · *1d4+1 Hydras», «7–12 · *Hydra»… */
function rowsOf(t) {
  const out = [];
  for (let n = 1; n <= 100; n++) {
    const raw = t.entry("D", n).result;
    const last = out[out.length - 1];
    if (last && last.raw === raw) { last.to = n; continue; }
    out.push({ from: n, to: n, raw, name: t.name("D", n), page: t.page("D", n) });
  }
  return out;
}

/** Pinta algo como si Habitantes hubiera sacado «v». Las derivadas de cada resultado se tiran una vez y se guardan. */
P.withInhab = function (v, fn) {
  const real = this.d, cache = real.allInhab.typed;
  const base = Object.fromEntries(Object.entries(real.typed).filter(([k]) => !k.startsWith("inhabitant.") || k.startsWith("inhabitant.state.")));
  this.d = { ...real, allInhab: null, rolls: { ...real.rolls, inhabitant: v }, typed: { ...base, ...(cache[v] ?? {}) }, buffers: { ...real.buffers }, noAuto: [] };
  try {
    if (!cache[v]) {
      this.autoRoll();
      cache[v] = Object.fromEntries(Object.entries(this.d.typed).filter(([k]) => k.startsWith("inhabitant.") && !k.startsWith("inhabitant.state.")));
      this.dbgDirty = true;
    }
    return fn();
  } finally { this.d = real; }
};

P.setRoll = function (id, raw) {
  if (id === "inhabitant" && String(raw).trim() === FLAG) {
    orig.setRoll.call(this, id, "1");
    this.d.buffers.inhabitant = FLAG;
    this.d.allInhab = { typed: {} };
    this.save();
    return;
  }
  const res = orig.setRoll.call(this, id, raw);
  if (this.d.allInhab) {
    if (id === "inhabitant" || this.d.rolls.inhabitant == null) delete this.d.allInhab;
    else this.d.allInhab.typed = {};
    this.save();
  }
  return res;
};

P.render = function () {
  let html = orig.render.call(this);
  if (!on(this)) return html;
  if (this.dbgDirty) { this.dbgDirty = false; this.save(); }
  const n = rowsOf(this.t).length;
  const banner = `<p class="dbg-banner" role="note"><b>${es() ? "MODO DE PRUEBA" : "TEST MODE"}</b> · ${h(es()
    ? `Habitantes = −1: se ven los ${n} resultados de la Tabla D a la vez. Escribe otro número en la tirada VI para volver.`
    : `Inhabitants = −1: all ${n} results of Table D at once. Type another number in roll VI to go back.`)}</p>`;
  return html.replace('<div class="chamber', '<div class="dbg-on chamber').replace('<div class="chamber-body">', `<div class="chamber-body">${banner}`);
};

/** Preparación: todos los resultados en el mismo recuadro de Habitantes, como si hubieran salido juntos en una tirada normal. */
P.section = function (id, n, der, kids) {
  if (id !== "inhabitant" || !on(this)) return orig.section.call(this, id, n, der, kids);
  const parse = (html) => { const tpl = document.createElement("template"); tpl.innerHTML = html.trim(); return tpl.content.firstElementChild; };
  const secs = rowsOf(this.t).map((r) => parse(this.withInhab(r.from, () => orig.section.call(this, id, n, der, this.children()))));
  const first = secs[0];
  const rows = secs.map((s) => s.querySelector(".derived")?.innerHTML ?? s.querySelector(".roll-result")?.innerHTML ?? "").join("");
  let box = first.querySelector(".derived");
  if (!box) { box = document.createElement("div"); box.className = "derived"; first.appendChild(box); }
  box.innerHTML = rows;
  return first.outerHTML;
};

/** La sala y el Bestiario: una tarjeta de Habitantes por resultado. */
P.manifest = function (der, ids) {
  const out = orig.manifest.call(this, der, ids);
  if (!on(this) || !ids.includes("inhabitant")) return out;
  const at = out.findIndex((g) => g.id === "inhabitant");
  const items = rowsOf(this.t).flatMap((r) => {
    const g = this.withInhab(r.from, () => orig.manifest.call(this, der, ["inhabitant"]))[0];
    const its = g?.items ?? [{ name: r.name, page: r.page, kind: "head" }];
    for (const it of its) it.dbgV = r.from;
    return its;
  });
  const groups = [{ id: "inhabitant", title: out[at]?.title ?? "", items }];
  const keep = out.filter((g) => g.id !== "inhabitant");
  keep.splice(at < 0 ? keep.length : at, 0, ...groups);
  return keep;
};

P.beastTab = function (list, drops = []) {
  if (!on(this)) return orig.beastTab.call(this, list, drops);
  const lis = list.map((it) => {
    const one = () => orig.beastTab.call(this, [it], drops).replace(/^<ul class="beast-grid">|<\/ul>$/g, "");
    return it.dbgV != null ? this.withInhab(it.dbgV, one) : one();
  });
  return `<ul class="beast-grid">${lis.join("")}</ul>`;
};

P.tally = function (id, der, kids) {
  if (id === "inhabitant" && on(this)) return [es() ? `Todos (${rowsOf(this.t).length}, prueba)` : `All (${rowsOf(this.t).length}, test)`];
  return orig.tally.call(this, id, der, kids);
};

P.rollBox = function (id, der, skip, fixed) {
  const html = orig.rollBox.call(this, id, der, skip, fixed);
  if (id !== "inhabitant" || !on(this)) return html;
  return html.replace(/ is-invalid/g, "").replace('aria-invalid="true"', "").replace(/>1–100</, `>${es() ? "todos" : "all"}<`);
};

P.rollStrip = function (ids, enter) {
  if (!on(this)) return orig.rollStrip.call(this, ids, enter);
  const real = this.d;
  this.d = { ...real, rolls: { ...real.rolls, inhabitant: FLAG } };
  try { return orig.rollStrip.call(this, ids, enter); } finally { this.d = real; }
};
