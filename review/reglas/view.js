// Vista de prueba de las reglas especiales (review/reglas). Datos: reglas.js (propuesta) + data/table-a.json (lo que hace hoy el motor)
// + libro.enc.json (lo que dice el libro, cifrado).
import { CHAMBERS, PHASES, STATUS } from "./reglas.js";

const $ = (s, el = document) => el.querySelector(s);
const h = (x) => String(x ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
let lang = localStorage.getItem("sr-lang") || "es";
const t = (x) => (x == null ? "" : typeof x === "string" ? x : x[lang] ?? x.es ?? x.en ?? "");
const UI = {
  es: { engine: "Ya lo hace el motor", book: "Lo que dice el libro", locked: "Se lee al pasar la clave.", noBook: "El libro no tiene líneas de reglas para esta cámara.",
    roll: "Tirar", reroll: "Otra vez", success: "Éxitos", fail: "Fallos", ifFail: "Si no", yes: "Sí", no: "No", when: "Cuándo", none: "Ninguna regla con este filtro.",
    missing: "Falta en table-a.json", page: "p.", visits: "Está", notHere: "No está" },
  en: { engine: "Already done by the engine", book: "What the book says", locked: "Readable once the key is entered.", noBook: "The book has no rule lines for this chamber.",
    roll: "Roll", reroll: "Again", success: "Successes", fail: "Failures", ifFail: "Otherwise", yes: "Yes", no: "No", when: "When", none: "No rule matches this filter.",
    missing: "Missing in table-a.json", page: "p.", visits: "Here", notHere: "Not here" },
};
const u = (k) => UI[lang][k];

// ── Iconos (trazo de 1.6 en 24×24, como los de la app) ──
const svg = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I = {
  stairs: '<path d="M3 20h5v-5h5v-5h5V5h3"/><path d="M3 20v1M21 5v15"/>',
  ear: '<path d="M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-6 0"/><path d="M10 9a2 2 0 0 1 4 0c0 1.2-1 1.6-1.5 2.4"/><path d="M19 4c1.3 1.4 2 3.2 2 5M20 14l1 .5"/>',
  dark: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  skull: '<path d="M5 11a7 7 0 0 1 14 0v3l-2 1v3H7v-3l-2-1z"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><path d="M10 18v2M14 18v2"/>',
  rocks: '<path d="M2 20l5-9 3 4 3-7 4 6 2-2 3 8z"/><path d="M8 4v3M15 3v2"/>',
  door: '<path d="M6 21V9a6 6 0 0 1 12 0v12"/><path d="M3 21h18"/><path d="M15.5 13.5h.01"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  chains: '<rect x="3" y="9" width="8" height="6" rx="3"/><rect x="13" y="9" width="8" height="6" rx="3"/><path d="M9 12h6"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="1"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><path d="M12 15v2"/>',
  trap: '<path d="M3 17h18"/><path d="M5 17l2-6 2 6 2-6 2 6 2-6 2 6 2-6"/><path d="M3 21h18"/>',
  wave: '<path d="M2 9c2.5-2 4.5-2 7 0s4.5 2 7 0 4-1.5 6-.5"/><path d="M2 15c2.5-2 4.5-2 7 0s4.5 2 7 0 4-1.5 6-.5"/>',
  bridge: '<path d="M2 16h20"/><path d="M4 16V9M20 16V9M4 9c4 4 12 4 16 0"/><path d="M8 11.5V16M12 12.5V16M16 11.5V16"/>',
  soul: '<path d="M12 21c-4-2-6-5-6-9 0-3 2-5 3-6 0 2 1 3 2 3 0-2 1-4 3-6 1 3 4 5 4 9 0 4-2 7-6 9z"/><path d="M4 4l16 16"/>',
  circle: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.5" stroke-dasharray="2 2"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/>',
  fire: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 0 2 1 3 2 3.5C11 9 11 6 12 3z"/><path d="M5 21h14"/>',
  air: '<path d="M3 8h11a3 3 0 1 0-3-3"/><path d="M3 12h16a3 3 0 1 1-3 3"/><path d="M3 16h7"/>',
  star: '<path d="M12 3l2.2 6.8H21l-5.5 4 2.1 6.7L12 16.4 6.4 20.5l2.1-6.7L3 9.8h6.8z"/>',
  bed: '<path d="M3 18V7M3 13h18v5M21 18v-3"/><circle cx="7.5" cy="10.5" r="1.5"/><path d="M11 13v-3h7a3 3 0 0 1 3 3"/>',
  mask: '<path d="M3 7c3-1 6-1 9 1 3-2 6-2 9-1 0 6-3 10-9 10S3 13 3 7z"/><path d="M7 11c1-.8 2-.8 3 0M14 11c1-.8 2-.8 3 0"/>',
  nest: '<path d="M3 14c3 4 15 4 18 0"/><path d="M4 12c3 3 13 3 16 0"/><ellipse cx="9" cy="10" rx="2.2" ry="2.8"/><ellipse cx="14.5" cy="10" rx="2.2" ry="2.8"/>',
  hourglass: '<path d="M6 3h12M6 21h12"/><path d="M7 3c0 5 10 5 10 9s-10 4-10 9"/><path d="M17 3c0 5-10 5-10 9s10 4 10 9"/>',
  fall: '<path d="M12 3v13"/><path d="M7 11l5 5 5-5"/><path d="M4 21c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 4-1.5"/>',
  flame: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 0 2 1 3 2 3.5C11 9 11 6 12 3z"/><path d="M4 4l16 16"/>',
  infection: '<circle cx="12" cy="12" r="3"/><path d="M12 9V4M12 20v-5M9 12H4M20 12h-5M9.9 9.9 6.3 6.3M17.7 17.7l-3.6-3.6M14.1 9.9l3.6-3.6M6.3 17.7l3.6-3.6"/>',
  mind: '<path d="M12 12c0-1.2 1-2 2-2s2.5 1 2.5 2.6c0 2.3-2 4-4.5 4s-5-2.2-5-5.2C7 8 9.5 5.5 12.5 5.5S19 8 19 12"/><path d="M4 18c1.2-.6 2.2-.6 3.4 0M17 18.5c1-.5 2-.5 3 0"/>',
  sneak: '<path d="M4 20c2-1 3-3 4-6l2-5 4 2 2 4"/><circle cx="12" cy="5" r="2"/><path d="M10 9l-4 2M14 20l2-5"/>',
  sword: '<path d="M20 4l-1 4-9.5 9.5-2-2L17 6z"/><path d="M6 13.5l4.5 4.5"/><path d="M7.5 16.5L4 20"/>',
  ruby: '<path d="M6 4h12l3 5-9 11L3 9z"/><path d="M3 9h18M9 4l3 5 3-5M12 9v11"/>',
  trapdoor: '<rect x="3" y="7" width="18" height="12"/><path d="M3 7l4-4h10l4 4"/><path d="M12 11v4M10 13h4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  pact: '<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4"/><path d="M10 12h6M10 15h4"/><path d="M10 18.5c1-.8 2 .8 3 0"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>',
  crown: '<path d="M4 18h16l-1-10-4 4-3-6-3 6-4-4z"/><path d="M4 21h16"/>',
  sand: '<path d="M2 19c3-2 6-2 9 0s7 2 11 0"/><path d="M5 15c2-1.5 4-1.5 6 0"/><circle cx="16" cy="7" r="3"/>',
  palm: '<path d="M12 21c0-6 1-9 2-12"/><path d="M14 9c-2-3-6-3-8-1M14 9c1-3 4-4 7-3M14 9c3 0 5 2 6 5M14 9c-3 1-4 4-4 6"/>',
  fear: '<circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1"/><circle cx="15" cy="10" r="1"/><ellipse cx="12" cy="16" rx="2" ry="2.5"/>',
  drop: '<path d="M12 3c3 4.5 6 8 6 11a6 6 0 0 1-12 0c0-3 3-6.5 6-11z"/><path d="M9.5 15a2.5 2.5 0 0 0 2.5 2.5"/>',
  coffin: '<path d="M9 2h6l3 6-2 14H8L6 8z"/><path d="M12 7v7M9.5 10h5"/>',
  book: '<path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/>',
  moon: '<path d="M19 15A8 8 0 1 1 9 5a6 6 0 0 0 10 10z"/><path d="M17 3v3M15.5 4.5h3"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  imp: '<path d="M7 8L5 3l4 3M17 8l2-5-4 3"/><circle cx="12" cy="12" r="6"/><path d="M10 11h.01M14 11h.01M10 15c1.3.8 2.7.8 4 0"/>',
  loop: '<path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15"/><path d="M4 20v-5h5"/>',
  peace: '<path d="M12 3c-3 3-3 6 0 9 3-3 3-6 0-9z"/><path d="M4 21h16M6 18c2-3 4-5 6-6 2 1 4 3 6 6"/>',
  scale: '<path d="M12 3v18M5 21h14M4 7h16"/><path d="M4 7l-2 6a3 3 0 0 0 4 0zM20 7l-2 6a3 3 0 0 0 4 0z"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
  tree: '<path d="M12 21v-7"/><path d="M12 14c-4 0-7-2-7-5 0-2 2-4 4-4 1-2 5-2 6 0 2 0 4 2 4 4 0 3-3 5-7 5z"/><path d="M8 21h8"/>',
  axe: '<path d="M14 4l6 6-3 1-4-4z"/><path d="M13 7L4 20"/><path d="M17 11c0 2-1 4-3 4"/>',
};
const icon = (k) => svg(I[k] ?? I.star);

// ── Dados de prueba ──
const r = (n) => 1 + Math.floor(Math.random() * n);
function rollDice(expr) {
  const s = String(expr).replace(/\s+/g, "");
  let m;
  if ((m = s.match(/^(\d+)%<$/))) { const v = r(100); return { v, ok: v < +m[1] }; }
  if ((m = s.match(/^>(\d+)%$/))) { const v = r(100); return { v, ok: v > +m[1] }; }
  if (s === "1d10×2") { const a = r(10); let b; do b = r(10); while (b === a); return { v: `${a % 10} · ${b % 10}` }; }
  if (s === "1d(entries)") return { v: r(3) };
  const terms = s.replace(/%/g, "100").split("+");
  let total = 0;
  for (const x of terms) {
    const d = x.match(/^(\d*)d(\d+)$/);
    if (d) for (let i = 0; i < (+d[1] || 1); i++) total += r(+d[2]); else total += +x;
  }
  return { v: total };
}

// ── Lo que el motor ya hace: se compara con data/table-a.json ──
const SKIP = { condition: ["Sin tirada de Condición", "No Condition roll"], inhabitant: ["Sin Habitantes", "No Inhabitants roll"], mimic: ["Sin Mímicos", "No Mimics roll"],
  entries: ["Sin tirada de Entradas", "No Entries roll"], timer: ["Sin Temporizador", "No Timer"], loot: ["Botín propio en vez del normal", "Own loot instead of the normal roll"] };
const L2 = (pair) => pair[lang === "es" ? 0 : 1];
function engineChips(ch, live) {
  const e = ch.engine ?? {}, out = [];
  for (const k of e.skip ?? []) out.push([L2(SKIP[k]), live?.skip?.includes(k)]);
  if (e.entries?.fixed) out.push([lang === "es" ? `${e.entries.fixed} Entradas fijas` : `${e.entries.fixed} fixed Entries`, live?.entries?.fixed === e.entries.fixed]);
  if (e.entries?.min) out.push([lang === "es" ? `Mínimo ${e.entries.min} Entradas` : `At least ${e.entries.min} Entries`, live?.entries?.min === e.entries.min]);
  if (e.entries?.dice) out.push([lang === "es" ? `Entradas: ${e.entries.dice}` : `Entries: ${e.entries.dice}`, live?.entries?.dice === e.entries.dice]);
  if (e.reroll) out.push([lang === "es" ? "Re-tirar la Cámara" : "Reroll the Chamber", !!live?.reroll]);
  if (e.fixedCondition) out.push([lang === "es" ? "Siempre Necromantic Mist" : "Always Necromantic Mist", live?.fixedCondition === e.fixedCondition]);
  if (e.circle) out.push([lang === "es" ? "Círculo para volver" : "Circle to return", !!live?.circle]);
  if (e.infected) out.push([lang === "es" ? "Habitantes infectados" : "Infected inhabitants", !!live?.infected]);
  if (!out.length) return "";
  return `<div class="sr-engine"><span class="sr-engine-cap">${u("engine")}</span>${out.map(([txt, ok]) => `<span class="sr-chip ${ok ? "is-ok" : "is-bad"}" title="${ok ? "" : h(u("missing"))}">${ok ? "✓" : "✗"} ${h(txt)}</span>`).join("")}</div>`;
}

// ── Una tarjeta ──
let uid = 0;
function card(rule) {
  const id = `sr-${uid++}`;
  const wide = rule.steps || rule.branch || rule.odds || rule.track;
  const chips = [
    rule.save ? `<span class="sr-tag is-save">${h(t(rule.save.stat))} · ${h(rule.save.dc)} DC</span>` : "",
    rule.dice && !rule.odds ? `<span class="sr-tag is-dice">${h(rule.dice)}</span>` : "",
  ].join("");
  const when = rule.when ? `<p class="sr-when"><span>${h(u("when"))}</span> ${h(t(rule.when))}</p>` : "";
  const value = rule.value ? `<div class="sr-value"><button type="button" class="sr-value-n" data-roll="${h(rule.value.dice)}" aria-label="${h(u("roll"))} ${h(rule.value.dice)}">—</button>
    <span class="sr-value-cap">${h(t(rule.value.label))}<span class="sr-value-dice">${h(rule.value.dice)}</span></span></div>` : "";
  const text = rule.text ? `<p class="sr-text">${h(t(rule.text))}</p>` : "";
  const quote = rule.quote ? `<blockquote class="sr-quote" data-quote="${h(rule.quote.secret)}">${h(lang === "es" ? rule.quote.es : "…")}</blockquote>` : "";
  const track = rule.track ? `<div class="sr-track" data-track>
      <div class="sr-pips is-good"><span class="sr-pips-cap">${h(u("success"))}</span>${Array.from({ length: rule.track.success }, (_, i) => `<button type="button" class="sr-pip" data-pip="s" aria-label="${i + 1}"></button>`).join("")}</div>
      <div class="sr-pips is-bad"><span class="sr-pips-cap">${h(u("fail"))}</span>${Array.from({ length: rule.track.fail }, (_, i) => `<button type="button" class="sr-pip" data-pip="f" aria-label="${i + 1}"></button>`).join("")}</div>
    </div>` : "";
  const steps = rule.steps ? `<ol class="sr-steps">${rule.steps.map((s, i) => `<li class="${s.good ? "is-good" : ""}" data-step="${i}"><span class="sr-step-n">${i + 1}</span><div><b>${h(t(s.label))}</b><span>${h(t(s.text))}</span></div></li>`).join("")}</ol>` : "";
  const fail = rule.fail ? `<p class="sr-fail"><b>${h(u("ifFail"))}</b> ${h(t(rule.fail))}</p>` : "";
  const branch = rule.branch ? `<div class="sr-branch">${rule.branch.map((b) => `<div class="sr-case"><b>${h(t(b.when))}</b><span>${h(t(b.text))}</span></div>`).join("")}</div>` : "";
  const branchRoll = rule.branch && rule.dice ? `<button type="button" class="sr-roll" data-branch-roll="${h(rule.dice)}">${h(u("roll"))} <span>${h(rule.dice)}</span></button>` : "";
  const odds = rule.odds ? `<table class="sr-odds"><tbody>${rule.odds.map((o) => `<tr><th scope="row">${h(t(o.who))}</th><td class="sr-odds-c">${h(o.chance)}</td>
      <td><button type="button" class="sr-roll is-small" data-roll-check="${h(o.chance)}">${h(u("roll"))}</button></td><td class="sr-odds-out" aria-live="polite"></td></tr>`).join("")}</tbody></table>` : "";
  const list = rule.list ? `<${rule.numbered ? "ol" : "ul"} class="sr-points${rule.numbered ? " is-numbered" : ""}">${rule.list.map((x) => `<li>${h(t(x))}</li>`).join("")}</${rule.numbered ? "ol" : "ul"}>` : "";
  const live = rule.dice && !rule.odds && !rule.branch && !rule.value ? `<div class="sr-live"><button type="button" class="sr-roll" data-roll-check="${h(rule.dice)}">${h(u("roll"))} <span>${h(rule.dice)}</span></button><span class="sr-out" aria-live="polite"></span></div>` : "";
  return `<article class="sr-card ph-${rule.phase}${wide ? " is-wide" : ""}" data-status="${rule.status}" id="${id}">
    <header class="sr-head"><span class="sr-icon">${icon(rule.icon)}</span><h3 class="sr-title">${h(t(rule.title))}</h3>${chips}</header>
    ${when}${value}${text}${quote}${track}${steps}${fail}${branch}${branchRoll}${odds}${list}${live}
    <footer class="sr-audit"><span class="sr-badge is-${rule.status}">${h(t(STATUS[rule.status]))}</span><span class="sr-page">${u("page")} ${rule.page}</span><p>${h(rule.audit)}</p></footer>
  </article>`;
}

// ── Una cámara ──
const ORDER = ["setup", "enter", "inside", "exit", "after"];
function chamber(ch, live, book, n) {
  const phases = ORDER.map((p) => [p, ch.rules.filter((x) => x.phase === p)]).filter(([, rs]) => rs.length);
  const lines = book?.[ch.key];
  const bookHtml = `<details class="sr-book"><summary>${h(u("book"))}</summary>${book == null ? `<p class="sr-dim">${h(u("locked"))}</p>`
    : lines?.length ? `<ul>${lines.map((l) => { const m = l.match(/^([^:]{2,40}):\s*(.*)$/); return `<li>${m ? `<b>${h(m[1])}.</b> ${h(m[2])}` : h(l)}</li>`; }).join("")}</ul>` : `<p class="sr-dim">${h(u("noBook"))}</p>`}</details>`;
  const same = nums(ch.codes).filter((x) => x !== n).map(pad);
  return `<section class="sr-chamber" id="c-${n}" data-key="${ch.key}">
    <header class="sr-ch-head">
      <span class="sr-codes">${pad(n)}</span>
      <div><h2 class="sr-ch-name">${h(ch.name)}</h2>${ch.author ? `<p class="sr-author">by ${h(ch.author)}</p>` : ""}${same.length ? `<p class="sr-same">${lang === "es" ? "Misma cámara que" : "Same chamber as"} ${same.map((x) => `<a href="#c-${+x || 100}">${x}</a>`).join(" ")}</p>` : ""}</div>
      <span class="sr-ch-page">${u("page")} ${ch.page}</span>
    </header>
    <div class="sr-meta">${engineChips(ch, live)}${appNow(n)}${bookHtml}</div>
    ${ch.none ? `<p class="sr-none">${h(t(ch.none))}</p>` : ""}
    ${phases.map(([p, rs]) => `<div class="sr-phase ph-${p}"><h3 class="sr-phase-name">${h(t(PHASES[p]))}</h3><div class="sr-cards">${rs.map(card).join("")}</div></div>`).join("")}
  </section>`;
}

// ── Las 100 salas, en orden ──
const nums = (codes) => codes.split(",").flatMap((x) => {
  const [a, b] = x.trim().split("–").map((n) => (+n === 0 ? 100 : +n));
  return b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a];
});
const ROOMS = Array.from({ length: 100 }, (_, i) => i + 1).map((n) => ({ n, ch: CHAMBERS.find((c) => nums(c.codes).includes(n)) }));
const pad = (n) => (n === 100 ? "00" : String(n).padStart(2, "0"));
function appNow(n) {
  const sp = live[n]?.specials ?? [];
  const head = `<span class="sr-engine-cap">${lang === "es" ? "En la app hoy" : "In the app today"}</span>`;
  if (!sp.length) return `<div class="sr-now">${head}<span class="sr-dim">${lang === "es" ? "Ninguna tarjeta de reglas todavía." : "No rule cards yet."}</span></div>`;
  return `<div class="sr-now">${head}<ul>${sp.map((x) => `<li><b>${h(t(x.title))}.</b> ${h(t(x.text))}${x.steps ? ` <i>(${x.steps.length} ${lang === "es" ? "pasos" : "steps"})</i>` : ""}</li>`).join("")}</ul></div>`;
}

// ── Montaje ──
const filters = new Set(Object.keys(STATUS));
let live = {}, book = null;

function counts() {
  const c = {};
  for (const ch of CHAMBERS) for (const x of ch.rules) c[x.status] = (c[x.status] ?? 0) + 1;
  return c;
}
function renderTools() {
  const c = counts();
  $("#sr-filters").innerHTML = Object.keys(STATUS).map((k) => `<button type="button" class="sr-filter is-${k}" data-filter="${k}" aria-pressed="${filters.has(k)}"><span class="sr-badge is-${k}">${h(t(STATUS[k]))}</span> ${c[k] ?? 0}</button>`).join("");
  document.querySelectorAll(".sr-lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
  document.documentElement.lang = lang;
}
function render() {
  uid = 0;
  $("#sr-list").innerHTML = ROOMS.map(({ n, ch }) => chamber(ch, live[n], book, n)).join("");
  $("#sr-index").innerHTML = `<ol>${ROOMS.map(({ n, ch }) => `<li><a href="#c-${n}"><span>${pad(n)}</span>${h(ch.name)}<i>${ch.rules.map((x) => `<b class="dot is-${x.status}"></b>`).join("")}</i></a></li>`).join("")}</ol>`;
  fillQuotes();
  applyFilters();
}
function applyFilters() {
  document.querySelectorAll(".sr-card").forEach((el) => { el.hidden = !filters.has(el.dataset.status); });
  document.querySelectorAll(".sr-phase").forEach((el) => { el.hidden = !el.querySelector(".sr-card:not([hidden])"); });
}
function fillQuotes() {
  if (lang !== "en" || !book?._quotes) return;
  document.querySelectorAll("[data-quote]").forEach((q) => { q.textContent = book._quotes[q.dataset.quote] ?? "…"; });
}

document.addEventListener("click", (ev) => {
  const b = ev.target.closest("button");
  if (!b) return;
  if (b.dataset.lang) { lang = b.dataset.lang; localStorage.setItem("sr-lang", lang); renderTools(); render(); return; }
  if (b.dataset.filter) { const k = b.dataset.filter; filters.has(k) ? filters.delete(k) : filters.add(k); renderTools(); applyFilters(); return; }
  if (b.dataset.roll) { b.textContent = rollDice(b.dataset.roll).v; b.classList.remove("is-fresh"); void b.offsetWidth; b.classList.add("is-fresh"); return; }
  if (b.dataset.rollCheck) {
    const res = rollDice(b.dataset.rollCheck);
    const out = b.closest("tr")?.querySelector(".sr-odds-out") ?? b.parentElement.querySelector(".sr-out");
    out.innerHTML = `<span class="sr-res ${res.ok ? "is-yes" : "is-no"}">${res.v} · ${h(b.closest("tr") ? (res.ok ? u("visits") : u("notHere")) : (res.ok ? u("yes") : u("no")))}</span>`;
    return;
  }
  if (b.dataset.branchRoll) {
    const res = rollDice("1d%");
    const cards = b.closest(".sr-card").querySelectorAll(".sr-case");
    cards.forEach((c, i) => c.classList.toggle("is-picked", (res.v <= 60) === (i === 0)));
    b.innerHTML = `${h(u("reroll"))} <span>${res.v}</span>`;
    return;
  }
  if (b.dataset.pip) {
    const tr = b.closest("[data-track]"), cardEl = b.closest(".sr-card");
    b.classList.toggle("is-on");
    const s = tr.querySelectorAll('[data-pip="s"].is-on').length, f = tr.querySelectorAll('[data-pip="f"].is-on').length;
    cardEl.querySelectorAll(".sr-steps li").forEach((li, i) => li.classList.toggle("is-reached", i < s));
    cardEl.classList.toggle("is-free", s >= 3);
    cardEl.classList.toggle("is-lost", f >= 3 && s < 3);
  }
});
$("#sr-audit").addEventListener("change", (ev) => document.body.classList.toggle("sr-clean", !ev.target.checked));

renderTools();
render();
fetch("../../data/table-a.json").then((x) => x.json()).then((a) => { live = a.rules; render(); });
window.BSReview?.loadSecret("libro.enc.json").then((d) => { book = d; render(); }).catch(() => {});
