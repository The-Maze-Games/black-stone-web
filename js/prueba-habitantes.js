// MODO DE PRUEBA TEMPORAL (Giovani, 2026-12-09): en la tirada VI (Habitantes), «-1» muestra a la vez todos los resultados
// de la Tabla D menos las piezas, «-2» solo las piezas negras y «-3» solo las rojas, cada uno con sus derivadas ya tiradas.
// Para quitarlo: borrar este archivo, su import en js/main.js, su línea en sw.js y el bloque «MODO DE PRUEBA» de css/app.css.
// No toca chamber.js: envuelve algunos métodos de ChamberView y, sin el «-1», todo sigue igual.
import { ChamberView } from "./chamber.js";
import { h } from "./util.js";
import { lang } from "./i18n.js";

const MODES = { "-1": "others", "-2": "black", "-3": "red" };
/** Pieza del ajedrez y su color: «Moon Giant (Black Rook)», «Red Pawn plus …», «The Red King & The Red Queen». */
// Los Hitmen son del bando negro y los Mazeknights del rojo, también los Rookie que salen solos (Giovani, 2026-12-09).
const pieceOf = (raw) => /\b(Black|Red) (King|Queen|Rook|Bishop|Horse|Pawn)\b/.exec(raw)?.[1].toLowerCase()
  ?? (/hitm/i.test(raw) ? "black" : /mazekn/i.test(raw) ? "red" : null);
const P = ChamberView.prototype;
const orig = {};
for (const k of ["setRoll", "section", "manifest", "beastTab", "rollBox", "rollStrip", "render", "tally"]) orig[k] = P[k];

const on = (v) => !!v.d.allInhab;
const es = () => lang() === "es";

/** Los resultados distintos de la Tabla D del modo elegido, en orden. */
function rowsOf(t, mode) {
  const out = [];
  for (let n = 1; n <= 100; n++) {
    const raw = t.entry("D", n).result;
    const last = out[out.length - 1];
    if (last && last.raw === raw) { last.to = n; continue; }
    out.push({ from: n, to: n, raw, name: t.name("D", n), page: t.page("D", n) });
  }
  return out.filter((r) => (!mode || mode === "others" ? !pieceOf(r.raw) : pieceOf(r.raw) === mode));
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
  const mode = id === "inhabitant" ? MODES[String(raw).trim()] : null;
  if (mode) {
    orig.setRoll.call(this, id, "1");
    this.d.buffers.inhabitant = String(raw).trim();
    this.d.allInhab = { mode, typed: {} };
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
  const n = rowsOf(this.t, this.d.allInhab.mode).length;
  const what = { others: ["−1: todos menos las piezas, Hitmen y Mazeknights", "−1: all but the pieces, Hitmen and Mazeknights"], black: ["−2: piezas negras y Hitmen", "−2: black pieces and Hitmen"], red: ["−3: piezas rojas y Mazeknights", "−3: red pieces and Mazeknights"] }[this.d.allInhab.mode];
  const banner = `<p class="dbg-banner" role="note"><b>${es() ? "MODO DE PRUEBA" : "TEST MODE"}</b> · ${h(es()
    ? `Habitantes ${what[0]} (${n} resultados de la Tabla D a la vez). −1, −2 y −3 cambian de grupo; otro número vuelve a lo normal.`
    : `Inhabitants ${what[1]} (${n} results of Table D at once). −1, −2 and −3 switch group; any other number goes back.`)}</p>`;
  return html.replace('<div class="chamber', '<div class="dbg-on chamber').replace('<div class="chamber-body">', `<div class="chamber-body">${banner}`);
};

/** Preparación: todos los resultados en el mismo recuadro de Habitantes, como si hubieran salido juntos en una tirada normal. */
P.section = function (id, n, der, kids) {
  if (id !== "inhabitant" || !on(this)) return orig.section.call(this, id, n, der, kids);
  const parse = (html) => { const tpl = document.createElement("template"); tpl.innerHTML = html.trim(); return tpl.content.firstElementChild; };
  const secs = rowsOf(this.t, this.d.allInhab.mode).map((r) => parse(this.withInhab(r.from, () => orig.section.call(this, id, n, der, this.children()))));
  const first = secs[0];
  let box = first.querySelector(".derived");
  if (!box) { box = document.createElement("div"); box.className = "derived"; first.appendChild(box); }
  // Lo que trae la propia cámara (Tabla 3.5, su habitante propio) no depende de la tirada VI: sale una sola vez.
  const sig = (row) => row.dataset.key ?? row.querySelector(".derived-label")?.textContent.replace(/\s+/g, " ").trim();
  const base = parse(this.withInhab(null, () => orig.section.call(this, id, n, der, this.children())));
  const own = new Set([...(base?.querySelector(".derived")?.children ?? [])].map(sig).filter(Boolean));
  box.innerHTML = secs.map((s, i) => {
    const d = s.querySelector(".derived");
    if (!d) return s.querySelector(".roll-result")?.innerHTML ?? "";
    if (i > 0) for (const row of [...d.children]) if (own.has(sig(row)) || row.dataset.key?.startsWith("chamber.")) row.remove();
    return d.innerHTML;
  }).join("");
  // Lo que se repite va en una sola fila con la cantidad sumada (Giovani): no las cabezas, fases ni bestias de cada resultado.
  const seen = new Map();
  for (const row of [...box.children]) {
    const key = row.dataset.key;
    const val = row.querySelector(".derived-value");
    if (!row.classList.contains("is-count") || !val || !/^\d+$/.test(val.textContent.trim()) || (key && !/^inhabitant\.\d+$/.test(key))) continue;
    const name = row.querySelector(".derived-label")?.textContent.replace(/\s+/g, " ").trim();
    const prev = seen.get(name);
    if (!prev) { seen.set(name, val); continue; }
    prev.textContent = String(+prev.textContent + +val.textContent);
    row.remove();
  }
  return first.outerHTML;
};

/** La sala y el Bestiario: una tarjeta de Habitantes por resultado. */
P.manifest = function (der, ids) {
  const out = orig.manifest.call(this, der, ids);
  if (!on(this) || !ids.includes("inhabitant")) return out;
  const at = out.findIndex((g) => g.id === "inhabitant");
  const own = new Set((this.withInhab(null, () => orig.manifest.call(this, der, ["inhabitant"]))[0]?.items ?? []).map((it) => it.name));
  const items = rowsOf(this.t, this.d.allInhab.mode).flatMap((r, i) => {
    const g = this.withInhab(r.from, () => orig.manifest.call(this, der, ["inhabitant"]))[0];
    const its = (g?.items ?? [{ name: r.name, page: r.page, kind: "head" }]).filter((it) => i === 0 || !own.has(it.name));
    for (const it of its) it.dbgV = r.from;
    return its;
  });
  // Lo que se repite, una sola vez con la cantidad sumada.
  const stacked = [];
  for (const it of items) {
    const prev = typeof it.qty === "number" && stacked.find((x) => x.name === it.name && typeof x.qty === "number");
    if (prev) prev.qty += it.qty; else stacked.push(it);
  }
  const groups = [{ id: "inhabitant", title: out[at]?.title ?? "", items: stacked }];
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
  if (id === "inhabitant" && on(this)) return [es() ? `Todos (${rowsOf(this.t, this.d.allInhab.mode).length}, prueba)` : `All (${rowsOf(this.t, this.d.allInhab.mode).length}, test)`];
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
  this.d = { ...real, rolls: { ...real.rolls, inhabitant: real.buffers.inhabitant } };
  try { return orig.rollStrip.call(this, ids, enter); } finally { this.d = real; }
};
