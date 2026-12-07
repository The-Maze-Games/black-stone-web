// Lo pequeño que usan todas las vistas.

/**
 * Dificultades del libro (Tabla 1.1, p. 22), columna PFR (Pathfinder 1e), que es también la del modo Agnostic
 * (manual Agnostic V4: «la Dificultad estándar es 15», p. 22). El libro escribe la dificultad con palabras;
 * la web le pone el número al lado. Low/Moderate/High/Epic no están en la tabla: salen sueltas en el cap. 5 y se
 * leen como la categoría equivalente.
 */
export const DC_PF = { "very easy": 5, "easy": 10, "average": 15, "medium": 15, "hard": 20, "very hard": 25, "legendary": 30, "nearly impossible": "40+",
  "low": 10, "moderate": 15, "high": 20, "epic": 30,
  "muy fácil": 5, "fácil": 10, "media": 15, "difícil": 20, "muy difícil": 25, "legendaria": 30, "casi imposible": "40+" };
export const dcNum = (grade) => DC_PF[String(grade ?? "").toLowerCase()] ?? null;
const G_EN = "Very Easy|Easy|Average|Medium|Very Hard|Hard|Legendary|Nearly Impossible|Low|Moderate|High|Epic";
const G_ES = "Muy f[aá]cil|F[aá]cil|Media|Muy dif[ií]cil|Dif[ií]cil|Legendaria|Casi imposible";
const DC_RX = [
  // «Hard DC» → «Hard DC 20»
  [new RegExp(`\\b(${G_EN}) DC\\b(?! ?\\d)`, "gi"), (m, g) => `${m} ${dcNum(g)}`],
  // «DC Very Hard» → «DC Very Hard 25»
  [new RegExp(`\\bDC (${G_EN})\\b(?! ?\\d)`, "gi"), (m, g) => `${m} ${dcNum(g)}`],
  // «Stamina save negates (Very Hard)» → «(Very Hard DC 25)»; solo tras una salvación, para no tocar «magic (legendary)»
  [new RegExp(`(\\b(?:saves?|saving throws?|negates|halves) )\\((${G_EN})\\)`, "gi"), (m, pre, g) => `${pre}(${g} DC ${dcNum(g)})`],
  // «(Very Easy plus the total amount of damage received)» → «(Very Easy DC 5 plus …)»
  [/\((Very Easy|Easy|Average|Hard|Very Hard) plus\b/gi, (m, g) => `(${g} DC ${dcNum(g)} plus`],
  // «the DC is Hard» → «the DC is Hard (20)»
  [new RegExp(`\\bDC is (${G_EN})\\b(?! ?\\(?\\d)`, "gi"), (m, g) => `${m} (${dcNum(g)})`],
  // «Hard SC» (errata del libro) → «Hard SC 20»
  [new RegExp(`\\b(${G_EN}) SC\\b(?! ?\\d)`, "gi"), (m, g) => `${m} ${dcNum(g)}`],
  // «a Hard Mental save», «Very Hard arcana/linguistics check» → «Hard (DC 20) Mental save»
  [new RegExp(`\\b(${G_EN})\\b(?! \\(DC)(?= (?:[A-Za-z/]+ )?(?:saves?|saving throws?|checks?)\\b)`, "gi"), (m, g) => `${m} (DC ${dcNum(g)})`],
  // «(Average DC 15, Easy if you know…)» → «…, Easy 10 if…»
  [new RegExp(`(\\d, )(${G_EN})(?= if\\b)`, "gi"), (m, pre, g) => `${pre}${g} ${dcNum(g)}`],
  // «salvación Mental Difícil», «prueba Muy Difícil de…» → «… Difícil 20»
  [new RegExp(`\\b((?:salvaci[oó]n|prueba)(?: (?!Muy |Casi )[A-Za-zÁÉÍÓÚáéíóú]+)? )(${G_ES}|${G_EN})\\b(?! ?\\d)`, "gi"), (m, pre, g) => `${m} ${dcNum(g)}`],
  // «CD Difícil» → «CD Difícil 20»
  [new RegExp(`\\bCD (${G_ES})\\b(?! ?\\d)`, "gi"), (m, g) => `${m} ${dcNum(g)}`],
  // «(CD Media 15, Fácil si sabes…)»
  [new RegExp(`(\\d, )(${G_ES})(?= si\\b)`, "gi"), (m, pre, g) => `${pre}${g} ${dcNum(g)}`],
];
/** Pone el número de la CD (Pathfinder) junto a cada dificultad escrita con palabras. */
export const withDC = (s) => DC_RX.reduce((t, [rx, f]) => t.replace(rx, f), String(s ?? ""));

/** Escapa un texto para meterlo en HTML (y numera las dificultades del libro, ver withDC). */
export const h = (s) => withDC(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Un id seguro a partir de una clave: «chamber.extra.audit-0» → «k-chamber-extra-audit-0». */
export const idOf = (key) => "k-" + String(key).replace(/[^a-zA-Z0-9_-]/g, "-");

/** Guarda y lee del navegador sin romperse si no hay almacenamiento (modo privado, vista previa). */
export const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* sin almacenamiento: sólo esta sesión */ }
  },
};

/** Un botón que se confirma en la misma página: confirm() no sale en todos los navegadores y ahí cuenta como «No». */
export function askButton(asking, action, label, question, yes, no) {
  if (asking !== action) return `<button type="button" class="quiet" data-action="${action}">${h(label)}</button>`;
  return `<span class="ask" role="group" aria-label="${h(question)}"><span class="ask-q">${h(question)}</span>
    <button type="button" class="danger" data-action="${action}-yes">${h(yes)}</button>
    <button type="button" class="quiet" data-action="ask-cancel">${h(no)}</button></span>`;
}

/** Junta resultados iguales seguidos de una tabla d%: «1–2 Padded Armor». */
export function ranges(results) {
  const rows = Object.entries(results).map(([k, v]) => [+k, v]).sort((a, b) => a[0] - b[0]);
  const out = [];
  for (const [n, v] of rows) {
    const last = out[out.length - 1];
    if (last && last.to === n - 1 && last.result === v.result && last.page === v.page) last.to = n;
    else out.push({ from: n, to: n, result: v.result, page: v.page ?? null });
  }
  return out;
}
export const rangeLabel = (r) => (r.from === r.to ? `${r.from}` : `${r.from}–${r.to}`);

/** Vuelve a poner el foco donde estaba después de pintar de nuevo. */
export function keepFocus(render) {
  const el = document.activeElement;
  const id = el?.id;
  const pos = el && "selectionStart" in el ? (() => { try { return el.selectionStart; } catch { return null; } })() : null;
  render();
  if (!id) return;
  const again = document.getElementById(id);
  if (again && again !== document.activeElement) {
    again.focus({ preventScroll: true });
    if (pos != null) { try { again.setSelectionRange(pos, pos); } catch { /* number inputs */ } }
  }
}
