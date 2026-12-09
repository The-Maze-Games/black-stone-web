/* Vista de revisión: todas las condiciones de cámara (Tabla B, pp. 86-95) con el formato propuesto
   y la auditoría contra el libro. Los datos propios están en conditions.json (paráfrasis, en claro);
   el texto íntegro del libro va cifrado en libro.enc.json. */
(function () {
  const UI = {
    title: { es: "Condiciones de cámara", en: "Chamber Conditions" },
    lede: { es: "Las 21 condiciones de la Tabla B, cada una ordenada como se vería en la sala: qué pasa, qué se tira, qué prueba piden y qué decide el Máster. Debajo de cada una, lo que la app tiene distinto al libro.",
            en: "All 21 conditions of Table B, each laid out as it would show in the Chamber: what happens, what to roll, which checks they ask for and what the Maze Master decides. Under each one, what the app has that differs from the book." },
    strip: { es: "Tabla B · cada condición con su parte del d%", en: "Table B · each condition with its share of the d%" },
    filter: { es: "Filtrar", en: "Filter" },
    mode: { es: "Cómo se ve", en: "View" }, prop: { es: "Propuesta", en: "Proposal" }, app: { es: "Como en la app hoy", en: "As in the app today" }, review: { es: "Ficha de revisión", en: "Review sheet" },
    ledeApp: { es: "Las 21 condiciones de la Tabla B pintadas con el código de la app: a la izquierda la sección «Condición» tal como sale al tirar en la sala (las tiradas que cuelgan de ella se tiran solas, como en la app), a la derecha la ficha que se abre al pulsar su nombre. Si cambia la app, esto cambia solo.",
               en: "All 21 conditions of Table B drawn with the app's own code: on the left the «Condition» section as it shows when rolled in the Chamber (its derived rolls roll themselves, as in the app), on the right the sheet that opens when you click its name. If the app changes, this changes too." },
    ledeProp: { es: "Los cambios que pediste, pintados con el código de la app pero solo en esta página: la app no cambia hasta que los apruebes. «Como en la app hoy» enseña lo que tiene ahora la app, para comparar.",
                en: "The changes you asked for, drawn with the app's code but only on this page: the app does not change until you approve them. «As in the app today» shows what the app has now, to compare." },
    atRoll: { es: "Al tirar · sección II", en: "When rolled · section II" }, atPlay: { es: "En partida · La sala", en: "In play · The Chamber" }, atCard: { es: "Al pulsar su nombre · ficha", en: "Clicking its name · sheet" },
    atRollInhab: { es: "Al tirar · sección VI Habitantes", en: "When rolled · section VI Inhabitants" },
    wildAll: { es: "Los efectos de la Tabla 3.1 (para revisar)", en: "Table 3.1 effects (to review)" },
    mmDecides: { es: "Decisión del Máster", en: "Maze Master's call" }, mmDecidesNote: { es: "El libro no trae este resultado: el Máster decide qué pasa.", en: "The book has no result here: the Maze Master decides what happens." },
    noPlay: { es: "En La sala solo sale el nombre.", en: "The Chamber only shows the name." }, noPlayNone: { es: "Sin condición: La sala no la nombra.", en: "No condition: the Chamber does not name it." },
    reroll: { es: "Volver a tirar", en: "Roll again" }, loading: { es: "Cargando lo que pinta la app…", en: "Loading the app's view…" },
    noCard: { es: "La app no abre ficha para esta condición.", en: "The app opens no sheet for this condition." },
    noRoll: { es: "Sin condición: en la sala la sección queda en silencio, solo el número.", en: "No condition: in the Chamber the section stays quiet, just the number." },
    all: { es: "Todas", en: "All" }, issues: { es: "Con cambios", en: "Needs changes" }, ok: { es: "Al día", en: "Up to date" },
    tally: { es: (n, i) => `${n} condiciones · ${i} con algo que corregir en la app`, en: (n, i) => `${n} conditions · ${i} with something to fix in the app` },
    page: { es: "p.", en: "p." }, by: { es: "por", en: "by" },
    affects: { es: "Afecta a", en: "Affects" },
    check: { es: "Prueba", en: "Check" }, save: { es: "Salvación", en: "Save" },
    roll: { es: "Tirada", en: "Roll" }, each: { es: "en", en: "on" },
    cure: { es: "Cura", en: "Cure" }, mm: { es: "El Máster", en: "Maze Master" },
    audit: { es: "Contra el libro", en: "Against the book" },
    book: { es: "Texto del libro (inglés)", en: "Book text" },
    bookLocked: { es: "No se pudo descifrar el texto del libro.", en: "Could not decrypt the book text." },
    table: { es: "Tabla", en: "Table" }, results: { es: "resultados", en: "results" },
    missing: { es: "No está en el libro", en: "Not in the book" },
    none: { es: "Sin reglas: la cámara queda como la describe su entrada.", en: "No rules: the Chamber stays as its entry describes it." },
  };
  const AFFECTS = { exit: ["Salida", "Exit"], timer: ["Temporizador", "Timer"], magic: ["Magia", "Magic"], inhabitants: ["Habitantes", "Inhabitants"],
    raiders: ["Incursores", "Raiders"], vision: ["Visión", "Vision"], loot: ["Botín", "Loot"], map: ["Mapa", "Map"] };
  const DC = { "Very Easy": [1, "Muy fácil"], "Easy": [2, "Fácil"], "Average": [3, "Media"], "Hard": [4, "Difícil"], "Very Hard": [5, "Muy difícil"] };
  const AUDIT = { ok: ["Coincide", "Matches"], gap: ["Falta en la app", "Missing in the app"], diff: ["Difiere", "Differs"],
    system: ["Sistema de Incursión", "Sistema de Incursión"], book: ["Nota del libro", "Book note"], prop: ["En la propuesta", "In the proposal"] };
  const TABLE_ROLL = { D: ["Tabla D · Habitantes", "Table D · Inhabitants"], "5.1": ["Tabla 5.1 · Bestias", "Table 5.1 · Beasts"] };

  const P = 'fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"';
  const ICON = {
    lock: `<rect x="5" y="11" width="14" height="9" rx="1"/><path d="M8 11V8a4 4 0 0 1 8 0v3M12 15v2"/>`,
    door: `<path d="M6 21V5l9-2v18M6 21h13M15 21V5h3v16M12 12v1"/><path d="M3 9l6 6M9 9l-6 6"/>`,
    "door-open": `<path d="M4 21h16M6 21V4h9v17M15 4l4 2v15M11 12v1"/>`,
    "hourglass-plus": `<path d="M6 3h10M6 21h10M7 3c0 5 8 6 8 9s-8 4-8 9M15 3c0 5-8 6-8 9"/><path d="M19 9v6M16 12h6"/>`,
    "hourglass-minus": `<path d="M6 3h10M6 21h10M7 3c0 5 8 6 8 9s-8 4-8 9M15 3c0 5-8 6-8 9"/><path d="M16 12h6"/>`,
    spark: `<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18"/><circle cx="12" cy="12" r="2"/>`,
    infection: `<circle cx="12" cy="12" r="3"/><circle cx="12" cy="4.5" r="1.5"/><circle cx="5.5" cy="16" r="1.5"/><circle cx="18.5" cy="16" r="1.5"/><path d="M12 6v3M7 15l2.5-1.5M17 15l-2.5-1.5"/>`,
    skull: `<path d="M5 11a7 7 0 0 1 14 0v3l-2 1v3H7v-3l-2-1z"/><circle cx="9.5" cy="11.5" r="1.5"/><circle cx="14.5" cy="11.5" r="1.5"/><path d="M10 18v-2M14 18v-2M3 21c3-1 6-1 9 0s6 1 9 0"/>`,
    mask: `<path d="M4 6c5-2 11-2 16 0v5c0 5-4 9-8 10-4-1-8-5-8-10z"/><path d="M7 11c1-1 3-1 4 0M13 11c1-1 3-1 4 0M9 16c2 1 4 1 6 0"/>`,
    mist: `<path d="M3 8h12M7 12h14M3 16h11M9 20h10M17 8h2"/>`,
    twin: `<circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M3 20c0-3 2-5 5-5s5 2 5 5M11 20c0-3 2-5 5-5s5 2 5 5"/>`,
    claw: `<path d="M5 20c2-6 2-11 0-16M10 20c1-6 1-11-1-16M15 20c0-6 1-11 4-15"/>`,
    none: `<circle cx="12" cy="12" r="8"/><path d="M8 12h8"/>`,
    banner: `<path d="M6 21V3M6 4h11l-3 4 3 4H6"/>`,
    flame: `<path d="M12 21c-4 0-6-3-6-6 0-4 4-6 4-11 3 2 4 4 4 7 1-1 2-2 2-4 2 2 2 5 2 8 0 3-2 6-6 6z"/><path d="M12 21c-1.5 0-2.5-1-2.5-2.5S12 15 12 15s2.5 2 2.5 3.5S13.5 21 12 21z"/>`,
    crown: `<path d="M4 18h16M4 18L3 7l5 4 4-6 4 6 5-4-1 11"/>`,
    coins: `<ellipse cx="9" cy="7" rx="5" ry="2.5"/><path d="M4 7v4c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5V7"/><ellipse cx="15" cy="14" rx="5" ry="2.5"/><path d="M10 14v4c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5v-4"/>`,
    runes: `<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4"/>`,
    ban: `<circle cx="12" cy="12" r="8"/><path d="M6.5 6.5l11 11"/>`,
    rain: `<path d="M7 14a4 4 0 0 1 .5-8A5 5 0 0 1 17 7a3.5 3.5 0 0 1 0 7z"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3"/>`,
    pin: `<path d="M12 21s-6-6-6-11a6 6 0 0 1 12 0c0 5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>`,
  };
  const svg = (k) => `<svg viewBox="0 0 24 24" ${P} aria-hidden="true">${ICON[k] || ICON.none}</svg>`;

  let lang = localStorage.getItem("bs-rv-lang") || "es";
  let filter = "all";
  let mode = ["review", "app"].includes(localStorage.getItem("bs.review.cnMode2")) ? localStorage.getItem("bs.review.cnMode2") : "prop";
  const appMode = () => mode !== "review";
  let data = null, book = null;
  const L = (o) => (o == null ? "" : typeof o === "string" ? o : o[lang] ?? o.en ?? o.es ?? "");
  const pair = (a) => (lang === "es" ? a[0] : a[1]);
  const esc = (s) => BSNums.withNums(String(s)).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pad = (n) => (n === 100 ? "100" : String(n).padStart(2, "0"));
  const rng = (r) => (r[0] === r[1] ? pad(r[0]) : `${pad(r[0])}–${pad(r[1])}`);
  const hasIssue = (c) => c.audit.some((a) => a.level === "gap" || a.level === "diff");
  const slug = (c) => c.id.replace("condition:", "");

  function dcMeter(dc) {
    const [n, es] = DC[dc] || [0, dc];
    const label = lang === "es" ? `CD ${es}` : `${dc} DC`;
    return `<span class="cn-dc" title="${esc(label)}"><span class="cn-dc-pips" aria-hidden="true">${[1, 2, 3, 4, 5].map((i) => `<i${i <= n ? ' class="on"' : ""}></i>`).join("")}</span>${esc(label)}</span>`;
  }

  function tableHtml(ref) {
    const tb = data.tables[ref];
    if (!tb) return "";
    const rows = tb.rows.map((r) => `<tr${r.name ? "" : ' class="is-missing"'}><th scope="row">${rng(r.range)}</th>
      <td><b>${esc(r.name || L(UI.missing))}</b>${r.name && L(r.text) !== r.name ? `<span>${esc(L(r.text))}</span>` : ""}</td></tr>`).join("");
    return `<details class="cn-table"><summary><span class="cn-die">${tb.die}</span>${esc(L(tb.title))}<small>${tb.rows.length} ${L(UI.results)} · ${L(UI.page)} ${tb.page}</small></summary>
      <table><tbody>${rows}</tbody></table></details>`;
  }

  function block(b) {
    switch (b.kind) {
      case "effect": return `<p class="cn-effect">${esc(L(b.text))}</p>`;
      case "lore": return `<p class="cn-lore">${esc(L(b.text))}</p>`;
      case "mm": return `<p class="cn-note cn-mm"><span class="cn-k">${L(UI.mm)}</span>${esc(L(b.text))}</p>`;
      case "cure": return `<p class="cn-note cn-cure"><span class="cn-k">${L(UI.cure)}</span>${esc(L(b.text))}</p>`;
      case "check": {
        const isSave = /save/i.test(b.test.en);
        return `<div class="cn-check"><span class="cn-k">${L(isSave ? UI.save : UI.check)}</span>
          <div class="cn-check-body"><p class="cn-check-test">${esc(L(b.test))}</p><p class="cn-check-who">${esc(L(b.who))}</p>
          ${b.text ? `<p class="cn-check-more">${esc(L(b.text))}</p>` : ""}</div>${dcMeter(b.dc)}</div>`;
      }
      case "roll": {
        const tref = b.table && (data.tables[b.table] ? L(data.tables[b.table].title) : TABLE_ROLL[b.table] ? pair(TABLE_ROLL[b.table]) : `${L(UI.table)} ${b.table}`);
        return `<div class="cn-roll"><span class="cn-dice">${esc(b.die)}</span><p>${esc(L(b.of))}${b.when ? `<span class="cn-when">${esc(L(b.when))}</span>` : ""}${tref ? `<span class="cn-tref">${esc(tref)}</span>` : ""}</p></div>`;
      }
      case "steps": {
        const tag = b.ordered ? "ol" : "ul";
        return `<div class="cn-steps"><p class="cn-steps-h">${esc(L(b.title))}</p><${tag}>${b.items.map((i) =>
          `<li>${i.label ? `<b>${esc(L(i.label))}</b>` : ""}<span>${esc(L(i.text))}</span></li>`).join("")}</${tag}></div>`;
      }
      case "table": return tableHtml(b.ref);
    }
    return "";
  }

  function card(c) {
    const issue = hasIssue(c);
    const rolls = c.blocks.filter((b) => b.kind === "roll");
    const rest = c.blocks.filter((b) => b.kind !== "roll" && b.kind !== "table");
    const tables = c.blocks.filter((b) => b.kind === "table");
    const affects = c.affects.map((a) => `<li>${pair(AFFECTS[a])}</li>`).join("");
    const audit = c.audit.map((a) => `<li class="is-${a.level}"><span class="cn-mark">${pair(AUDIT[a.level])}</span>${esc(L(a.text))}</li>`).join("");
    const text = book && book[c.id];
    return `<article class="cn-card tone-${c.tone}${issue ? " has-issue" : ""}" id="${slug(c)}" data-issue="${issue}">
      <header class="cn-side">
        <p class="cn-range"><span class="cn-pct">d%</span>${rng(c.range)}</p>
        <p class="cn-odds">${c.range[1] - c.range[0] + 1}%</p>
        <span class="cn-icon">${svg(c.icon)}</span>
        ${affects ? `<p class="cn-aff-h">${L(UI.affects)}</p><ul class="cn-aff">${affects}</ul>` : ""}
      </header>
      <div class="cn-body">
        <h2 class="cn-name">${esc(c.name)}<a class="cn-page" href="#${slug(c)}">${L(UI.page)} ${c.page}</a></h2>
        ${c.author ? `<p class="cn-author">${L(UI.by)} ${esc(c.author)}</p>` : ""}
        <p class="cn-summary">${esc(L(c.summary))}</p>
        ${rolls.length ? `<div class="cn-rolls">${rolls.map(block).join("")}</div>` : ""}
        ${rest.length ? `<div class="cn-blocks">${rest.map(block).join("")}</div>` : c.blocks.length ? "" : `<p class="cn-lore">${L(UI.none)}</p>`}
        ${tables.map(block).join("")}
        <section class="cn-audit${issue ? " is-open" : ""}"><h3>${L(UI.audit)}</h3><ul>${audit}</ul></section>
        ${text ? `<details class="cn-book"><summary>${L(UI.book)}</summary><p lang="en">${esc(text).replace(/\n\n/g, "</p><p lang=\"en\">").replace(/\*([^*]+)\*/g, "<i>$1</i>")}</p></details>` : ""}
      </div>
    </article>`;
  }

  /* «Como en la app»: la sección y la ficha las pinta el código de la app (review/app-card.js). */
  function appCard(c) {
    const issue = hasIssue(c);
    const audit = c.audit.map((a) => `<li class="is-${a.level}"><span class="cn-mark">${pair(AUDIT[a.level])}</span>${esc(L(a.text))}</li>`).join("");
    const text = book && book[c.id];
    return `<article class="cn-card cn-appcard tone-${c.tone}${issue ? " has-issue" : ""}" id="${slug(c)}" data-issue="${issue}">
      <header class="cn-side">
        <p class="cn-range"><span class="cn-pct">d%</span>${rng(c.range)}</p>
        <p class="cn-odds">${c.range[1] - c.range[0] + 1}%</p>
        <span class="cn-icon">${svg(c.icon)}</span>
      </header>
      <div class="cn-body">
        <h2 class="cn-name">${esc(c.name.replace(/\s+by\s+.+$/, ""))}<a class="cn-page" href="#${slug(c)}">${L(UI.page)} ${c.page}</a></h2>
        ${c.author ? `<p class="cn-author">${L(UI.by)} ${esc(c.author)}</p>` : ""}
        <div class="cn-app" data-app-cond="${c.range[0]}"><p class="cn-loading">${L(UI.loading)}</p></div>
        <details class="cn-audit-d"${issue ? "" : ""}><summary>${L(UI.audit)}${issue ? ` <span class="cn-dot"></span>` : ""}</summary><ul class="cn-audit-l">${audit}</ul></details>
        ${text ? `<details class="cn-book"><summary>${L(UI.book)}</summary><p lang="en">${esc(text).replace(/\n\n/g, "</p><p lang=\"en\">").replace(/\*([^*]+)\*/g, "<i>$1</i>")}</p></details>` : ""}
      </div>
    </article>`;
  }

  async function paintOne(slot, act = null) {
    const n = +slot.dataset.appCond, preview = mode === "prop";
    const r = await (act ? BSAppCard.act(n, { preview, ...act }) : BSAppCard.condition(n, { preview, reroll: act === null && slot.dataset.reroll === "1" }))
      .catch((err) => { console.error(err); return null; });
    delete slot.dataset.reroll;
    if (!r) { slot.innerHTML = `<p class="cn-loading">—</p>`; return; }
    const random = /derived-row|class="cond-top"|class="cc"/.test(r.roll);
    const quiet = /is-quiet/.test(r.roll);
    const none = /^no condition$/i.test(r.name);
    slot.innerHTML = `<div class="cn-app-col cn-at-roll"><p class="cn-app-h">${L(UI.atRoll)}${random ? `<button type="button" class="cn-reroll" data-reroll="${n}">${L(UI.reroll)}</button>` : ""}</p>
        <div class="chamber cn-chamber" data-state="setup"><div class="chamber-body">${quiet ? `<p class="cn-loading">${L(UI.noRoll)}</p>` : r.roll}</div></div>${r.inhab ? `<p class="cn-app-h cn-app-h2">${L(UI.atRollInhab)}</p><div class="chamber cn-chamber" data-state="setup"><div class="chamber-body">${r.inhab}</div></div>` : ""}${wildAll(n)}</div>
      <div class="cn-app-col cn-at-play"><p class="cn-app-h">${L(UI.atPlay)}</p>
        <div class="chamber cn-chamber" data-state="playing"><div class="play-panel tab-room"><div class="manifest">${r.play || `<p class="cn-loading">${L(none ? UI.noPlayNone : UI.noPlay)}</p>`}</div></div></div>
        <p class="cn-app-h">${L(UI.atCard)}</p>${r.card || `<p class="cn-loading">${L(UI.noCard)}</p>`}</div>`;
  }

  /* Wild Magic: los 100 resultados de la Tabla 3.1, para revisarlos (solo en esta página). */
  let wildTable = null;
  fetch("../../data/table-3-1.json").then((r) => r.json()).then((t) => { wildTable = t; }).catch(() => {});
  function wildAll(n) {
    if (n < 12 || n > 16 || !wildTable) return "";
    const rows = [];
    for (let i = 1; i <= 100; i++) {
      const e = wildTable.results[String(i)], last = rows[rows.length - 1];
      if (last && last.name === e.result) last.to = i; else rows.push({ from: i, to: i, name: e.result, page: e.page, note: wildTable.fx?.[String(i)]?.note });
    }
    const gap = (x) => /^to review$/i.test(x);
    return `<details class="cn-wild"><summary>${L(UI.wildAll)}</summary><table><tbody>${rows.map((x) => `<tr${gap(x.name) ? ' class="is-gap"' : ""}><th>${rng([x.from, x.to])}</th>
      <td><b>${esc(gap(x.name) ? L(UI.mmDecides) : x.name)}</b> <span class="cn-page-s">p. ${x.page}</span><span>${esc(gap(x.name) ? L(UI.mmDecidesNote) : L(x.note))}</span></td></tr>`).join("")}</tbody></table></details>`;
  }

  let fillRun = 0;
  async function fillApp() {
    const run = ++fillRun;
    if (!window.BSAppCard) await new Promise((r) => window.addEventListener("bs-app-card", r, { once: true }));
    await BSAppCard.ready;
    for (const slot of document.querySelectorAll("[data-app-cond]")) {
      if (run !== fillRun) return;
      await paintOne(slot);
    }
  }

  function strip() {
    const el = document.querySelector(".cn-strip");
    el.innerHTML = data.conditions.map((c) => {
      const w = c.range[1] - c.range[0] + 1;
      return `<a role="listitem" href="#${slug(c)}" class="cn-seg tone-${c.tone}${hasIssue(c) ? " has-issue" : ""}" style="flex-grow:${w}"
        aria-label="${esc(c.name)}, ${rng(c.range)}"><span class="cn-seg-tip">${esc(c.name)}<b>${rng(c.range)}</b></span></a>`;
    }).join("");
  }

  function render() {
    // Como en la app, el idioma es el de la app (el ES/EN de la barra de arriba); en la ficha de revisión, el de esta página.
    lang = appMode() ? (localStorage.getItem("bs.lang") || "es") : localStorage.getItem("bs-rv-lang") || "es";
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-t]").forEach((n) => (n.textContent = L(UI[n.dataset.t])));
    document.querySelectorAll("[data-t-label]").forEach((n) => n.setAttribute("aria-label", L(UI[n.dataset.tLabel])));
    document.querySelectorAll("[data-filter]").forEach((b) => { b.textContent = L(UI[b.dataset.filter]); b.setAttribute("aria-pressed", b.dataset.filter === filter); });
    document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === lang));
    document.querySelectorAll("[data-mode]").forEach((b) => { b.textContent = L(UI[b.dataset.mode]); b.setAttribute("aria-pressed", b.dataset.mode === mode); });
    document.querySelector(".rv-lede").textContent = L(mode === "prop" ? UI.ledeProp : mode === "app" ? UI.ledeApp : UI.lede);
    document.body.classList.toggle("cn-mode-app", appMode());
    if (!data) return;
    const issues = data.conditions.filter(hasIssue).length;
    document.querySelector(".cn-tally").textContent = UI.tally[lang](data.conditions.length, issues);
    strip();
    const list = data.conditions.filter((c) => filter === "all" || (filter === "issues") === hasIssue(c));
    document.querySelector(".cn-list").innerHTML = list.map(appMode() ? appCard : card).join("");
    if (appMode()) fillApp();
  }

  document.addEventListener("click", (ev) => {
    const f = ev.target.closest("[data-filter]");
    if (f) { filter = f.dataset.filter; render(); }
    const l = ev.target.closest("[data-lang]");
    if (l) { lang = l.dataset.lang; localStorage.setItem("bs-rv-lang", lang); render(); }
    const m = ev.target.closest("[data-mode]");
    if (m) { mode = m.dataset.mode; localStorage.setItem("bs.review.cnMode2", mode); render(); }
    const rr = ev.target.closest("[data-reroll]");
    if (rr) { const slot = rr.closest("[data-app-cond]"); slot.dataset.reroll = "1"; paintOne(slot); }
    // Lo que la app deja hacer aquí (tirar en partida, elegir pieza) lo hace la app; abrir fichas no (no hay ventana).
    const act = ev.target.closest(".cn-app [data-action]");
    if (act) {
      ev.preventDefault();
      const a = act.dataset.action;
      // Cualquier acción de la app (salvo abrir fichas, que aquí no tienen ventana) la hace la app.
      if (a !== "info") paintOne(act.closest("[data-app-cond]"), { action: a, key: act.dataset.key, value: act.dataset.n });
    }
  });
  document.addEventListener("change", (ev) => {
    const c = ev.target.closest(".cn-app input[data-choice]");
    if (c) paintOne(c.closest("[data-app-cond]"), { choice: c.dataset.choice, value: c.value });
  });

  render();
  fetch("conditions.json", { cache: "no-cache" }).then((r) => r.json()).then((d) => {
    data = d; render();
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    if (window.BSReview) BSReview.loadSecret("libro.enc.json").then((b) => { book = b; render(); }).catch(() => {});
  });
})();
