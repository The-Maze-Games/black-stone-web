/* Propuesta de la ventana de ficha de la sala (la que se abre al pulsar un ítem), con los datos de items.json.
   Recibe el nombre tal como sale en la sala («Knife (Aurorum)», «Chain mail (iron)», «Black Armor», «Zinc»)
   y devuelve el HTML de la ventana con el mismo marco .pop de la app. Lo usan la vista de revisión y las capturas. */
window.BSItemsPop = (function () {
  const h = (s) => (globalThis.BSNums?.withNums ?? String)(String(s ?? "")).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const fold = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/^\*+/, "").replace(/^the\s+|^\(the\)\s+/, "").trim();
  const RAR = { common: ["Común", "Common"], uncommon: ["Poco común", "Uncommon"], rare: ["Raro", "Rare"], "very-rare": ["Muy raro", "Very rare"], legendary: ["Legendario", "Legendary"], artifact: ["Artefacto", "Artifact"] };
  const KIND = { magic: ["Objeto mágico", "Magic item"], component: ["Componente del Arma Definitiva", "Ultimate Weapon component"], combo: ["Combinación del Arma Definitiva", "Ultimate Weapon combination"],
    "material-special": ["Material especial", "Special material"], "material-common": ["Material común", "Common material"], weapon: ["Arma", "Weapon"], armor: ["Armadura", "Armor"], forage: ["Forrajeo", "Foraging"] };
  const W = { how: ["Cómo funciona", "How it works"], cost: ["Lo que cobra", "What it costs"], steps: ["Si lo lleva un Incursor", "If a Raider wears it"], made: ["Hecho de", "Made of"],
    where: ["Dónde", "Where"], recipe: ["Receta", "Recipe"], from: ["Se forma con", "Made from"], magic: ["Mágico", "Magic"], fragile: ["Frágil", "Fragile"], hp: ["PV", "HP"], hard: ["Dureza", "Hardness"],
    pick: ["El objeto mágico lo elige el Máster (Tabla C, p. 167). Estos son los del libro:", "The Maze Master chooses the magic item (Table C, p. 167). These are the book's:"],
    noDesc: ["El libro no describe esta pieza: solo la nombra en su tabla.", "The book does not describe this piece: it only names it in its table."],
    clothing: ["Ropa · Tabla 4.6", "Clothing · Table 4.6"], tool: ["Equipo y herramientas · Tabla 4.9", "Gear and tools · Table 4.9"],
    pending43: ["Falta tirar el metal: Tabla 4.3 (si sale absurdo, hierro).", "Metal still to roll: Table 4.3 (if absurd, iron)."], pending44: ["Falta tirar el metal especial: Tabla 4.4.", "Special metal still to roll: Table 4.4."],
    t410: ["Al comerlo, tira d% en la Tabla 4.10", "When eaten, roll d% on Table 4.10"], close: ["Cerrar", "Close"], yield: ["Se obtiene", "Yield"], dmgPen: ["al daño", "damage"] };
  let data = null, lang = "es";
  const L = (o) => (o == null ? "" : typeof o === "string" ? o : o[lang] ?? o.es);
  const w = (k) => W[k][lang === "en" ? 1 : 0];
  const two = (p) => p[lang === "en" ? 1 : 0];
  const by = (g) => data.items.filter((i) => g.includes(i.group));

  function find(raw) {
    const name = String(raw).replace(/\s*\((?:\d+d\d+(?:[+-]\d+)?|\d+)\s*units?\)\s*$/i, "").trim();
    const tries = [name]; let x = name;
    while (/\s*\([^()]*\)\s*$/.test(x)) { x = x.replace(/\s*\([^()]*\)\s*$/, ""); tries.push(x); }
    const paren = (/\(([^()]*)\)\s*$/.exec(name) || [])[1];
    const mat = (m) => m && by(["material-common", "material-special"]).find((i) => fold(i.name) === fold(m) || (fold(m) === "adamantium" && i.name === "Adamantine"));
    for (const t of tries) {
      const wpn = by(["weapon"]).find((i) => fold(i.name) === fold(t));
      if (wpn) return { item: wpn, material: mat(paren), paren };
      const arm = by(["armor"]).find((i) => fold(t).startsWith(fold(i.name)) || (fold(t) === "ringmail" && i.name === "Ring mail"));
      if (arm) return { item: arm, material: mat(paren), paren };
      const any = data.items.find((i) => !i.rows && i.group !== "weapon" && i.group !== "armor" && (fold(i.name) === fold(t) || (fold(t) === "adamantium" && i.name === "Adamantine")));
      if (any) return { item: any };
    }
    if (/^magic item$/i.test(name)) return { pick: true };
    for (const t of tries) {
      for (const lst of by(["clothing", "tool"])) {
        const r = lst.rows.find((x) => fold(x.name.replace(/\s*\([^()]*\)\s*$/, "")) === fold(t.replace(/^\d+d\d+\s+/, "")) || fold(x.name) === fold(name));
        if (r) return { row: r, list: lst, material: mat(paren), paren };
      }
    }
    return null;
  }

  const list = (title, arr, cls) => (arr && arr.length ? `<section class="pp-block ${cls}"><h3>${h(title)}</h3><ul>${arr.map((x) => `<li>${h(L(x))}</li>`).join("")}</ul></section>` : "");
  const keepFor = (fx, kind) => (fx || []).filter((x) => {
    const es = x.es || "";
    if (/ = /.test(es)) return false; // recetas de aleación: no sirven al abrir un arma o armadura
    return kind === "weapon" ? !/^(Armadura|Escudo)/.test(es) : kind === "armor" ? !/^Arma[ :(]/.test(es) || /escudo/.test(es) : true;
  });

  function body(f) {
    if (f.pick) {
      const RO = ["common", "uncommon", "rare", "very-rare", "legendary", "artifact"];
      const mag = by(["magic"]).slice().sort((a, b) => RO.indexOf(a.rarity) - RO.indexOf(b.rarity));
      return { kind: two(KIND.magic), name: lang === "en" ? "Magic item" : "Objeto mágico", sub: "", page: 167, magic: true,
        html: `<p class="pp-sum">${w("pick")}</p><ul class="pp-pick">${mag.map((i) => `<li class="rarity-${i.rarity}"><span>${h(i.name)}</span><em>${h(two(RAR[i.rarity]))}</em></li>`).join("")}</ul>` };
    }
    if (f.row) {
      const m = f.material, isCl = f.list.group === "clothing";
      const matBox = m ? `<section class="pp-mat${m.rarity ? ` rarity-${m.rarity}` : ""}"><header><span class="pp-mat-name">${h(m.name)}</span> <span class="page">p. ${h(m.page)}</span>
          <span class="pp-vit">${w("hp")} <b>${h(m.stats[0].v.replace("/inch", "/in"))}</b> · ${w("hard")} <b>${h(m.stats[1].v)}</b></span></header>
          <p class="pp-mat-sum">${h(L(m.summary))}</p>${list(w("cost"), m.cost, "is-cost")}</section>` : "";
      const mark = f.row.mark ? `<p class="pp-pending is-quiet">${h(L(f.row.mark))}</p>` : "";
      return { kind: w(isCl ? "clothing" : "tool"), name: f.row.name.replace(/^\*+/, "").replace(/\s*\([^()]*\)\s*$/, ""), sub: f.paren || "", page: f.list.page,
        html: `<p class="pp-roll">${lang === "en" ? "Roll" : "Tirada"} <b>${h(f.row.rolls)}</b></p>${mark || `<p class="pp-sum">${w("noDesc")}</p>`}${matBox}` };
    }
    const it = f.item, m = f.material;
    if (it.group === "weapon" || it.group === "armor") {
      const s = Object.fromEntries(it.stats.map((x) => [x.k, x.v]));
      const isW = it.group === "weapon";
      const row = isW ? it.materials.find((r) => fold(r.m) === fold(f.paren || "")) : null;
      const fromMat = m && isW ? (/al daño \((−\d)\)/.exec((m.fx || []).map((x) => x.es).join(" ")) || [])[1] : null;
      const pen = row && row.pen ? row.pen : fromMat;
      const slot = /^(common|special) metal$/i.exec(f.paren || "");
      const die = isW ? `<div class="pp-die"><strong>${h(s.damage)}${pen ? `<small>${pen}</small>` : ""}</strong><span>${h(L(s.dtype))} · ${h(L(s.size))}<em class="pp-agn">${lang === "en" ? "Damage per Agnostic" : "Daño según Agnostic"}</em></span></div>`
                      : `<div class="pp-die is-armor"><strong>${h(L(s.class))}</strong><span><em class="pp-agn">Agnostic ${h(s.bonus)}</em></span></div>`;
      const matBox = m ? `<section class="pp-mat${m.rarity ? ` rarity-${m.rarity}` : ""}">
          <header><span class="pp-mat-name">${h(m.name)}</span> <span class="page">p. ${h(m.page)}</span>${m.fragile ? ` <span class="pp-seal is-fragile">${w("fragile")}</span>` : ""}
            <span class="pp-vit">${w("hp")} <b>${h(m.stats[0].v.replace("/inch", "/in"))}</b> · ${w("hard")} <b>${h(m.stats[1].v)}</b></span></header>
          <p class="pp-mat-sum">${h(L(m.summary))}</p>
          ${list(w("how"), keepFor(m.fx, it.group), "is-how")}${list(w("cost"), m.cost, "is-cost")}</section>`
        : slot ? `<p class="pp-pending">${w(slot[1].toLowerCase() === "common" ? "pending43" : "pending44")}</p>`
        : row && row.note ? `<p class="pp-pending is-quiet">${h(L(row.note))}</p>` : "";
      return { kind: two(KIND[it.group]), name: it.name, sub: f.paren ? f.paren : "", rarity: m && m.rarity, page: it.page, magic: it.magic,
        html: die + matBox };
    }
    const facts = [it.combo ? [w("from"), it.combo.join(" + ")] : null, it.recipe ? [w("recipe"), L(it.recipe)] : null, it.made ? [w("made"), L(it.made)] : null, it.where ? [w("where"), L(it.where)] : null].filter(Boolean);
    const stats = (it.stats || []).filter((s) => ["hp", "hardness", "damage", "range", "yield"].includes(s.k));
    const lab = { hp: w("hp"), hardness: w("hard"), damage: lang === "en" ? "Damage" : "Daño", range: lang === "en" ? "Range" : "Alcance", yield: w("yield") };
    let html = stats.length ? `<div class="pp-chips">${stats.map((s) => `<div><span>${h(lab[s.k])}</span><strong>${h(L(s.v))}</strong></div>`).join("")}</div>` : "";
    html += `<p class="pp-sum">${h(L(it.summary))}</p>` + list(w("how"), it.fx, "is-how");
    if (it.steps && it.steps.length) html += `<section class="pp-block is-steps"><h3>${w("steps")}</h3><ol>${it.steps.map((x) => `<li>${h(L(x))}</li>`).join("")}</ol></section>`;
    html += list(w("cost"), it.cost, "is-cost");
    if (it.table410) html += `<p class="pp-pending is-quiet">${w("t410")} (${it.table410.length})</p>`;
    if (facts.length) html += `<dl class="pp-facts">${facts.map(([k, v]) => `<dt>${h(k)}</dt><dd>${h(v)}</dd>`).join("")}</dl>`;
    const sub = it.category ? L(it.category) : it.element ? it.element : "";
    return { kind: two(KIND[it.group]), name: it.name, sub, rarity: it.rarity, page: it.page, magic: it.group === "magic", fragile: it.fragile, html };
  }

  function render(raw, opts = {}) {
    lang = opts.lang || lang;
    const f = find(raw);
    if (!f) return "";
    const b = body(f);
    const seals = [b.magic ? `<span class="pp-seal">${w("magic")}</span>` : "", b.fragile ? `<span class="pp-seal is-fragile">${w("fragile")}</span>` : ""].join("");
    if (opts.inline) return `<section class="pop pp is-inline${b.rarity ? ` rarity-${b.rarity}` : ""}">
        <header class="pop-head"><p class="pop-kind">${h(b.kind)}${b.rarity ? ` · <span class="rarity-label">${h(two(RAR[b.rarity]))}</span>` : ""} · <span class="page">p. ${h(b.page)}</span></p>
          <h2 class="pop-name">${h(b.name)}</h2>${b.sub ? `<p class="pop-subtitle">${h(b.sub)}</p>` : ""}${seals ? `<p class="pp-seals">${seals}</p>` : ""}</header>
        <div class="pop-body">${b.html}</div></section>`;
    return `<div class="pop-layer pp-layer">
      <button type="button" class="pop-backdrop" data-action="pop-close" tabindex="-1" aria-label="${w("close")}"></button>
      <section class="pop pp${b.rarity ? ` rarity-${b.rarity}` : ""}" role="dialog" aria-modal="true" aria-labelledby="pp-title">
        <header class="pop-head">
          <p class="pop-kind">${h(b.kind)}${b.rarity ? ` · <span class="rarity-label">${h(two(RAR[b.rarity]))}</span>` : ""} · <span class="page">p. ${h(b.page)}</span></p>
          <h2 id="pp-title" class="pop-name">${h(b.name)}</h2>
          ${b.sub ? `<p class="pop-subtitle">${h(b.sub)}</p>` : ""}${seals ? `<p class="pp-seals">${seals}</p>` : ""}
          <button type="button" class="icon-btn pop-close" data-action="pop-close" aria-label="${w("close")}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        </header>
        <div class="pop-body">${b.html}</div>
      </section></div>`;
  }


  // ---- Línea de botín: cómo se ve un ítem ya tirado en las listas de la sala (árbol de tiradas, La sala, Ítems, Extraer).
  // Fichas cortas: [contexto, es, en, tono]. Contexto w = arma, a = armadura, * = siempre. Tono bad / good / info.
  const MCH = {
    Bone: [["w", "−2 daño", "−2 dmg", "bad"], ["a", "−1 CA", "−1 AC", "bad"], ["*", "Frágil", "Fragile", "bad"]],
    Wood: [["w", "−2 daño", "−2 dmg", "bad"], ["a", "−1 CA", "−1 AC", "bad"], ["*", "Frágil", "Fragile", "bad"]],
    Brass: [["w", "−1 daño", "−1 dmg", "bad"], ["a", "−1 CA", "−1 AC", "bad"], ["*", "Frágil", "Fragile", "bad"]],
    Bronze: [["w", "−2 daño", "−2 dmg", "bad"], ["a", "−1 CA", "−1 AC", "bad"], ["*", "Frágil", "Fragile", "bad"]],
    Electrum: [["w", "−2 daño", "−2 dmg", "bad"], ["a", "−1 CA", "−1 AC", "bad"], ["*", "Frágil", "Fragile", "bad"]],
    Gold: [["w", "−2 daño", "−2 dmg", "bad"], ["a", "−2 CA", "−2 AC", "bad"], ["*", "Frágil", "Fragile", "bad"]],
    Silver: [["w", "−2 daño", "−2 dmg", "bad"], ["a", "−2 CA", "−2 AC", "bad"], ["*", "Frágil", "Fragile", "bad"], ["w", "Hiere muertos vivientes", "Hurts undead", "good"]],
    Iron: [["w", "−1 daño", "−1 dmg", "bad"], ["a", "−1 CA", "−1 AC", "bad"], ["*", "Contra magia", "Anti-magic", "good"]],
    Lead: [["*", "Frágil", "Fragile", "bad"], ["a", "−2 CA", "−2 AC", "bad"], ["w", "+daño si es lastrada", "+dmg if lead-lined", "good"]],
    Pewter: [["*", "Frágil", "Fragile", "bad"], ["a", "−2 CA", "−2 AC", "bad"], ["*", "+25 % peso", "+25% weight", "info"]],
    Chitin: [["a", "−1 CA", "−1 AC", "bad"], ["a", "Frágil", "Fragile", "bad"]],
    Flint: [["*", "Frágil", "Fragile", "bad"], ["*", "+75 % peso", "+75% weight", "info"], ["*", "½ dureza", "½ hardness", "bad"]],
    Steel: [["*", "Base", "Base", "info"]],
    Adamantine: [["w", "Ignora dureza < 20", "Ignores hardness < 20", "good"], ["a", "Inmune a críticos", "Crit immune", "good"], ["*", "+25 % peso", "+25% weight", "info"]],
    Blacksteel: [["w", "Ignora dureza < 30", "Ignores hardness < 30", "good"], ["a", "Inmune a críticos", "Crit immune", "good"], ["*", "+25 % peso", "+25% weight", "info"]],
    Aurorum: [["*", "Se repara 15 PV/turno", "Heals 15 HP/turn", "good"]],
    Darkwood: [["*", "½ peso", "½ weight", "good"], ["a", "Sin desventaja en sigilo", "No stealth disadvantage", "good"]],
    "Impervious Quartz": [["*", "+1 nivel al encantarlo", "+1 enchantment level", "good"], ["*", "½ peso", "½ weight", "good"]],
    "Inertial Granite": [["w", "+1 dado de daño", "+1 damage die", "good"], ["*", "×2 peso", "×2 weight", "bad"], ["w", "Pide mucha Fuerza", "High Strength", "info"]],
    Mithral: [["a", "Una categoría más ligera", "One category lighter", "good"], ["*", "½ peso", "½ weight", "good"], ["w", "Cuenta como plata", "Counts as silver", "good"]],
    Mournsteel: [["w", "+1d6 radiante a muertos vivientes", "+1d6 radiant vs undead", "good"], ["a", "1d6 radiante al muerto que ataque", "1d6 radiant to attacking undead", "good"]],
    Occasium: [["a", "Desvía 1 rayo por ronda", "Deflects 1 ray/round", "good"], ["a", "Lanzadores: más ligera", "Casters: lighter", "good"]],
    Orichalcum: [["w", "+daño por cada +1 mágico", "+dmg per magic +1", "good"], ["a", "Resistencia mágica muy alta", "Very high magic resistance", "good"]],
    "Sapient Wood": [["w", "+1d6 magia pura", "+1d6 raw magic", "good"], ["*", "Se repara 15 PV/turno", "Heals 15 HP/turn", "good"]],
    "Sapient Metal": [["w", "+3d6 magia pura", "+3d6 raw magic", "good"], ["a", "No es objetivo de conjuros", "Cannot be targeted by spells", "good"]],
    Seide: [["*", "½ peso", "½ weight", "good"], ["a", "Resiste cortante", "Resists slashing", "good"], ["*", "Vulnerable al fuego", "Fire vulnerable", "bad"]],
    Umbrium: [["*", "+ sigilo", "+ stealth", "good"]],
  };
  const ABSURD = ["Tin", "Zinc", "Copper"];
  const SHORT = {
    "Black Armor": ["Regenera al moribundo · −1d6 PV máx. por vez", "Regenerates the dying · −1d6 max HP each time"],
    "Book of Roots": ["La historia del Laberinto", "The Maze's history"],
    "Builder's Tool": ["Rompe Piedra Negra, Entradas y runas", "Breaks Black Stone, Entries and runes"],
    "Butler Beans": ["Cura todo · 1d4 Incursiones sin comer", "Heals all · 1d4 Raids without food"],
    Cuzgulda: ["6d6 Magia Pura · golpe certero", "6d6 Raw Magic · true strike"],
    "Fresh Air Potion": ["Aire una Incursión", "Air for one Raid"],
    "Fruits of Wonder": ["Efecto permanente (Tabla 4.10) · máx. 2", "Permanent effect (Table 4.10) · max 2"],
    "Hearth Cord": ["Une a dos Incursores · ±5 % a la Cámara", "Bonds two Raiders · ±5% Chamber roll"],
    "Inquisitor's Censer": ["Zona de verdad en toda la Cámara", "Zone of truth across the Chamber"],
    "Mazeknight Armor": ["Resiste todo daño · zombi en 3 Incursiones", "Resists all damage · zombie in 3 Raids"],
    "Oktar's Mask": ["Visión verdadera · borra la personalidad", "Truesight · strips personality"],
    "Nymph Staff": ["Comida para 6 · crea un bosque", "Food for 6 · grows a forest"],
    "Whisper Bottle": ["Atrapa el alma de un muerto", "Captures a dead Raider's soul"],
    "Archfiend Armor": ["Gran poder · te vuelve Archidemonio", "Great power · turns you into an Archfiend"],
    "Angel's Feathers": ["Resistencia a la magia", "Magic resistance"], Aether: ["+INT, SAB y CAR una Incursión", "+INT, WIS, CHA for a Raid"],
    "Smoke of Blue Flower": ["Suerte en salvaciones · fumada: 1d10+3 con ventaja", "Luck on saves · smoked: 1d10+3 with edge"],
    "Infernal Fire": ["Fuego y necrótico · 1 comida por Incursión", "Fire and necrotic · 1 food per Raid"],
    "Dragon's Fire": ["Doble de dados de fuego · 5 de combustible", "Double fire dice · 5 fuel"],
    "Raw Magic": ["6d6–12d6, ignora resistencias", "6d6–12d6, ignores resistances"],
    "Astral Matter": ["Vuelve mágico y duro lo que cubre", "Makes what it covers magical and hard"],
    "Primordial Soil": ["+2d10 comida al cultivar", "+2d10 food when growing"],
    Dipolarite: ["Refleja fuego y rayo", "Reflects fire and lightning"],
    Ichor: ["Casi inmortal una Incursión · >2 mata", "Near-immortal for a Raid · >2 kills"],
    "Night's Water": ["Cura todo y revive · borra la memoria", "Heals all and revives · erases memory"],
    "Tears of the Gods": ["Rejuvenece un escalón", "Rejuvenates one step"],
    "Sapient Metal": ["Cuerpo del Arma Definitiva", "Body of the Ultimate Weapon"],
  };
  const chip = (txt, tone) => `<span class="pl-chip is-${tone}">${h(txt)}</span>`;
  const matTok = (m, raw) => m ? `<span class="pl-mat${m.rarity ? ` rarity-${m.rarity}` : ""}">${h(m.name)}</span>` : raw ? `<span class="pl-mat">${h(raw)}</span>` : "";
  function line(raw, opts = {}) {
    lang = opts.lang || lang;
    const f = find(raw);
    if (!f || f.pick) return null;
    const out = { base: null, mat: "", chips: [] };
    const units = (/\(((?:\d+d\d+(?:[+-]\d+)?|\d+))(?:\s*units?)?\)\s*$/i.exec(raw) || [])[1];
    if (f.row) { out.base = f.row.name.replace(/^\*+/, "").replace(/\s*\([^()]*\)\s*$/, ""); out.mat = matTok(f.material, f.paren); return out; }
    const it = f.item;
    if (it.group === "weapon" || it.group === "armor") {
      const ctx = it.group === "weapon" ? "w" : "a";
      out.base = it.name; out.mat = matTok(f.material, f.paren && !f.material ? f.paren : "");
      const m = f.material;
      if (!m && / or /i.test(f.paren || "")) out.chips.push(chip(lang === "en" ? "Master picks" : "Elige el Máster", "info"));
      if (m && ctx === "w" && ABSURD.includes(m.name)) out.chips.push(chip(lang === "en" ? "Absurd? → iron" : "¿Absurdo? → hierro", "bad"));
      if (/^common metal$/i.test(f.paren || "")) out.chips.push(chip(lang === "en" ? "Roll 4.3" : "Tira 4.3", "info"));
      if (/^special metal$/i.test(f.paren || "")) out.chips.push(chip(lang === "en" ? "Roll 4.4" : "Tira 4.4", "info"));
      for (const [c, es, en, tone] of (m && MCH[m.name]) || []) if (c === "*" || c === ctx) out.chips.push(chip(lang === "en" ? en : es, tone));
      if (it.magic) out.chips.unshift(chip(lang === "en" ? "Magic: Master's pick" : "Mágica: elige el Máster", "info"));
      out.chips = out.chips.slice(0, 4);
      return out;
    }
    out.base = it.name;
    if (it.group === "magic" || it.group === "component" || it.group === "combo") {
      const sh = SHORT[it.name]; if (sh) out.chips.push(chip(two(sh), "info"));
      return out;
    }
    if (it.group.startsWith("material")) {
      const hard = (it.stats.find((x) => x.k === "hardness") || {}).v;
      if (opts.vein && hard != null) out.chips.push(chip(lang === "en" ? `Pick hardness ≥ ${hard}` : `Pico de dureza ≥ ${hard}`, "info"));
      if (units && !opts.noUnits) out.chips.push(chip(`${units} ${lang === "en" ? "units" : "uds."}`, "info"));
      if (!opts.vein && hard != null) out.chips.push(chip(`${lang === "en" ? "Hardness" : "Dureza"} ${hard}`, "info"));
      const key = (MCH[it.name] || []).filter(([c]) => c === "*").slice(0, 2);
      for (const [, es, en, tone] of key) out.chips.push(chip(lang === "en" ? en : es, tone));
      if (!key.length && opts.vein) { const fx = it.fx && it.fx[0]; if (fx) out.chips.push(chip(L(fx).replace(/\.$/, ""), "info")); }
      return out;
    }
    if (it.group === "forage") { const y0 = it.stats.find((x) => x.k === "yield"); const y = y0 && { v: opts.vein ? y0.v.replace(/^\s*\d+d\d+(?:\s*comida)?\s*\+?\s*/, "") : y0.v }; if (y && y.v) out.chips.push(chip(y.v.replace("comida", lang === "en" ? "food" : "comida").replace("semillas", lang === "en" ? "seeds" : "semillas").replace("semilla", lang === "en" ? "seed" : "semilla"), "good")); return out; }
    return out;
  }
  const lineHtml = (raw, opts) => { const l = line(raw, opts); return l ? `<span class="pl">${l.mat}${l.chips.join("")}</span>` : ""; };

  return { load: (d) => { data = d; }, render, find, line, lineHtml };
})();
