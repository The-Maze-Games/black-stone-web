// Propuesta de cantidades: rehace la tarjeta Botín de La sala (y la de Habitantes si lleva Incursores) con
// el número a la izquierda, agrupado por tipo, y los cadáveres e Incursores en tarjetas con su equipo dentro.
// Solo para la mesa de revisión: se monta encima de la app real con los datos que la app ya pintó.
// Necesita BSItemsPop (pop.js) cargado.
window.BSQty = (function () {
  const h = (s) => (globalThis.BSNums?.withNums ?? String)(String(s ?? "")).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const OWNER = /^(Cadáver|Incursor|Corpse|Raider)\s+(\d+)\s+·\s+/;
  const GROUPS = [
    ["dm", "Lo decide el Máster"], ["owners", ""], ["relic", "Arma Definitiva"], ["magic", "Mágico"], ["weapon", "Armas"], ["armor", "Armaduras"],
    ["clothing", "Ropa"], ["tool", "Equipo y herramientas"], ["ore", "Metales y minerales"], ["forage", "Forrajeo"], ["food", "Provisiones y agua"],
    ["perkill", "Por cada enemigo derrotado"], ["other", "Otros"],
  ];
  const FOOD = /^(Supplies|Provisiones|Water|Agua|Alcohol|Una unidad de alcohol|Dry Wood|Leña)/i;

  // Lo que el árbol de tiradas sabe y La sala ya no: de quién es cada cosa y qué es mágico.
  function readTree(root = document) {
    const owners = [...root.querySelectorAll(".corpse-card")].map((c) => ({
      block: [...root.querySelectorAll(".corpse-cards")].indexOf(c.closest(".corpse-cards")),
      n: +c.querySelector(".corpse-n")?.textContent || 0,
      alive: c.classList.contains("is-alive"),
      word: c.querySelector(".corpse-title")?.textContent.replace(/^\s*\d+\s*/, "").trim(),
      fighter: !!c.querySelector(".corpse-combat"),
      supplies: +(c.querySelector(".loot-item.is-supplies .stack-count")?.textContent.replace(/\D/g, "") || 0),
      items: [...c.querySelectorAll(".loot-item:not(.is-supplies)")].map((li) => ({
        name: li.querySelector("[data-name]")?.dataset.name || li.querySelector(".result-name")?.textContent.trim(),
        magic: li.classList.contains("is-magic"),
        n: +(li.querySelector(".stack-count")?.textContent.replace(/\D/g, "") || 1),
      })),
    }));
    const magic = [...new Set([...root.querySelectorAll(".loot-item.is-magic [data-name]")].map((b) => b.dataset.name))];
    return { owners, magic };
  }

  function rowsOf(card) {
    return [...card.querySelectorAll(".m-item")].map((li) => {
      const b = li.querySelector("[data-name]");
      const nameEl = li.querySelector(".m-name");
      const page = li.querySelector(".m-name .page")?.textContent.trim() || "";
      const text = (b ? b.dataset.name : nameEl.textContent.replace(page, "")).trim();
      const q = li.querySelector(".m-qty")?.textContent.trim();
      const dm = !!li.querySelector(".dm-box");
      return { li, name: text, page, qty: q != null ? +q : null, dm, kind: [...li.classList].find((c) => c.startsWith("is-"))?.slice(3) };
    });
  }

  function groupOf(r) {
    if (FOOD.test(r.name)) return "food";
    if (r.kind === "relic" || r.kind === "found") return "relic";
    if (r.kind === "perkill") return "perkill";
    if (r.dm && !/\(/.test(r.name) && !BSItemsPop.find(r.name)) return "dm";
    if (FOOD.test(r.name)) return "food";
    const f = BSItemsPop.find(r.name);
    if (!f) return "other";
    if (f.pick) return "magic";
    if (f.row) return f.list === "clothing" ? "clothing" : "tool";
    const g = f.item.group;
    if (g === "weapon") return f.item.magic ? "magic" : "weapon";
    if (g === "armor") return f.item.magic ? "magic" : "armor";
    if (g === "magic" || g === "component" || g === "combo") return "magic";
    if (g.startsWith("material")) return "ore";
    if (g === "forage") return "forage";
    return "other";
  }

  // La cantidad, siempre en la misma columna: el número, «DM» si lo pone el Máster, o el dado si nadie lo tiró.
  function qCell(r) {
    const dice = /\((\d*d\d+(?:[+-]\d+)?)\s*units?\)/i.exec(r.name);
    if (dice) return `<span class="px-q is-dice" title="Nadie tira esta cantidad hoy">${h(dice[1])}</span>`;
    if (r.dm && r.qty == null) return `<span class="px-q is-dm">DM</span>`;
    const n = r.qty ?? 1;
    return `<span class="px-q${n === 1 ? " is-one" : ""}">${n}</span>`;
  }

  function row(r, magicSet) {
    const l = BSItemsPop.line(r.name, { lang: "es", noUnits: true });
    const plain = r.name.replace(/\s*\((\d*d\d+(?:[+-]\d+)?)\s*units?\)/i, "");
    // Si el paréntesis no es un material («Builder's Tool (Hammer)»), se queda en el nombre.
    const base = l && (l.mat || !/\(/.test(plain)) ? l.base : plain;
    const magic = [].concat(magicSet).includes(r.name) || (l && /Mágica/.test(l.chips.join("")));
    const chips = l ? `<span class="pl">${l.mat}${l.chips.join("")}</span>` : "";
    return `<li class="px-row${magic ? " is-magic" : ""}">${qCell(r)}<span class="px-body"><span class="px-name">${h(base.replace(/^./, (c) => c.toUpperCase()))}${magic ? ` <span class="px-magic">Mágico</span>` : ""}${r.page ? ` <span class="page">${h(r.page)}</span>` : ""}</span>${chips}</span></li>`;
  }

  // Giovani (2026-12-07): en La sala, los cadáveres son solo su número; lo que llevan se pregunta y se ve en Extraer.
  // Los Incursores vivos cuentan como enemigos, con su número, en Habitantes.
  function ownerBlock(owners) {
    const alive = owners[0].alive, n = owners.length;
    const name = alive ? (n === 1 ? "Incursor" : "Incursores") : n === 1 ? "Cadáver" : "Cadáveres";
    const note = alive ? (owners[0].fighter ? "enemigos · pelean como Common Raider" : "enemigos") : "lo que llevan se ve en Extraer";
    return `<ul class="px-list"><li class="px-row"><span class="px-q">${n}</span><span class="px-body"><span class="px-name">${name}</span> <span class="px-note">${note}</span></span></li></ul>`;
  }
  function ownerCards(owners, only) {
    const blocks = new Map();
    for (const o of owners) {
      if (only === "dead" && o.alive) continue;
      if (only === "alive" && !o.alive) continue; const k = `${o.block}|${o.alive}`; if (!blocks.has(k)) blocks.set(k, []); blocks.get(k).push(o); }
    return [...blocks.values()].map(ownerBlock).join("");
  }

  // Rehace una tarjeta de La sala. owners: los del árbol que caen en esta tarjeta.
  function rebuild(card, tree, withOwners) {
    const rows = rowsOf(card);
    const ownerNames = new Map();
    if (withOwners) for (const o of tree.owners) for (const it of o.items) ownerNames.set(it.name, (ownerNames.get(it.name) || 0) + it.n);
    const keep = [];
    for (const r of rows) {
      if (OWNER.test(r.name)) continue; // «Cadáver 1 · Provisiones»: va dentro de su tarjeta
      const own = ownerNames.get(r.name) || 0;
      if (own) { const left = (r.qty ?? 1) - own; ownerNames.set(r.name, Math.max(0, own - (r.qty ?? 1))); if (left <= 0) continue; r.qty = left; }
      keep.push(r);
    }
    if (!card.classList.contains("m-loot")) {
      card.querySelector(".m-list").outerHTML = `<div class="px">${withOwners ? ownerCards(tree.owners) : ""}<ul class="px-list">${keep.map((r) => `<li class="px-row">${qCell(r)}<span class="px-body"><span class="px-name">${h(r.name)}${r.page ? ` <span class="page">${h(r.page)}</span>` : ""}</span></span></li>`).join("")}</ul></div>`;
      card.classList.add("is-px"); return;
    }
    const by = new Map(GROUPS.map(([g]) => [g, []]));
    for (const r of keep) by.get(groupOf(r)).push(r);
    // Lo que se recoge por cada enemigo derrotado: una sola línea con el tope, no cuatro filas con el mismo número.
    const pk = by.get("perkill");
    const pkHtml = pk.length ? `<div class="px-group is-perkill"><p class="px-gt">Por cada enemigo derrotado <small>hasta ${pk[0].qty ?? "?"}</small></p><p class="px-pk"><span class="px-q">×1</span>${pk.map((r) => h(r.name)).join(" · ")}</p></div>` : "";
    const html = GROUPS.map(([g, title]) => {
      if (g === "owners") {
        if (!withOwners) return "";
        // Los Incursores vivos son enemigos: van a Habitantes aunque hoy salgan en Botín.
        const hab = document.querySelector(".manifest .m-card.m-inhabitant .m-list, .manifest .m-card.m-inhabitant .px");
        const alive = ownerCards(tree.owners, "alive");
        if (alive && hab) hab.insertAdjacentHTML("beforebegin", `<div class="px">${alive}</div>`);
        return ownerCards(tree.owners, hab ? "dead" : undefined);
      }
      if (g === "perkill") return pkHtml;
      const xs = by.get(g); if (!xs.length) return "";
      if (g === "dm") return `<div class="px-group is-dm">${xs.map((r) => `<p class="px-dmline"><span class="px-q is-dm">DM</span>${h(r.name)}</p>`).join("")}</div>`;
      const n = xs.reduce((a, r) => a + (r.qty ?? 1), 0);
      return `<div class="px-group is-${g}"><p class="px-gt">${title} <small>${n}</small></p><ul class="px-list">${xs.map((r) => row(r, tree.magic)).join("")}</ul></div>`;
    }).join("");
    card.querySelector(".m-list").outerHTML = `<div class="px">${html}</div>`;
    card.classList.add("is-px");
  }

  // Árbol de tiradas: el número va a la izquierda («3 Provisiones», «2 Pick»), como en la lista de tropa.
  function tree(root = document) {
    for (const li of root.querySelectorAll(".loot-list .loot-item, .corpse-items .loot-item")) {
      if (li.dataset.px) continue; li.dataset.px = 1;
      const sc = li.querySelector(".stack-count");
      const n = sc ? +sc.textContent.replace(/\D/g, "") : 1;
      sc?.remove();
      li.classList.add("px-tl");
      li.insertAdjacentHTML("afterbegin", `<span class="px-q${n === 1 ? " is-one" : ""}">${n}</span>`);
      const b = li.querySelector("[data-name]");
      if (b) { const l = BSItemsPop.line(b.dataset.name, { lang: "es" }); if (l) { b.textContent = l.base; li.insertAdjacentHTML("beforeend", `<span class="pl">${l.mat}${l.chips.slice(0, 2).join("")}</span>`); } }
    }
  }

  return { readTree, rebuild, tree };
})();
