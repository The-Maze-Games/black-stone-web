// MODO DE PRUEBA TEMPORAL (Giovani, 2026-12-09): en la tirada VI (Habitantes), un número negativo muestra a la vez todos los
// habitantes de una categoría: los resultados de la Tabla D que le tocan (con sus derivadas ya tiradas) y, después, cada criatura
// de esa familia en el bestiario que la Tabla D no trae (con «1»), para ver cuáles faltan o se ven mal.
// Para quitarlo: borrar este archivo, su import en js/main.js, su línea en sw.js y el bloque «MODO DE PRUEBA» de css/app.css.
// No toca chamber.js: envuelve algunos métodos de ChamberView y, sin un número negativo, todo sigue igual.
import { ChamberView, sameName, troopLabel, byPieces } from "./chamber.js";
import { h } from "./util.js";
import { lang } from "./i18n.js";

/** Las categorías, en orden. «rx»: qué resultados de la Tabla D le tocan (gana la primera que encaja).
 *  «fams»/«names»: criaturas del bestiario que se añaden aunque la Tabla D no las traiga. */
const CATS = [
  { code: "-1", id: "nostats", es: "sin hoja de estadísticas en el libro", en: "no stat block in the book", nostats: true },
  { code: "-2", id: "black", es: "piezas negras y Hitmen", en: "black pieces and Hitmen", rx: /\bBlack (King|Queen|Rook|Bishop|Horse|Pawn)\b|hitm/i,
    fams: ["Oktar's Hitmen"], names: ["The Black Queen", "The Black King", "Moon Giant (Black Rook)", "Black Bishop: Greater Mirrorfolk", "Dark Hunter (Black Horse)"] },
  { code: "-3", id: "red", es: "piezas rojas y Mazeknights", en: "red pieces and Mazeknights", rx: /\bRed (King|Queen|Rook|Bishop|Horse|Pawn)\b|mazekn/i,
    fams: ["Mazeknights", "Contract Devil"], names: ["The Red King", "The Red Queen", "Sun Giant (Red Rook)", "Incubus/succubus (Red Horse)"] },
  { code: "-4", id: "raiders", es: "Raiders (con los Legendary Raiders)", en: "Raiders (with the Legendary Raiders)", rx: /(?<!myconid )raider|mazeborn|whisperer/i, fams: ["Raiders"], legend: true },
  { code: "-5", id: "myconid", es: "Myconids y Mikites", en: "Myconids and Mikites", rx: /myconid|mikite|fungal/i, fams: ["Myconid", "Mikites"], names: ["Myconid", "Mikites"] },
  { code: "-6", id: "beasts", es: "bestias (Tabla 5.1)", en: "beasts (Table 5.1)", rx: /beast/i, fams: ["Beasts"] },
  { code: "-7", id: "undead", es: "no muertos y esqueletos", en: "undead and skeletons", rx: /vampire|ghoul|ghast|ghost|zombie|skeleton/i, fams: ["Undead", "Skeletons"] },
  { code: "-8", id: "hydra", es: "Hydras", en: "Hydras", rx: /hydra/i, names: ["Hydra"] },
  { code: "-9", id: "constructs", es: "elementales, golems y gárgolas", en: "elementals, golems and gargoyles", rx: /elemental|golem|gargoyle/i, fams: ["Elemental", "Golem", "Gargoyle"] },
  { code: "-10", id: "azata", es: "Azatas", en: "Azatas", rx: /azata/i, fams: ["Azata"] },
  { code: "-11", id: "others", es: "el resto (Inquisitor, Imp, Nothic, Ooze, Mirrorfolk, Mimics, Zephyr…)", en: "the rest", rx: /./,
    fams: ["Ooze", "Mimics"], names: ["Inquisitor", "Imp", "Nothic", "Mirrorfolk", "Builders", "Butlers", "Rezzt Drims, Lord of Dreams", "The Ten Zephyr", "Vaugrelokht"] },
  { code: "-12", id: "punish", es: "los Doce Castigos (Archidemonios)", en: "the Twelve Punishments", fams: ["The Twelve Punishments"] },
];
const catOf = (code) => CATS.find((c) => c.code === code);
const classify = (raw) => CATS.find((c) => c.rx?.test(raw))?.id ?? null;
const P = ChamberView.prototype;
const orig = {};
for (const k of ["setRoll", "section", "manifest", "beastTab", "rollBox", "rollStrip", "render", "tally"]) orig[k] = P[k];

const on = (v) => !!v.d.allInhab && CATS.some((c) => c.id === v.d.allInhab.mode);
const es = () => lang() === "es";
const cur = (v) => CATS.find((c) => c.id === v.d.allInhab.mode);

/** Los resultados distintos de la Tabla D de la categoría elegida, en orden. */
function rowsOf(t, mode) {
  const out = [];
  for (let n = 1; n <= 100; n++) {
    const raw = t.entry("D", n).result;
    const last = out[out.length - 1];
    if (last && last.raw === raw) { last.to = n; continue; }
    out.push({ from: n, to: n, raw, name: t.name("D", n), page: t.page("D", n) });
  }
  return out.filter((r) => classify(r.raw) === mode);
}

/** Las criaturas de la categoría que no salen de la Tabla D: las de sus familias en el bestiario (sin la entrada general
 *  de la familia si tiene miembros), las sin estadísticas en «-1» y los Legendary Raiders (Tabla 3.3) en «-4». */
/** Lo que ya tiene su categoría no va en «-1» (Giovani): los esqueletos en −7, el Black King en −2, la Red Queen en −3. */
const claimed = (x) => CATS.some((c) => c.id !== "punish" && ((c.fams ?? []).includes(x.family) || (c.names ?? []).includes(x.name)));
P.dbgExtras = function () {
  const c = cur(this), db = this.db?.creatures ?? [];
  const heads = new Set(db.map((x) => x.family).filter(Boolean));
  const out = db.filter((x) => (c.fams ?? []).includes(x.family) || (c.names ?? []).includes(x.name)
    || (c.nostats && (x.stats?.nostats || x.stats?.suggest) && !claimed(x)))
    .filter((x) => !(heads.has(x.name) && !(c.names ?? []).includes(x.name)) && x.name !== "Mazeknight (Rookie)").map((x) => x.name);
  if (c.legend) out.push(...new Set(Object.values(this.t.source("3.3")?.results ?? {}).map((r) => r.result)));
  return [...new Set(out)];
};
const title = (s) => String(sameName(s)).replace(/\s*\(.*$/, "").replace(/m[ae]n$/i, "man").replace(/s$/i, "").trim().toLowerCase();
/** «Incubus/succubus» ya está si salieron el Incubus y la Succubus. */
const already = (have, name) => have.has(title(name)) || (title(name).includes("/") && title(name).split("/").every((x) => have.has(title(x.trim()))));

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

/** Preparación: todos los resultados en el mismo recuadro de Habitantes, como si hubieran salido juntos en una tirada normal. */
P.section = function (id, n, der, kids) {
  if (id !== "inhabitant" || !on(this)) return orig.section.call(this, id, n, der, kids);
  const parse = (html) => { const tpl = document.createElement("template"); tpl.innerHTML = html.trim(); return tpl.content.firstElementChild; };
  const base = parse(this.withInhab(null, () => orig.section.call(this, id, n, der, this.children())));
  const secs = rowsOf(this.t, this.d.allInhab.mode).map((r) => parse(this.withInhab(r.from, () => orig.section.call(this, id, n, der, this.children()))));
  const first = secs[0] ?? base;
  let box = first.querySelector(".derived");
  if (!box) { box = document.createElement("div"); box.className = "derived"; first.appendChild(box); }
  // Lo que trae la propia cámara (Tabla 3.5, su habitante propio) no depende de la tirada VI: sale una sola vez.
  const sig = (row) => row.dataset.key ?? row.querySelector(".derived-label")?.textContent.replace(/\s+/g, " ").trim();
  const own = new Set([...(base?.querySelector(".derived")?.children ?? [])].map(sig).filter(Boolean));
  box.innerHTML = (secs.length ? secs : [base]).map((s, i) => {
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
  // Después, las criaturas de la categoría que la Tabla D no trae, con «1».
  const have = new Set([...box.querySelectorAll(".name-link")].map((b) => title(b.textContent)));
  for (const name of this.dbgExtras()) {
    const row = parse(this.oneRow({ of: name }));
    if (already(have, name) || have.has(title(row.querySelector(".name-link")?.textContent ?? name))) continue;
    have.add(title(name));
    box.appendChild(row);
  }
  // En su orden las piezas; y el recuadro alineado como uno tirado (sin «is-current»/«is-waiting» de cuando la VI estaba vacía).
  const rows = [...box.children];
  byPieces(rows, (r) => r.querySelector(".derived-label")?.textContent).forEach((r) => box.appendChild(r));
  first.classList.remove("is-current", "is-waiting");
  return this.troopSubs(first.outerHTML);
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
  const have = new Set(stacked.map((it) => title(it.name)));
  for (const name of this.dbgExtras()) {
    if (already(have, name)) continue;
    have.add(title(name));
    stacked.push({ name: troopLabel(name), page: this.creaturePage(name), qty: 1 });
  }
  const groups = [{ id: "inhabitant", title: out[at]?.title ?? "", items: byPieces(stacked, (it) => it.name) }];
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
