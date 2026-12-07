/* Propuesta de la ventana de ficha de la sala (la que se abre al pulsar un ítem), con los datos de items.json.
   Recibe el nombre tal como sale en la sala («Knife (Aurorum)», «Chain mail (iron)», «Black Armor», «Zinc»)
   y devuelve el HTML de la ventana con el mismo marco .pop de la app. Lo usan la vista de revisión y las capturas. */
window.BSItemsPop = (function () {
  const h = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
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

  return { load: (d) => { data = d; }, render, find };
})();
