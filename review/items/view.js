/* Vista de revisión: todos los ítems del capítulo 4 (pp. 166–229) con el formato de ficha propuesto
   y la auditoría contra el libro. items.json lleva resúmenes propios en es/en (en claro);
   el texto íntegro del libro va cifrado en book-text.enc.json. */
(function () {
  const L = (o) => (o == null ? "" : typeof o === "string" ? o : o[lang] ?? o.es ?? "");
  const h = (s) => BSNums.withNums(String(s ?? "")).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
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
    modeCards: { es: "Todas las fichas", en: "All cards" }, modeRoom: { es: "En la sala: hoy y propuesta", en: "In the room: today and proposal" },
    roomLede: { es: "Salas generadas en la app con cada tipo de botín. A la izquierda, la ventana que se abre hoy al pulsar el ítem; a la derecha, la propuesta con el formato de las fichas. La propuesta se arma con los mismos datos de esta pestaña.",
                en: "Rooms generated in the app with each kind of loot. Left, the window that opens today when you tap the item; right, the proposal in the card format, built from this tab's data." },
    modeLog: { es: "Al registrar las tiradas", en: "When rolls are logged" },
    logLede: { es: "Cómo se ve cada tipo de botín ya tirado: en el árbol de tiradas antes de entrar, en la tarjeta Botín de La sala y en la pestaña Extraer. Arriba, hoy; abajo, la propuesta: el nombre queda limpio y el material pasa a un sello con su rareza, seguido de hasta cuatro fichas cortas con lo que cambia en juego (rojo cobra, verde da). Las capturas son de la app real con la propuesta encima, así que los ítems salen al azar.",
              en: "How each kind of rolled loot looks: in the roll tree before entering, in La sala's Loot card and in the Extract tab. Top, today; below, the proposal: a clean name, the material as a seal with its rarity, then up to four short chips with what changes in play (red costs, green gives). Shots are of the real app with the proposal overlaid, so items are random." },
    modeQty: { es: "Cantidades y cadáveres", en: "Amounts and corpses" },
    qtyLede: { es: "Todo lo que sale en una sala, no solo el botín suelto: cadáveres, Incursores vivos con su equipo, lo que se recoge por enemigo derrotado, provisiones, agua, forrajeo, vetas y reliquias. Arriba, hoy; abajo, la propuesta, montada encima de la app real. La cantidad va siempre a la izquierda y en la misma columna, como la lista de tropa de Habitantes: el 1 en gris, «DM» si lo pone el Máster y el dado si nadie lo ha tirado. Lo suelto va agrupado por tipo con su total. Los cadáveres son solo su número (lo que llevan se pregunta y se ve en Extraer) y los Incursores vivos cuentan como enemigos en Habitantes.",
              en: "Everything a room yields, not only loose loot: corpses, live Raiders with their gear, loot per enemy defeated, supplies, water, foraging, veins and relics. Top, today; below, the proposal on the real app. The amount always sits on the left in one column, like the Inhabitants troop list: 1 in grey, «DM» when the Master sets it, the die when nobody rolled it. Loose loot is grouped by kind with totals. Corpses are just a count (what they carry is asked and shown in Extract) and live Raiders count as enemies in Inhabitants." },
    qtyFindings: { es: "Lo que falla hoy con las cantidades", en: "What goes wrong with amounts today" },
    logFindings: { es: "Lo que se nota al registrar", en: "What shows when logging" },
    vTree: { es: "Árbol de tiradas", en: "Roll tree" }, vRoom: { es: "La sala · Botín", en: "La sala · Loot" }, vExtract: { es: "Extraer", en: "Extract" },
    today: { es: "Hoy", en: "Today" }, proposal: { es: "Propuesta", en: "Proposal" }, roomsToday: { es: "La pestaña Ítems de la sala, hoy", en: "The room's Items tab, today" },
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

  const SAMPLES = [
    ["two-handed-blade-gold", "Two-handed Blade (Gold)", ["Arma de metal común (Tabla 4.8 → 4.3)", "Common-metal weapon (Table 4.8 → 4.3)"]],
    ["pick-blacksteel", "Pick (Blacksteel)", ["Arma de metal especial (4.8 → 4.4)", "Special-metal weapon (4.8 → 4.4)"]],
    ["longbow-sapient-wood", "Longbow (sapient wood)", ["Arma de material especial", "Special-material weapon"]],
    ["two-handed-hammer-inertial-granite", "Two-handed Hammer (inertial granite)", ["Arma de mineral", "Mineral weapon"]],
    ["chain-mail-brass", "Chain mail (Brass)", ["Armadura de metal común (4.7 → 4.3)", "Common-metal armor (4.7 → 4.3)"]],
    ["shield-steel", "Shield (steel)", ["Escudo", "Shield"]],
    ["helmet-bone-or-chitin", "Helmet (bone or chitin)", ["Casco", "Helmet"]],
    ["cuzgulda", "Cuzgulda", ["Arma mágica (4.8 · 98)", "Magic weapon (4.8 · 98)"]],
    ["builder-s-tool-axe", "Builder's Tool (Axe)", ["Botín exclusivo de Deep Tombs", "Deep Tombs exclusive loot"]],
    ["magic-item", "Magic Item", ["Objeto mágico de la Tabla C (99–00)", "Magic item from Table C (99–00)"]],
    ["dipolarite", "Dipolarite", ["Componente del Arma Definitiva (Darkest Cave)", "Ultimate Weapon component (Darkest Cave)"]],
    ["adamantium-1d2-units", "Adamantium (1d2 units)", ["Veta de metal especial (Tabla 4.4)", "Special metal vein (Table 4.4)"]],
    ["silver", "Silver", ["Veta de metal común (Tabla 4.3)", "Common metal vein (Table 4.3)"]],
    ["marble-1d6", "Marble (1d6)", ["Veta de mineral (Tabla 4.5)", "Mineral vein (Table 4.5)"]],
    ["tea-herbs", "Tea herbs", ["Forrajeo (Tabla 4.2)", "Foraging (Table 4.2)"]],
    ["boots-leather", "Boots (Leather)", ["Ropa (Tabla 4.6)", "Clothing (Table 4.6)"]],
    ["jeweler-s-tools", "Jeweler's tools", ["Herramienta (Tabla 4.9)", "Tool (Table 4.9)"]],
  ];
  let mode = location.hash === "#sala" ? "room" : location.hash === "#registro" ? "log" : location.hash === "#cantidades" ? "qty" : "cards";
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

  /* La ficha que abre la app hoy (código de la app, con Agnostic, Solo números e idioma), plegada. */
  const appBox = (it) => `<details class="it-app" data-app-item="${h(it.name)}"><summary>${lang === "en" ? "How the app shows it" : "Como sale en la app"}</summary><div class="it-app-body"></div></details>`;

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
      ${appBox(it)}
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
      ${appBox(it)}
    </article>`;
  }
  function armor(it) {
    const s = Object.fromEntries(it.stats.map((x) => [x.k, x.v]));
    return `<article class="it-card g-armor" id="${h(it.id)}">
      ${head(it, two(KIND.armor), it.magic ? `<p class="it-seals"><span class="it-seal">${t("magic")}</span></p>` : "")}
      <div class="it-die"><strong>${h(s.bonus)}</strong><span>${h(L(s.class))}</span></div>
      ${it.materials.length ? `<p class="it-armat">${it.materials.map((m) => `<span class="it-tag"><b>${h(m.rolls)}</b> ${h(m.m)}</span>`).join("")}</p>` : ""}
      ${audits(auditOf(it))}
      ${appBox(it)}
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

  const LOG = [
    ["armas", "Armas", "Weapons", "05"], ["armaduras", "Armaduras", "Armor", "15"], ["herramientas", "Herramientas", "Tools", "22"],
    ["ropa", "Ropa", "Clothing", "30"], ["forrajeo", "Forrajeo", "Foraging", "35"], ["metal", "Metal común", "Common metal", "55"],
    ["mineral", "Mineral", "Mineral", "60"], ["metal-especial", "Metal especial", "Special metal", "94"],
  ];
  const LOGVIEWS = { armas: ["arbol", "sala"], armaduras: ["arbol", "sala"], herramientas: ["arbol", "sala"], ropa: ["arbol", "sala"], forrajeo: ["arbol", "sala", "extraer"], metal: ["sala", "extraer"], mineral: ["sala", "extraer"], "metal-especial": ["sala", "extraer"] };
  const LOGNOTES = [
    ["El material va pegado al nombre entre paréntesis y en inglés, sin decir qué cambia: «Quarterstaff (bone)» no avisa del −2 al daño ni de que es frágil hasta abrir la ficha.", "The material is glued to the name in brackets with no effect: «Quarterstaff (bone)» does not warn of −2 damage or fragility until the card is opened."],
    ["Un arma mágica vuelta a tirar lleva el sello «Mágico» en el árbol, pero lo pierde al entrar en la sala (La sala e Ítems).", "A re-rolled magic weapon carries the «Magic» seal in the tree but loses it once you enter the room."],
    ["Salen armas de estaño, zinc o cobre (p. ej. «One-handed Hammer (Zinc)»); el libro dice que un metal absurdo para un arma se cambia por hierro. Hoy la app no lo marca.", "Tin, zinc or copper weapons appear (e.g. «One-handed Hammer (Zinc)»); the book says an absurd metal becomes iron. The app does not flag it."],
    ["«Bone or chitin» se queda como texto: no dice que el Máster elige.", "«Bone or chitin» stays as text: it does not say the Master picks."],
    ["Extraer solo pone «Extraer Flint» y el dado: no dice qué pico hace falta (dureza) ni cuántas unidades da cada tirada.", "Extract only says «Extract Flint» and the die: no pick hardness required, no units."],
    ["Extraer también ofrece «Depende de los Habitantes que salgan» y «Magic Item» como si se extrajeran; no son vetas.", "Extract also offers «Depends on the Inhabitants» and «Magic Item» as if they were veins; they are not."],
  ];
  const QTY = [
    ["cadaveres", "Cadáveres frescos", "Fresh corpses", "Botín 47"], ["vaugrelokht", "Incursores vivos y muertos", "Live and dead Raiders", "Sala 13 · Vaugrelokht's Garden"],
    ["old-don", "Incursores que pelean", "Raiders who fight", "Sala 42 · Old Don's Bonfire"], ["deep-tombs", "Por cada enemigo derrotado", "Per enemy defeated", "Sala 08 · Deep Tombs"],
    ["outpost", "Botín de puesto (varias tablas)", "Outpost loot (several tables)", "Sala 20 · Mazeknight Outpost"], ["hitmen", "Botín de puesto", "Outpost loot", "Sala 43 · Hitmen Outpost"],
    ["garden", "Forrajeo y reliquias", "Foraging and relics", "Sala 96 · The Garden"], ["forrajeo", "Forrajeo suelto", "Loose foraging", "Botín 35"],
    ["caves", "Vetas", "Veins", "Sala 22 · Caves"], ["metal-especial", "Metal especial", "Special metal", "Botín 94"],
    ["suministros-agua", "Provisiones", "Supplies", "Botín 65"], ["trap-cube", "Mímicos y provisiones", "Mimics and supplies", "Sala 63 · Trap Cube"],
  ];
  const QTYTREE = ["cadaveres", "forrajeo", "garden", "hitmen", "old-don", "outpost", "trap-cube", "vaugrelokht"];
  const QTYNOTES = [
    ["Al entrar, los cadáveres se deshacen: quedan filas «Cadáver 1 · Provisiones 3» y el equipo de todos mezclado debajo, sin saber de quién es cada cosa.", "On entering, corpses come apart: rows «Corpse 1 · Supplies 3» and everyone's gear mixed below."],
    ["Con Incursores vivos (Old Don) su equipo y sus Provisiones acaban en la tarjeta Habitantes, entre las criaturas.", "With live Raiders (Old Don) their gear and Supplies end up in the Inhabitants card."],
    ["La cantidad sale de tres maneras: «×3» en el árbol, una casilla color hueso a la derecha en La sala (parece para escribir) y nada cuando es 1.", "The amount shows three ways: «×3» in the tree, a bone-coloured box on the right in La sala (looks editable), nothing when it is 1."],
    ["«Fruits (1d6 units)», «Blacksteel (1d2 units)»: el dado de unidades se queda sin tirar dentro del nombre.", "«Fruits (1d6 units)»: the units die stays unrolled in the name."],
    ["Por cada enemigo derrotado salen cuatro filas con el mismo número (Coffin 579, Light armor 579…), que parecen botín ya encontrado; es un tope.", "Per enemy defeated: four rows with the same number (Coffin 579…) that read as found loot; it is a cap."],
    ["«Una unidad de alcohol» lleva el marco dorado de reliquia; «provisiones» sale en minúscula; en Ítems, «Cadáver 1 · Provisiones» aparece como ficha.", "«One unit of alcohol» gets the relic frame; «provisiones» is lowercase; in Items, «Corpse 1 · Supplies» shows up as a tile."],
  ];
  function qtyView() {
    const fig = (cap, src) => `<figure><figcaption>${cap}</figcaption><a href="${src}" target="_blank"><img src="${src}" alt="" loading="lazy"></a></figure>`;
    return `<p class="rv-lede">${t("qtyLede")}</p>
      <section class="it-findings"><h2>${t("qtyFindings")}</h2><ol>${QTYNOTES.map((n) => `<li class="lv-gap"><span class="it-lv">${h(two(LEVEL.gap))}</span><span>${h(two(n))}</span></li>`).join("")}</ol></section>
      ${QTY.map(([k, es, en, where]) => `<section class="it-pair it-log"><h3 class="it-pair-title">${h(lang === "en" ? en : es)} <small>${h(where)}</small></h3>
        <div class="it-log-views">${["sala", "arbol"].filter((v) => v === "sala" || QTYTREE.includes(k)).map((v) => `<div class="it-log-view"><h4>${t(v === "arbol" ? "vTree" : "vRoom")}</h4>
          ${fig(t("today"), `cantidad/hoy-${k}-${v}.png`)}${fig(t("proposal"), `cantidad/prop-${k}-${v}.png`)}</div>`).join("")}</div></section>`).join("")}`;
  }

  function logView() {
    const fig = (cap, src) => `<figure><figcaption>${cap}</figcaption><a href="${src}" target="_blank"><img src="${src}" alt="" loading="lazy"></a></figure>`;
    return `<p class="rv-lede">${t("logLede")}</p>
      <section class="it-findings"><h2>${t("logFindings")}</h2><ol>${LOGNOTES.map((n) => `<li class="lv-gap"><span class="it-lv">${h(two(LEVEL.gap))}</span><span>${h(two(n))}</span></li>`).join("")}</ol></section>
      ${LOG.map(([k, es, en, roll]) => `<section class="it-pair it-log"><h3 class="it-pair-title">${h(lang === "en" ? en : es)} <small>${lang === "en" ? "Loot" : "Botín"} ${roll}</small></h3>
        <div class="it-log-views">${LOGVIEWS[k].map((v) => `<div class="it-log-view is-${v}"><h4>${t(v === "arbol" ? "vTree" : v === "sala" ? "vRoom" : "vExtract")}</h4>
          ${fig(t("today"), `registro/hoy-${k}-${v}.png`)}${fig(t("proposal"), `registro/prop-${k}-${v}.png`)}</div>`).join("")}</div></section>`).join("")}`;
  }

  function roomView() {
    return `<p class="rv-lede">${t("roomLede")}</p>
      <section class="it-rooms"><h2 class="it-gtitle">${t("roomsToday")}</h2><div class="it-room-shots">${["armas", "deep-tombs", "darkest-cave"].map((r) => `<a href="sala/hoy-sala-${r}.png" target="_blank"><img src="sala/hoy-sala-${r}.png" alt="" loading="lazy"></a>`).join("")}</div></section>
      ${SAMPLES.map(([f, name, label]) => `<section class="it-pair"><h3 class="it-pair-title">${h(name)} <small>${h(two(label))}</small></h3>
        <div class="it-pair-cols"><figure><figcaption>${t("today")}</figcaption><img src="sala/hoy-${f}.png" alt="${h(name)}" loading="lazy"></figure>
        <figure><figcaption>${t("proposal")}</figcaption>${window.BSItemsPop ? BSItemsPop.render(name, { lang, inline: true }) : ""}</figure></div></section>`).join("")}`;
  }

  function render() {
    document.documentElement.lang = lang;
    const main = document.querySelector(".rv-main");
    const modes = `<div class="it-modes" role="tablist">${[["cards", t("modeCards")], ["room", t("modeRoom")], ["log", t("modeLog")], ["qty", t("modeQty")]].map(([k, v]) => `<button type="button" role="tab" data-mode="${k}" aria-selected="${mode === k}">${h(v)}</button>`).join("")}</div>`;
    if (mode === "room" || mode === "log" || mode === "qty") {
      main.innerHTML = `<div class="it-top"><div><h1 class="rv-title">${t("title")}</h1></div>
        <div class="it-lang" role="group"><button type="button" data-lang="es" aria-pressed="${lang === "es"}">ES</button><button type="button" data-lang="en" aria-pressed="${lang === "en"}">EN</button></div></div>${modes}${mode === "log" ? logView() : mode === "qty" ? qtyView() : roomView()}`;
      return;
    }
    const items = data.items.filter(match);
    const total = data.items.length, withF = data.items.filter((i) => auditOf(i).some((a) => a.level !== "ok")).length;
    const ga = data.global_audit;
    main.innerHTML = `
      <div class="it-top">
        <div><h1 class="rv-title">${t("title")}</h1><p class="rv-lede">${t("lede")}</p></div>
        <div class="it-lang" role="group"><button type="button" data-lang="es" aria-pressed="${lang === "es"}">ES</button><button type="button" data-lang="en" aria-pressed="${lang === "en"}">EN</button></div>
      </div>
      ${modes}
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
    const m = e.target.closest("[data-mode]");
    if (m) { mode = m.dataset.mode; history.replaceState(null, "", mode === "room" ? "#sala" : mode === "log" ? "#registro" : mode === "qty" ? "#cantidades" : location.pathname); render(); window.scrollTo(0, 0); }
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
  document.addEventListener("toggle", async (e) => {
    const d = e.target;
    if (!d.dataset || !d.dataset.appItem || !d.open) return;
    const body = d.querySelector(".it-app-body");
    if (body.dataset.done) return;
    body.innerHTML = `<p class="it-app-wait">…</p>`;
    if (!window.BSAppCard) await new Promise((r) => window.addEventListener("bs-app-card", r, { once: true }));
    const html = await BSAppCard.html(d.dataset.appItem).catch(() => "");
    body.dataset.done = "1";
    body.innerHTML = html || `<p class="it-app-wait">${lang === "en" ? "The app has no card for this name." : "La app no tiene ficha con este nombre."}</p>`;
  }, true);
  let timer;
  document.addEventListener("input", (e) => {
    if (!e.target.classList.contains("it-q")) return;
    clearTimeout(timer);
    timer = setTimeout(() => { q = e.target.value.trim().toLowerCase(); const pos = e.target.selectionStart; render(); const i = document.querySelector(".it-q"); i.focus(); i.setSelectionRange(pos, pos); }, 180);
  });

  fetch("items.json", { cache: "no-cache" }).then((r) => r.json()).then((d) => { data = d; if (window.BSItemsPop) BSItemsPop.load(d); render(); });
})();
