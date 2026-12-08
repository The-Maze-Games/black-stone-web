/* Revisión de habitantes: una ficha por criatura del capítulo 5 del libro, comparada con data/bestiary.json.
   Los datos salen de tools/build_review_inhabitants.py (texto del libro + auditoría). */
(() => {
  const PARTS = {
    native: "Criaturas nativas", pieces: "Las Piezas", punishments: "Los Doce Castigos",
    zephyr: "Los Diez Zephyr", chambers: "Solo en una cámara",
  };
  const L = {
    ST: "Título sugerido", Role: "Rol", "S&T": "Tamaño y tipo", AL: "Nivel", Perception: "Percepción", Speed: "Velocidad",
    Armor: "Armadura", Savings: "Salvaciones", Immunities: "Inmunidades", Resistances: "Resistencias",
    Vulnerabilities: "Vulnerabilidades", Weaknesses: "Debilidades", "L&Y": "Botín y restos", Chamber: "Cámara",
    Attacks: "Ataques", Special: "Habilidades especiales", Category: "Categoría", Rarity: "Rareza",
    Description: "Descripción", "Main components": "Componentes",
  };
  const THREAT = ["Low", "Moderate", "High", "Serious", "Severe", "Critical", "Archfiend"];
  const THREAT_ES = ["Baja", "Moderada", "Alta", "Seria", "Severa", "Crítica", "Archidemonio"];
  const MISSING = new Set(["absent", "special-missing", "attack-missing", "missing"]);
  const COUNTED = new Set(["absent", "short", "diff", "extra", "special-missing", "special-extra", "attack-missing", "attack-extra", "attack-diff", "missing", "webonly"]);

  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => BSNums.withNums(String(s ?? "")).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const md = (s) => esc(s).replace(/_([^_]+)_/g, "<em>$1</em>").replace(/_/g, "");
  const slug = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const norm = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");

  let data, compare = true, filter = "all", query = "";
  let mode = ["book", "app"].includes(localStorage.getItem("bs.review.hbMode2")) ? localStorage.getItem("bs.review.hbMode2") : "new";

  // El texto del libro va cifrado (review/README.md): se descifra en el navegador tras pasar la puerta.
  const load = () => window.BSReview.loadSecret("habitantes.enc.json");

  const issuesOf = (e) => (e.audit ?? []).filter((i) => COUNTED.has(i.kind));
  const fieldIssue = (e, f) => (e.audit ?? []).find((i) => i.field === f && !/^(special|attack)/.test(i.kind) && i.kind !== "from-relic");

  /* «Low (3d10, Very Low HP)» → escalón 0, dados, PG */
  function threat(al) {
    const m = /^\s*([A-Za-z]+)\s*\((.*)\)\s*$/.exec(al ?? "");
    if (!m) return null;
    const step = THREAT.findIndex((t) => t.toLowerCase() === m[1].toLowerCase());
    const bits = m[2].split(/,\s*/);
    return { step, dice: bits[0], hp: bits.slice(1).join(", ") };
  }

  function ladder(e) {
    const al = e.fields.AL;
    if (!al) return "";
    const t = threat(al);
    const off = mark(e, "AL");
    if (!t || t.step < 0) return `<div class="hb-threat${off.cls}"><p class="hb-threat-raw"><span>${L.AL}</span> ${md(al)}</p>${off.note}</div>`;
    const steps = THREAT_ES.map((n, i) => `<li class="${i <= t.step ? "on" : ""}${i === t.step ? " is-at" : ""}" title="${n}"></li>`).join("");
    return `<div class="hb-threat${off.cls}">
      <ol class="hb-ladder" aria-label="Nivel de amenaza ${THREAT_ES[t.step]}, ${t.step + 1} de 7">${steps}</ol>
      <p class="hb-threat-name">${THREAT_ES[t.step]} <span>${esc(THREAT[t.step])}</span></p>
      <p class="hb-threat-dice"><strong>${md(t.dice)}</strong>${t.hp ? ` · ${md(t.hp)}` : ""}</p>${off.note}</div>`;
  }

  function mark(e, f) {
    const i = compare ? fieldIssue(e, f) : null;
    if (!i) return { cls: "", note: "" };
    const what = { absent: "Falta en la web", short: "La web lo recorta", diff: "En la web dice otra cosa", extra: "Solo en la web" }[i.kind] ?? "Distinto";
    const shown = i.kind === "absent" ? "" : `: <q>${md(String(i.web).replace(/^:\s*/, ""))}</q>`;
    return { cls: ` is-off is-${i.kind}`, note: `<p class="hb-web"><b>${what}</b>${shown}</p>` };
  }

  function row(e, f, val) {
    if (!val) return "";
    const m = mark(e, f);
    return `<div class="hb-row${m.cls}"><dt>${L[f] ?? esc(f)}</dt><dd>${md(val)}${m.note}</dd></div>`;
  }

  /* «High, close reach, 1d10+5. Ma: 2» → bono, alcance, daño grande, ataques por turno */
  function attack(e, a) {
    const named = (compare ? e.audit : []).find((i) => /^attack/.test(i.kind) && norm(i.book).startsWith(norm(a.name)));
    const off = named ? ` is-off is-${named.kind}` : "";
    if (!a.stats) {
      return `<li class="hb-atk is-rule${off}"><p><span class="hb-atk-name">${md(a.name)}</span>${a.type ? ` <em>${md(a.type)}</em>` : ""}${a.text ? ` ${md(a.text)}` : ""}</p>
        ${named ? `<p class="hb-web"><b>Falta en la web</b></p>` : ""}</li>`;
    }
    let s = a.stats, ma = "";
    const mm = /[.,]?\s*Ma\s*:\s*([\w]+)\s*$/i.exec(s);
    if (mm) { ma = mm[1]; s = s.slice(0, mm.index); }
    const parts = s.split(/,\s*/).filter(Boolean);
    const area = /area|cone|line|radius/i.test(parts[0] ?? "");
    const bonus = area ? "" : parts.shift();
    const at = parts.findIndex((y) => /\d+d\d+|^\d+$/.test(y.trim()));
    let die = "", tail = "";
    if (at >= 0) {
      const dm = /\d+d\d+(?:\s*[+−-]\s*\d+(?!d))?|^\d+$/.exec(parts[at].trim());
      die = dm[0]; tail = parts[at].trim().replace(dm[0], "").replace(/^[\s.,;]+/, "");
      parts.splice(at, 1);
    }
    const reach = parts.join(", ");
    const maTxt = ma ? ({ two: "2", three: "3", four: "4" }[ma.toLowerCase()] ?? ma) : "";
    return `<li class="hb-atk${off}">
      <div class="hb-atk-head"><span class="hb-atk-name">${md(a.name)}</span>${a.type ? ` <em>${md(a.type)}</em>` : ""}</div>
      <dl class="hb-atk-grid">
        ${bonus ? `<div><dt>Bono</dt><dd>${md(bonus)}</dd></div>` : ""}
        ${reach ? `<div><dt>${area ? "Área" : "Alcance"}</dt><dd>${md(reach)}</dd></div>` : ""}
        ${maTxt ? `<div><dt>Por turno</dt><dd>×${md(maTxt)}</dd></div>` : ""}
      </dl>
      ${die ? `<strong class="hb-die">${esc(die)}</strong>` : ""}
      ${tail || a.text ? `<p class="hb-atk-note">${md([tail, a.text].filter(Boolean).join(". "))}</p>` : ""}
      ${named ? `<p class="hb-web"><b>Falta en la web</b></p>` : ""}</li>`;
  }

  function special(e, s) {
    const miss = compare && s.name && (e.audit ?? []).some((i) => i.kind === "special-missing" && norm(i.book) === norm(s.name));
    return `<li class="hb-sp${miss ? " is-off is-absent" : ""}">${s.name ? `<p class="hb-sp-name">${md(s.name)}</p>` : ""}
      ${s.text ? `<p>${md(s.text)}</p>` : ""}
      ${s.sub?.length ? `<ul class="hb-sp-sub">${s.sub.map((x) => `<li>${md(x)}</li>`).join("")}</ul>` : ""}
      ${miss ? `<p class="hb-web"><b>Falta en la web</b></p>` : ""}</li>`;
  }

  function named(e, field, list) {
    const base = e.fields[field];
    if (!base && !list.length) return "";
    const m = mark(e, field);
    return `<section class="hb-block${m.cls}"><h3>${L[field]}</h3>
      ${base ? `<p>${md(base)}</p>` : ""}
      ${list.length ? `<ul class="hb-named">${list.map((x) => `<li><b>${md(x.name)}.</b> ${md(x.text)}</li>`).join("")}</ul>` : ""}
      ${m.note}</section>`;
  }

  function table(rows) {
    const r = rows.filter((x) => !/^\|\s*-/.test(x)).map((x) => x.split("|").slice(1, -1).map((c) => c.trim()));
    if (!r.length) return "";
    const [h, ...b] = r;
    return `<table class="hb-table"><thead><tr>${h.map((c) => `<th>${md(c)}</th>`).join("")}</tr></thead>
      <tbody>${b.map((x) => `<tr>${x.map((c) => `<td>${md(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  }

  function relic(r) {
    const f = r.fields;
    const rest = Object.entries(f).filter(([k]) => !["Category", "Rarity", "Description"].includes(k));
    return `<aside class="hb-relic"><p class="hb-relic-kind">${md([f.Category, f.Rarity].filter(Boolean).join(" · "))} <span>p. ${r.page}</span></p>
      <h4>${md(r.name)}</h4>${f.Description ? `<p>${md(f.Description)}</p>` : ""}
      ${rest.length ? `<dl>${rest.map(([k, v]) => `<div><dt>${L[k] ?? md(k)}</dt><dd>${md(v)}</dd></div>`).join("")}</dl>` : ""}</aside>`;
  }

  function webOnly(e) {
    const w = e.web ?? {};
    const sp = w.Special ?? [];
    return `<section class="hb-block is-off is-webonly"><h3>Lo que tiene la web</h3>
      <dl class="hb-stats">${row({ audit: [] , fields: {} }, "Chamber", w.Chamber)}</dl>
      ${sp.length ? `<ul class="hb-named">${sp.map((x) => `<li>${md(x)}</li>`).join("")}</ul>` : ""}
      <p class="hb-web"><b>Sin estadísticas en el libro.</b> Sale en la descripción de la cámara 13 (p. ${esc(w.page)}).</p></section>`;
  }

  function card(e) {
    const f = e.fields;
    const n = issuesOf(e).length;
    const famLink = e.family && e.kind !== "group" ? `<a class="hb-fam" href="#${slug(e.family)}">Rasgos comunes: ${md(e.family)}</a>` : "";
    const children = e.kind === "group" ? data.entries.filter((x) => x.family === e.name) : [];
    const sub = [f["S&T"], f.Role].filter(Boolean);
    const desc = e.desc ?? [];
    const pages = e.pages?.length > 1 ? `pp. ${e.pages[0]}–${e.pages[e.pages.length - 1]}` : `p. ${e.page}`;
    const status = e.kind === "nostats" ? `<p class="hb-nostats">El libro no da sus números: «sus estadísticas quedan a criterio del Máster».</p>` : "";
    return `<article class="hb-card is-${e.kind}${compare && n ? " has-issues" : ""}" id="${slug(e.name)}" data-id="${slug(e.name)}">
      <header class="hb-card-head">
        <div>
          ${e.kind === "group" ? `<p class="hb-group-tag">Familia · ${children.length} criaturas</p>` : ""}
          <h2>${md(e.name)}</h2>
          ${sub.length ? `<p class="hb-sub">${sub.map((x, i) => `<span class="${i === 0 && mark(e, "S&T").cls ? "is-off" : ""}">${md(x)}</span>`).join("")}</p>` : ""}
          ${famLink}
        </div>
        <div class="hb-card-meta">
          <span class="hb-page">${pages}</span>
          ${compare && n ? `<span class="hb-count" title="Datos que no coinciden con la web">${n} ${n === 1 ? "diferencia" : "diferencias"}</span>` : ""}
        </div>
      </header>
      ${e.kind === "webonly" ? webOnly(e) : ""}
      ${e.origin === "app" ? `<p class="hb-web"><b>Ficha propia de la app.</b> El libro los nombra en la descripción de la cámara (p. ${esc(e.page)}), sin ficha en el capítulo 5.</p>` : ""}
      ${status}
      ${ladder(e)}
      ${["Armor", "Speed", "Perception", "Savings"].some((k) => f[k]) ? `<dl class="hb-stats">${["Armor", "Speed", "Perception", "Savings"].map((k) => row(e, k, f[k])).join("")}</dl>` : ""}
      ${["Immunities", "Resistances", "Vulnerabilities"].some((k) => f[k]) ? `<dl class="hb-stats hb-def">${["Immunities", "Resistances", "Vulnerabilities"].map((k) => row(e, k, f[k])).join("")}</dl>` : ""}
      ${e.attacks.length ? `<section class="hb-block"><h3>${L.Attacks}</h3><ul class="hb-atks">${e.attacks.map((a) => attack(e, a)).join("")}</ul></section>` : ""}
      ${e.specials.length ? `<section class="hb-block"><h3>${e.kind === "rules" ? "Dones" : L.Special}</h3><ul class="hb-sps">${e.specials.map((s) => special(e, s)).join("")}</ul></section>` : ""}
      ${named(e, "Weaknesses", e.weak_list)}
      ${named(e, "L&Y", e.ly_list)}
      ${f.ST || f.Chamber ? `<dl class="hb-stats hb-foot">${row(e, "ST", f.ST)}${row(e, "Chamber", f.Chamber)}</dl>` : ""}
      ${e.relics.map(relic).join("")}
      ${e.tables.length ? table(e.tables) : ""}
      ${e.notes.length ? `<section class="hb-block hb-notes"><h3>Notas del libro</h3>${e.notes.map((x) => `<p>${md(x)}</p>`).join("")}</section>` : ""}
      ${desc.length ? `<details class="hb-desc"${e.kind === "nostats" || e.kind === "rules" ? " open" : ""}><summary>Descripción del libro</summary>${desc.map((x) => `<p>${md(x)}</p>`).join("")}</details>` : ""}
      ${children.length ? `<p class="hb-children">${children.map((c) => `<a href="#${slug(c.name)}">${md(c.name)}</a>`).join("")}</p>` : ""}
    </article>`;
  }

  function visible(e) {
    if (filter === "issues" && !issuesOf(e).length) return false;
    if (filter === "missing" && !(e.audit ?? []).some((i) => MISSING.has(i.kind))) return false;
    if (query) {
      const hay = JSON.stringify([e.name, e.fields, e.attacks, e.specials, e.weak_list, e.ly_list]).toLowerCase();
      if (!query.split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    return true;
  }

  function render() {
    const list = $("[data-list]");
    const shown = data.entries.filter(visible);
    let html = "", part = null;
    for (const e of shown) {
      if (e.part !== part) { part = e.part; html += `<h2 class="hb-part" id="parte-${part}">${PARTS[part]}</h2>`; }
      html += mode === "new" ? appSlot(e) : mode === "app" && e.kind !== "group" ? appSlot(e) : card(e);
    }
    list.innerHTML = html || `<p class="hb-empty">Nada coincide con «${esc(query)}». Prueba con el nombre en inglés, como en el libro.</p>`;

    const idx = $("[data-index]");
    let nav = "", p2 = null;
    for (const e of shown) {
      if (e.part !== p2) { if (p2) nav += "</ul>"; p2 = e.part; nav += `<p class="hb-index-part"><a href="#parte-${p2}">${PARTS[p2]}</a></p><ul>`; }
      const n = compare ? issuesOf(e).length : 0;
      const child = e.family && e.kind !== "group" ? " is-child" : "";
      nav += `<li class="${child.trim()}"><a href="#${slug(e.name)}">${md(shortName(e.name))}${n ? `<span class="hb-dot" title="${n} diferencias"></span>` : ""}</a></li>`;
    }
    idx.innerHTML = nav + (p2 ? "</ul>" : "");
    if (mode !== "book") fillApp();
  }

  /* «Como en la app»: la ficha la pinta el código de la app (app-card.js); la descripción del libro va debajo. */
  function appSlot(e) {
    const desc = e.desc ?? [];
    return `<article class="hb-card hb-appcard" id="${slug(e.name)}" data-id="${slug(e.name)}">
      <div class="hb-app" data-app="${esc(e.name)}"><p class="hb-loading">Cargando la ficha de la app…</p></div>
      ${desc.length && mode !== "new" ? `<details class="hb-desc"><summary>Descripción del libro</summary>${desc.map((x) => `<p>${md(x)}</p>`).join("")}</details>` : ""}
    </article>`;
  }

  let fillRun = 0;
  async function fillApp() {
    const run = ++fillRun;
    const ev = mode === "new" ? "bs-ficha" : "bs-app-card";
    const has = () => (mode === "new" ? window.BSFicha : window.BSAppCard);
    if (!has()) await new Promise((r) => window.addEventListener(ev, r, { once: true }));
    // Sin texto del libro (criaturas que añadió la app, como los esqueletos de Deep Tombs): sale el resumen de la app.
    const descOf = (n) => { const d = data.entries.find((x) => x.name === n)?.desc; return d?.length ? d : undefined; };
    const descEsOf = (n) => { const d = data.entries.find((x) => x.name === n)?.desc_es; return d?.length ? d : undefined; };
    const paint = mode === "new" ? (n) => window.BSFicha.ficha(n, { desc: descOf(n), desc_es: descEsOf(n) }) : (n) => window.BSAppCard.html(n, true);
    for (const slot of document.querySelectorAll("[data-app]")) {
      if (run !== fillRun) return;
      const name = slot.dataset.app;
      const html = await paint(name).catch((err) => { console.error(err); return ""; });
      if (run !== fillRun) return;
      const e = data.entries.find((x) => x.name === name);
      // Sin ficha en la app (Black King, Red Queen, Serpent Sun…): la del libro, para no dejar el hueco.
      slot.outerHTML = html ? `<div class="hb-app">${html}</div>` : `<div class="hb-app is-missing"><p class="hb-web"><b>Sin ficha en la app.</b> Así viene en el libro:</p>${card(e)}</div>`;
    }
  }

  const shortName = (n) => n.replace(/^The (\w+): (\w+(?: and \w+)?), (Arch)?(fiend|Demon) of .*/, "$2 · The $1").replace(/, Lord of Dreams$/, "");

  function tally() {
    const all = data.entries.flatMap((e) => issuesOf(e).map((i) => i.kind));
    const c = (k) => all.filter((x) => k.includes(x)).length;
    const creatures = data.entries.filter((e) => issuesOf(e).length).length;
    $("[data-tally]").innerHTML = `
      <div><strong>${data.entries.length}</strong><span>fichas</span></div>
      <div><strong>${creatures}</strong><span>con alguna diferencia</span></div>
      <div><strong>${c(["absent", "special-missing", "attack-missing"])}</strong><span>datos que le faltan a la web</span></div>
      <div><strong>${c(["short"])}</strong><span>textos que la web recorta</span></div>
      <div><strong>${c(["missing"])}</strong><span>criaturas sin ficha en la web</span></div>`;
  }

  function bind() {
    $("[data-q]").addEventListener("input", (ev) => { query = ev.target.value.trim().toLowerCase(); render(); });
    document.querySelectorAll("[data-f]").forEach((b) => b.addEventListener("click", () => {
      filter = b.dataset.f;
      document.querySelectorAll("[data-f]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      render();
    }));
    document.querySelectorAll("[data-mode]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.mode === mode));
      b.addEventListener("click", () => {
        mode = b.dataset.mode;
        localStorage.setItem("bs.review.hbMode2", mode);
        document.querySelectorAll("[data-mode]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        document.body.classList.toggle("hb-mode-app", mode !== "book");
        render();
      });
    });
    document.body.classList.toggle("hb-mode-app", mode !== "book");
    // Un nombre enlazado dentro de la ficha de la app lleva a su ficha en esta página.
    $("[data-list]").addEventListener("click", (ev) => {
      const b = ev.target.closest('[data-action="info"]');
      if (!b) return;
      const el = document.getElementById(slug(b.dataset.beast || b.dataset.name));
      if (el) { ev.preventDefault(); el.scrollIntoView({ behavior: "smooth", block: "start" }); }
    });
    $("[data-compare]").addEventListener("click", (ev) => {
      compare = !compare;
      ev.currentTarget.setAttribute("aria-checked", String(compare));
      document.body.classList.toggle("hb-no-compare", !compare);
      render();
    });
  }

  load().then((d) => {
    data = d;
    tally(); bind(); render();
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }).catch(() => {
    $("[data-list]").innerHTML = `<p class="hb-empty">No se pudieron cargar las fichas. Recarga la página; si sigue igual, vuelve a escribir la clave.</p>`;
  });
})();
