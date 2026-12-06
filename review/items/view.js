/* Vista de revisión: todos los ítems del capítulo 4 (pp. 166–229) con el formato de ficha propuesto
   y la auditoría contra el libro. items.json lleva resúmenes propios en es/en (en claro);
   el texto íntegro del libro va cifrado en book-text.enc.json. */
(function () {
  const L = (o) => (o == null ? "" : typeof o === "string" ? o : o[lang] ?? o.es ?? "");
  const h = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const em = (s) => h(s).replace(/\*([^*]+)\*/g, "<em>$1</em>");
  const UI = {
    title: { es: "Ítems", en: "Items" },
    lede: { es: "Todo lo que se puede encontrar, fabricar o ganar en el Laberinto, del capítulo 4 del libro. Cada ficha dice primero qué es, luego cómo funciona en juego y qué cobra, y al final de dónde sale y lo que la app tiene distinto al libro.",
            en: "Everything that can be found, crafted or won in the Maze, from chapter 4 of the book. Each card says what it is, then how it works in play and what it costs, and at the end where it comes from and what the app has that differs from the book." },
    search: { es: "Buscar un ítem", en: "Search an item" },
    onlyIssues: { es: "Solo con hallazgos", en: "Only with findings" },
    bookAll: { es: "Mostrar el texto del libro", en: "Show the book text" },
    findings: { es: "Lo que encontré", en: "What I found" },
    how: { es: "Cómo funciona", en: "How it works" }, cost: { es: "Lo que cobra", en: "What it costs" },
    steps: { es: "Si lo lleva un Incursor", en: "If a Raider wears it" },
    made: { es: "Hecho de", en: "Made of" }, where: { es: "Dónde se consigue", en: "Where to find it" },
    recipe: { es: "Receta", en: "Recipe" }, from: { es: "Se forma con", en: "Made from" },
    tables: { es: "Sale en las tablas", en: "Rolled on tables" }, rooms: { es: "Sale en las salas", en: "Found in rooms" },
    audit: { es: "Contra el libro", en: "Against the book" },
    book: { es: "Texto del libro (inglés)", en: "Book text" }, bookLocked: { es: "No se pudo descifrar el texto del libro.", en: "Could not decrypt the book text." },
    webNow: { es: "Hoy la app muestra", en: "The app shows today" },
    roll: { es: "Tirada", en: "Roll" }, material: { es: "Material", en: "Material" }, effect: { es: "Efecto del material", en: "Material effect" },
    approx: { es: "Clase por analogía", en: "Class by analogy" },
    t410: { es: "Tabla 4.10 · Frutos de las Maravillas", en: "Table 4.10 · Fruits of Wonder" },
    t410note: { es: "★ característica al azar (1d6) · ✦ maldición: no se regenera; solo la quita un deseo, milagro o disyunción.", en: "★ random ability (1d6) · ✦ curse: cannot be regenerated; only wish, miracle or disjunction removes it." },
    empty: { es: "Nada coincide. Borra la búsqueda o quita el filtro.", en: "Nothing matches. Clear the search or the filter." },
    fragile: { es: "Frágil", en: "Fragile" }, magic: { es: "Mágico", en: "Magic" },
    count: { es: (n, f) => `${n} fichas · ${f} con hallazgos`, en: (n, f) => `${n} cards · ${f} with findings` },
  };
  const GROUPS = [
    ["magic", "Objetos mágicos", "Magic items", "pp. 207–217"],
    ["component", "Componentes del Arma Definitiva", "Ultimate Weapon components", "pp. 218–229"],
    ["combo", "Combinaciones", "Combinations", "pp. 220–228"],
    ["material-special", "Materiales especiales", "Special materials", "pp. 198–206"],
    ["material-common", "Materiales comunes", "Common materials", "pp. 189–198"],
    ["weapon", "Armas", "Weapons", "Tabla 4.8 · pp. 183–185"],
    ["armor", "Armaduras", "Armor", "Tabla 4.7 · pp. 181–182"],
    ["forage", "Forrajeo", "Foraging", "Tabla 4.2 · pp. 172–174"],
    ["clothing", "Ropa", "Clothing", "Tabla 4.6 · p. 179"],
    ["tool", "Equipo y herramientas", "Gear and tools", "Tabla 4.9 · pp. 186–188"],
    ["trinket", "Baratijas", "Trinkets", "Tabla 4.1 · pp. 168–171"],
  ];
  const RAR = { common: ["Común", "Common"], uncommon: ["Poco común", "Uncommon"], rare: ["Raro", "Rare"], "very-rare": ["Muy raro", "Very rare"], legendary: ["Legendario", "Legendary"], artifact: ["Artefacto", "Artifact"] };
  const STAT = { hp: ["PV", "HP"], hardness: ["Dureza", "Hardness"], damage: ["Daño", "Damage"], dtype: ["Tipo", "Type"], size: ["Tamaño", "Size"], craft: ["Fabricar", "Craft"],
    range: ["Alcance", "Range"], roll: ["Tirada", "Roll"], yield: ["Se obtiene", "Yield"], class: ["Clase", "Class"], bonus: ["Bono Agnostic", "Agnostic bonus"] };
  const LEVEL = { gap: ["Falta en la app", "Missing in the app"], data: ["Dato a corregir", "Data to fix"], book: ["Errata del libro", "Book erratum"], ok: ["Coincide", "Matches"] };
  const SET = { air: ["Aire", "Air"], fire: ["Fuego", "Fire"], earth: ["Tierra", "Earth"], water: ["Agua", "Water"], thirteenth: ["Decimotercero", "Thirteenth"] };
  const ELEM = { Permanence: ["Permanencia", "Permanence"], Power: ["Poder", "Power"], Renewal: ["Renovación", "Renewal"], "Thirteenth Component": ["Decimotercer componente", "Thirteenth component"] };
  const KIND = { magic: ["Objeto mágico", "Magic item"], component: ["Componente", "Component"], combo: ["Combinación", "Combination"], "material-special": ["Material especial", "Special material"],
    "material-common": ["Material común", "Common material"], weapon: ["Arma", "Weapon"], armor: ["Armadura", "Armor"], forage: ["Planta", "Plant"] };
  const two = (pair) => pair[lang === "en" ? 1 : 0];
  const t = (k) => L(UI[k]);
  const BLOCK = { Description: ["Descripción", "Description"], Uses: ["Usos", "Uses"], Special: ["Especial", "Special"], "Main Components": ["Componentes", "Main components"],
    "Possible locations": ["Dónde", "Possible locations"], "Possible Locations": ["Dónde", "Possible locations"], Note: ["Nota", "Note"], Notes: ["Nota", "Notes"] };

  let lang = localStorage.getItem("bs-rv-lang") || "es";
  let q = "", onlyIssues = false, showBook = false, data = null, book = null, bookErr = false;
  const issues = (it) => (it.audit || []).filter((a) => a.level !== "ok").length;
  const auditOf = (it) => {
    if (it.audit && it.audit.length) return it.audit;
    const ta = data.table_audit;
    if (it.group === "weapon") return [...(["Flail", "Spiked Chain"].includes(it.name) ? ta["table:4.8"] : []), ...(it.approx ? ta["table:weapons"] : [])];
    if (it.group === "armor") return [...(it.name === "Magical heavy armor" ? [ta["table:4.7"][0]] : it.name === "Ring mail" ? [ta["table:4.7"][1]] : []), ...(it.name === "Wooden armor" ? ta["table:armor"] : [])];
    return [];
  };
  const chips = (it) => {
    const s = (it.stats || []).filter((x) => x.v);
    if (!s.length) return "";
    return `<div class="it-stats">${s.map((x) => `<div class="it-stat it-stat-${x.k}"><span>${h(two(STAT[x.k] || [x.k, x.k]))}</span><strong>${h(L(x.v))}</strong></div>`).join("")}</div>`;
  };
  const list = (title, arr, cls = "") => (arr && arr.length ? `<section class="it-block ${cls}"><h4>${h(title)}</h4><ul>${arr.map((x) => `<li>${h(L(x))}</li>`).join("")}</ul></section>` : "");
  const audits = (arr) => (arr.length ? `<section class="it-audit"><h4>${t("audit")}</h4><ul>${arr.map((a) => `<li class="lv-${a.level}"><span class="it-lv">${h(two(LEVEL[a.level]))}</span><span>${h(L(a.text))}${a.where ? ` <em>${h(a.where)}</em>` : ""}</span></li>`).join("")}</ul></section>` : "");
  const bookText = (id) => {
    if (!showBook) return "";
    if (bookErr) return `<p class="it-book-err">${t("bookLocked")}</p>`;
    if (!book) return `<p class="it-book-err">…</p>`;
    const blocks = book.text[id];
    if (!blocks) return "";
    return `<details class="it-book" open><summary>${t("book")}</summary>${blocks.map(([k, v]) => k.startsWith("- ")
      ? `<p class="it-book-li"><b>${h(k.slice(2))}:</b> ${em(v)}</p>` : `<p>${k ? `<b>${h(two(BLOCK[k] || [k, k]))}.</b> ` : ""}${em(v)}</p>`).join("")}${id === "magic:fruits-of-wonder" && book.text["table:4.10"]
      ? `<p><b>Table 4.10.</b></p>${Object.entries(book.text["table:4.10"]).map(([r, v]) => `<p class="it-book-li"><b>${h(r)}</b> ${h(v)}</p>`).join("")}` : ""}</details>`;
  };
  const head = (it, kind, extra = "") => {
    const rar = it.rarity ? `<span class="it-rar">${h(two(RAR[it.rarity]))}</span>` : "";
    return `<header class="it-head"><p class="it-kind">${h(kind)}${rar ? " · " + rar : ""} · p. ${h(it.page)}</p>
      <h3 class="it-name">${h(it.name)}</h3>${extra}</header>`;
  };

  function card(it) {
    if (it.group === "weapon") return weapon(it);
    if (it.group === "armor") return armor(it);
    if (["clothing", "tool", "trinket"].includes(it.group)) return listing(it);
    let sub = "";
    if (it.category) sub = L(it.category);
    if (it.element) sub = `${two(ELEM[it.element] || [it.element, it.element])} · ${two(SET[it.set])}`;
    if (it.group === "combo") sub = `${two(SET[it.set])}`;
    const kind = two(KIND[it.group]);
    const seals = [it.group === "magic" ? `<span class="it-seal">${t("magic")}</span>` : "", it.fragile ? `<span class="it-seal is-fragile">${t("fragile")}</span>` : ""].join("");
    const facts = [
      it.combo ? [t("from"), it.combo.join(" + ")] : null,
      it.recipe ? [t("recipe"), L(it.recipe)] : null,
      it.made ? [t("made"), L(it.made)] : null,
      it.where ? [t("where"), L(it.where)] : null,
    ].filter(Boolean);
    const found = [...(it.found || []).map((x) => `<span class="it-tag">${h(x.replace(/^C /, "C "))}</span>`), ...(it.rooms || []).map((x) => `<span class="it-tag is-room">${h(x)}</span>`)];
    const web = it.web && (it.web.category || it.web.uses) ? `<p class="it-web"><span>${t("webNow")}:</span> ${h(it.web.category ? `${it.web.category} · ${it.web.rarity}` : (lang === "es" ? it.web.uses_es : it.web.uses) + ".")}</p>` : "";
    const fruits = it.table410 ? `<section class="it-block it-t410"><h4>${t("t410")}</h4><p class="it-t410-note">${t("t410note")}</p><ol>${it.table410.map((r) => `<li class="k-${r.kind}"><span class="it-roll">${h(r.roll)}</span><span class="it-mark">${r.kind === "stat" ? "★" : "✦"}</span><span>${h(L(r.text))}</span></li>`).join("")}</ol></section>` : "";
    return `<article class="it-card g-${it.group}${it.rarity ? ` rarity-${it.rarity}` : ""}${it.table410 ? " is-wide" : ""}" id="${h(it.id)}">
      ${head(it, kind, `${sub ? `<p class="it-sub">${h(sub)}</p>` : ""}${seals ? `<p class="it-seals">${seals}</p>` : ""}`)}
      ${chips(it)}
      <p class="it-sum">${h(L(it.summary))}</p>
      ${list(t("how"), it.fx, "is-how")}
      ${it.steps && it.steps.length ? `<section class="it-block is-steps"><h4>${t("steps")}</h4><ol>${it.steps.map((x) => `<li>${h(L(x))}</li>`).join("")}</ol></section>` : ""}
      ${list(t("cost"), it.cost, "is-cost")}
      ${fruits}
      ${facts.length ? `<dl class="it-facts">${facts.map(([k, v]) => `<dt>${h(k)}</dt><dd>${h(v)}</dd>`).join("")}</dl>` : ""}
      ${found.length ? `<div class="it-found"><span>${t("tables")}</span>${found.join("")}</div>` : ""}
      ${web}
      ${audits(auditOf(it))}
      ${bookText(it.id)}
    </article>`;
  }

  function weapon(it) {
    const s = Object.fromEntries(it.stats.map((x) => [x.k, x.v]));
    const pen = (m) => m.pen ? `<b class="it-pen">${m.pen}</b>` : "";
    return `<article class="it-card g-weapon" id="${h(it.id)}">
      ${head(it, two(KIND.weapon), `<p class="it-sub">${h(L(s.size))} · ${h(L(s.dtype))}</p>`)}
      <div class="it-die"><strong>${h(s.damage)}</strong><span>${h(L(s.craft))}${it.approx ? ` · <em class="it-approx" title="${h(L(it.approxNote))}">${t("approx")}</em>` : ""}</span></div>
      <table class="it-mats"><thead><tr><th>${t("roll")}</th><th>${t("material")}</th><th>${t("effect")}</th></tr></thead><tbody>
        ${it.materials.map((m) => `<tr><td class="it-roll">${h(m.rolls)}</td><td>${h(m.m)}</td><td>${pen(m)}${m.fragile ? `<span class="it-seal is-fragile">${t("fragile")}</span>` : ""} ${h(L(m.note))}</td></tr>`).join("")}
      </tbody></table>
      ${audits(auditOf(it))}
    </article>`;
  }
  function armor(it) {
    const s = Object.fromEntries(it.stats.map((x) => [x.k, x.v]));
    return `<article class="it-card g-armor" id="${h(it.id)}">
      ${head(it, two(KIND.armor), it.magic ? `<p class="it-seals"><span class="it-seal">${t("magic")}</span></p>` : "")}
      <div class="it-die"><strong>${h(s.bonus)}</strong><span>${h(L(s.class))}</span></div>
      ${it.materials.length ? `<p class="it-armat">${it.materials.map((m) => `<span class="it-tag"><b>${h(m.rolls)}</b> ${h(m.m)}</span>`).join("")}</p>` : ""}
      ${audits(auditOf(it))}
    </article>`;
  }
  function listing(it) {
    return `<article class="it-card is-list g-${it.group}" id="${h(it.id)}">
      <header class="it-head"><p class="it-kind">${h(it.name)} · p. ${h(it.page)}</p></header>
      <p class="it-sum">${h(L(it.note))}</p>
      <ol class="it-rows">${it.rows.map((r) => `<li><span class="it-roll">${h(r.rolls)}</span><span>${h(r.name.replace(/^\*+/, ""))}${r.mark ? ` <em class="it-mark-note">${h(L(r.mark))}</em>` : ""}</span></li>`).join("")}</ol>
      ${audits(it.audit || [])}
    </article>`;
  }

  function match(it) {
    if (onlyIssues && !auditOf(it).some((a) => a.level !== "ok")) return false;
    if (!q) return true;
    const blob = JSON.stringify(it).toLowerCase();
    return q.split(/\s+/).every((w) => blob.includes(w));
  }

  function render() {
    document.documentElement.lang = lang;
    const main = document.querySelector(".rv-main");
    const items = data.items.filter(match);
    const total = data.items.length, withF = data.items.filter((i) => auditOf(i).some((a) => a.level !== "ok")).length;
    const ga = data.global_audit;
    main.innerHTML = `
      <div class="it-top">
        <div><h1 class="rv-title">${t("title")}</h1><p class="rv-lede">${t("lede")}</p></div>
        <div class="it-lang" role="group"><button type="button" data-lang="es" aria-pressed="${lang === "es"}">ES</button><button type="button" data-lang="en" aria-pressed="${lang === "en"}">EN</button></div>
      </div>
      <section class="it-findings"><h2>${t("findings")}</h2><ol>${ga.map((a) => `<li class="lv-${a.level}"><span class="it-lv">${h(two(LEVEL[a.level]))}</span><span>${h(L(a.text))}${a.where ? ` <em>${h(a.where)}</em>` : ""}</span></li>`).join("")}</ol></section>
      <div class="it-bar">
        <input type="search" class="it-q" placeholder="${t("search")}" value="${h(q)}" aria-label="${t("search")}">
        <label class="it-check"><input type="checkbox" data-f="issues" ${onlyIssues ? "checked" : ""}> ${t("onlyIssues")}</label>
        <label class="it-check"><input type="checkbox" data-f="book" ${showBook ? "checked" : ""}> ${t("bookAll")}</label>
        <span class="it-count">${L(UI.count)(total, withF)}</span>
      </div>
      <div class="it-layout">
        <nav class="it-toc">${GROUPS.map(([g, es, en]) => { const n = items.filter((i) => i.group === g).length; return n ? `<a href="#grp-${g}">${h(lang === "en" ? en : es)} <span>${n}</span></a>` : ""; }).join("")}</nav>
        <div class="it-groups">${items.length ? GROUPS.map(([g, es, en, pages]) => {
          const its = items.filter((i) => i.group === g);
          return its.length ? `<section class="it-group" id="grp-${g}"><h2 class="it-gtitle">${h(lang === "en" ? en : es)} <small>${h(pages)}</small></h2><div class="it-grid">${its.map(card).join("")}</div></section>` : "";
        }).join("") : `<p class="rv-empty">${t("empty")}</p>`}</div>
      </div>`;
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-lang]");
    if (b) { lang = b.dataset.lang; localStorage.setItem("bs-rv-lang", lang); render(); }
  });
  document.addEventListener("change", async (e) => {
    const f = e.target.dataset.f;
    if (f === "issues") { onlyIssues = e.target.checked; render(); }
    if (f === "book") {
      showBook = e.target.checked; render();
      if (showBook && !book && !bookErr) {
        try { book = await BSReview.loadSecret("book-text.enc.json"); } catch (err) { bookErr = true; }
        render();
      }
    }
  });
  let timer;
  document.addEventListener("input", (e) => {
    if (!e.target.classList.contains("it-q")) return;
    clearTimeout(timer);
    timer = setTimeout(() => { q = e.target.value.trim().toLowerCase(); const pos = e.target.selectionStart; render(); const i = document.querySelector(".it-q"); i.focus(); i.setSelectionRange(pos, pos); }, 180);
  });

  fetch("items.json", { cache: "no-cache" }).then((r) => r.json()).then((d) => { data = d; render(); });
})();
