// MODO DE PRUEBA TEMPORAL (Giovani, 2026-12-09): en la tirada VI (Habitantes), un número negativo muestra a la vez todos los
// habitantes de una categoría del libro (js/habitantes-orden.js): los resultados de la Tabla D que la traen (con sus derivadas
// ya tiradas, pero sólo las filas de esa categoría) y, después, cada miembro que la Tabla D no trae (con «1»), en el orden del libro.
// Para quitarlo: borrar este archivo, su import en js/main.js, su línea en sw.js y el bloque «MODO DE PRUEBA» de css/app.css.
// No toca chamber.js: envuelve algunos métodos de ChamberView y, sin un número negativo, todo sigue igual.
import { ChamberView, troopLabel } from "./chamber.js";
import { GROUPS, canon, byBook } from "./habitantes-orden.js";
import { h } from "./util.js";
import { lang } from "./i18n.js";

/** Las categorías de prueba (Giovani, 2026-12-09): −1 todo el capítulo de habitantes con hoja de estadísticas, −2 los personajes
 *  de las salas que no están en ese capítulo, y luego cada categoría del libro. Las de una sola criatura van juntas al final. */
const SINGLES = ["builders", "butlers", "imp", "inquisitor", "mirrorfolk", "nothic", "rezzt", "zephyr"];
const CATS = [
  { id: "all", es: "todo el capítulo de habitantes (con hoja de estadísticas)", en: "the whole Inhabitants chapter (with stat block)",
    groups: GROUPS.filter((g) => !g.rooms && g.id !== "legend").map((g) => g.id), statsOnly: true },
  { id: "rooms", es: "personajes de las salas (fuera del capítulo de habitantes)", en: "chamber characters (outside the Inhabitants chapter)", groups: ["rooms"] },
  ...GROUPS.filter((g) => !g.rooms && !SINGLES.includes(g.id)).map((g) => ({ id: g.id, es: g.es, en: g.en, groups: [g.id] })),
  { id: "singles", es: "únicos (Builders, Butlers, Imp, Inquisitor, Mirrorfolk, Nothic, Rezzt Drims, Ten Zephyr)", en: "single creatures", groups: SINGLES },
].map((c, i) => ({ ...c, code: `-${i + 1}` }));
const catOf = (code) => CATS.find((c) => c.code === code);
/** El grupo de un nombre de las tablas («Beasts» son las bestias). */
const groupOf = (raw) => canon(raw)?.group ?? (/\bbeasts?\b/i.test(raw) ? "beasts" : null);
const groupOfRank = (rank) => (rank == null || rank === "" ? null : GROUPS[Math.floor(+rank / 100)]?.id ?? null);
const partsOf = (raw) => String(raw).split(/\s+(?:plus|and|&)\s+|\s+\+\s*/i).map((x) => x.trim()).filter(Boolean);

const P = ChamberView.prototype;
const orig = {};
for (const k of ["setRoll", "section", "manifest", "beastTab", "rollBox", "rollStrip", "render", "tally"]) orig[k] = P[k];

const on = (v) => !!v.d.allInhab && CATS.some((c) => c.id === v.d.allInhab.mode);
const es = () => lang() === "es";
const cur = (v) => CATS.find((c) => c.id === v.d.allInhab.mode);
const mine = (v, rank) => cur(v).groups.includes(groupOfRank(rank));

/** Los resultados distintos de la Tabla D que traen a alguien de la categoría, en orden. */
function rowsOf(t, cat) {
  const out = [];
  for (let n = 1; n <= 100; n++) {
    const raw = t.entry("D", n).result;
    const last = out[out.length - 1];
    if (last && last.raw === raw) { last.to = n; continue; }
    out.push({ from: n, to: n, raw, name: t.name("D", n), page: t.page("D", n) });
  }
  return out.filter((r) => partsOf(r.raw).some((x) => cat.groups.includes(groupOf(x))));
}

/** Los miembros de la categoría, en el orden del libro (en «−1», sólo los que tienen hoja de estadísticas). */
P.dbgMembers = function () {
  const c = cur(this), db = this.db?.creatures ?? [];
  const noStats = (link) => { const x = db.find((y) => y.name === link); return !x || x.stats?.nostats || x.stats?.suggest; };
  return GROUPS.filter((g) => c.groups.includes(g.id)).flatMap((g) => g.members.map((x) => ({ link: x.link, rank: canon(x.link)?.rank ?? null })))
    .filter((x, i, all) => x.rank != null && all.findIndex((y) => y.rank === x.rank) === i && !(c.statsOnly && noStats(x.link)));
};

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
  const mode = id === "inhabitant" ? catOf(String(raw).trim())?.id : null;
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
  const c = cur(this);
  const list = CATS.map((x) => `${x.code.replace("-", "−")} ${es() ? x.es.replace(/ \(.*\)$/, "") : x.en.replace(/ \(.*\)$/, "")}`).join(" · ");
  const banner = `<p class="dbg-banner" role="note"><b>${es() ? "MODO DE PRUEBA" : "TEST MODE"}</b> · ${h(es()
    ? `Habitantes ${c.code.replace("-", "−")}: ${c.es}. Otro número vuelve a lo normal.`
    : `Inhabitants ${c.code.replace("-", "−")}: ${c.en}. Any other number goes back.`)}<br><small>${h(list)}</small></p>`;
  return html.replace('<div class="chamber', '<div class="dbg-on chamber').replace('<div class="chamber-body">', `<div class="chamber-body">${banner}`);
};

/** Preparación: todos en el mismo recuadro de Habitantes, como si hubieran salido juntos en una tirada normal. */
P.section = function (id, n, der, kids) {
  if (id !== "inhabitant" || !on(this)) return orig.section.call(this, id, n, der, kids);
  const parse = (html) => { const tpl = document.createElement("template"); tpl.innerHTML = html.trim(); return tpl.content.firstElementChild; };
  const base = parse(this.withInhab(null, () => orig.section.call(this, id, n, der, this.children())));
  const secs = rowsOf(this.t, cur(this)).map((r) => parse(this.withInhab(r.from, () => orig.section.call(this, id, n, der, this.children()))));
  const first = secs[0] ?? base;
  let box = first.querySelector(".derived");
  if (!box) { box = document.createElement("div"); box.className = "derived"; first.appendChild(box); }
  // Lo que trae la propia cámara (Tabla 3.5, sus Rookie Raiders, su habitante propio) no depende de la tirada VI: sale una sola vez.
  const sig = (row) => row.dataset.key ?? row.querySelector(".derived-label")?.textContent.replace(/\s+/g, " ").trim();
  const own = new Set([...(base.querySelector(".derived")?.children ?? [])].map(sig).filter(Boolean));
  box.innerHTML = (secs.length ? secs : [base]).map((s, i) => {
    const d = s.querySelector(".derived");
    if (!d) return "";
    if (i > 0) for (const row of [...d.children]) if (own.has(sig(row)) || row.dataset.key?.startsWith("chamber.")) row.remove();
    return d.innerHTML;
  }).join("");
  // Sólo lo de esta categoría (Giovani: los Ghouls del Whisperer no van con los Raiders); las filas escondidas se quedan.
  for (const row of [...box.children]) if (!row.hidden && !mine(this, row.dataset.rank)) row.remove();
  // Lo que se repite va en una sola fila con la cantidad sumada: 3 + 2 = 5; 1d4 + 1d4 = 2d4 (Giovani).
  const seen = new Map();
  for (const row of [...box.children]) {
    const val = row.querySelector(".derived-value");
    const v = val?.textContent.trim() ?? "";
    if (row.hidden || !val || !/^\d+$|^\d*d\d+(?:\+\d+)?$/i.test(v)) continue;
    const name = row.querySelector(".derived-label")?.textContent.replace(/\s+/g, " ").trim();
    const prev = seen.get(name);
    if (!prev) { seen.set(name, val); continue; }
    // Dados y números juntos: 1d4 + 3 = 1d4+3 (Giovani: los que llegan por dado se suman a los que ya están).
    const parse = (x) => { const m = /^(?:(\d*)d(\d+))?\+?(\d+)?$/i.exec(x); return m ? { n: m[2] ? +m[1] || 1 : 0, d: m[2] ?? null, k: +(m[3] ?? 0) } : null; };
    const a = parse(prev.textContent.trim()), b = parse(v);
    if (!a || !b || (a.d && b.d && a.d !== b.d)) continue;
    const n = a.n + b.n, d = a.d ?? b.d, k = a.k + b.k;
    prev.textContent = d ? `${n}d${d}${k ? `+${k}` : ""}` : String(k);
    row.remove();
  }
  // Después, los miembros que la Tabla D no trae, con «1».
  const have = new Set([...box.children].map((r) => r.dataset.rank).filter(Boolean).map(Number));
  for (const x of this.dbgMembers()) {
    if (have.has(x.rank)) continue;
    have.add(x.rank);
    box.appendChild(parse(this.oneRow({ of: x.link })));
  }
  byBook([...box.children], (r) => r.dataset.rank, (v) => (v ? +v : null)).forEach((r) => box.appendChild(r));
  first.classList.remove("is-current", "is-waiting");
  return this.troopSubs(first.outerHTML);
};

/** La sala y el Bestiario: lo mismo, en la tarjeta de Habitantes. */
P.manifest = function (der, ids) {
  const out = orig.manifest.call(this, der, ids);
  if (!on(this) || !ids.includes("inhabitant")) return out;
  const at = out.findIndex((g) => g.id === "inhabitant");
  // Lo de la propia cámara (sus Rookie Raiders, la Tabla 3.5) sale una sola vez, con el primer resultado.
  const own = new Set((this.withInhab(null, () => orig.manifest.call(this, der, ["inhabitant"]))[0]?.items ?? []).filter((it) => typeof it.qty !== "number").map((it) => it.name));
  const items = rowsOf(this.t, cur(this)).flatMap((r, i) => {
    const g = this.withInhab(r.from, () => orig.manifest.call(this, der, ["inhabitant"]))[0];
    const its = (g?.items ?? []).filter((it) => mine(this, canon(it.name)?.rank) && (i === 0 || !own.has(it.name)));
    for (const it of its) it.dbgV = r.from;
    return its;
  });
  const stacked = [];
  for (const it of items) {
    const prev = typeof it.qty === "number" && stacked.find((x) => x.name === it.name && typeof x.qty === "number");
    if (prev) prev.qty += it.qty; else stacked.push(it);
  }
  const have = new Set(stacked.map((it) => canon(it.name)?.rank).filter((r) => r != null));
  for (const x of this.dbgMembers()) {
    if (have.has(x.rank)) continue;
    have.add(x.rank);
    stacked.push({ name: troopLabel(x.link), page: this.creaturePage(x.link), qty: 1 });
  }
  const groups = [{ id: "inhabitant", title: out[at]?.title ?? "", items: byBook(stacked, (it) => it.name) }];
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
  if (id === "inhabitant" && on(this)) return [es() ? `Prueba ${cur(this).code}: ${cur(this).es}` : `Test ${cur(this).code}: ${cur(this).en}`];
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
