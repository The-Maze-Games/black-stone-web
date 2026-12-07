// Vista de prueba de las reglas especiales (review/reglas). Datos: reglas.js (propuesta) + data/table-a.json (lo que hace hoy el motor)
// + libro.enc.json (lo que dice el libro, cifrado).
import { CHAMBERS, PHASES, STATUS } from "./reglas.js";
import { I } from "../../js/rule-icons.js";

const $ = (s, el = document) => el.querySelector(s);
const h = (x) => BSNums.withNums(String(x ?? "")).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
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
    rule.save ? `<span class="sr-tag is-save">${h(t(rule.save.stat))} · ${h(rule.save.dc + " DC")}</span>` : "",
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
