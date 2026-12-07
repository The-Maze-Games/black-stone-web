/* Descripciones de las salas. Resúmenes en claro (salas.json); texto completo del libro cifrado (textos.enc.json). */
(async function () {
  const list = document.querySelector(".ds-list");
  const index = document.querySelector(".ds-index");
  const search = document.querySelector(".ds-search input");
  const state = { mode: "summary", lang: "es", q: "" };
  const data = await fetch("salas.json", { cache: "no-cache" }).then((r) => r.json());
  let full = null; // se llena al pasar la puerta
  const esc = (s) => BSNums.withNums(String(s)).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pad = (n) => (n === 100 ? "00" : String(n).padStart(2, "0"));

  // Agrupa las tiradas en tramos: 8,9,10 → 08–10
  function ranges(rolls) {
    const out = []; let a = rolls[0], b = a;
    for (const n of rolls.slice(1).concat([null])) {
      if (n === b + 1) { b = n; continue; }
      out.push(a === b ? pad(a) : `${pad(a)}–${pad(b)}`); a = b = n;
    }
    return out;
  }

  function hl(html) {
    if (!state.q || state.q.length < 2) return html;
    const re = new RegExp(`(${state.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
    return html.replace(/>([^<]+)</g, (m, t) => ">" + t.replace(re, "<mark>$1</mark>") + "<");
  }

  // El texto completo es un markdown mínimo: párrafos, "- **Etiqueta:** texto" y "### Subtítulo".
  function md(text) {
    return text.split(/\n\n+/).map((b) => {
      if (b.startsWith("### ")) return `<h4>${esc(b.slice(4))}</h4>`;
      const m = b.match(/^- \*\*(.+?)\*\*\s*(.*)$/s);
      if (m) {
        const label = m[1].replace(/:$/, "");
        return `<dl class="ds-rule"><dt>${esc(label)}</dt><dd>${esc(m[2])}</dd></dl>`;
      }
      if (b.startsWith("- ")) return `<dl class="ds-rule is-bare"><dd>${esc(b.slice(2))}</dd></dl>`;
      return `<p>${esc(b)}</p>`;
    }).join("");
  }

  const LANG = { es: "Español", en: "English" };
  function block(c, kind, lang) {
    if (kind === "summary") return `<p class="ds-sum" lang="${lang}">${esc(c.summary[lang])}</p>`;
    if (!full) return `<p class="ds-wait">Descifrando el texto completo…</p>`;
    return `<div class="ds-full" lang="${lang}">${md(full[c.id][lang])}</div>`;
  }
  function cols(c, kind) {
    const langs = state.lang === "both" ? ["es", "en"] : [state.lang];
    const name = kind === "summary" ? "Resumen" : "Texto completo del libro";
    return `<section class="ds-block"><h3>${name}</h3>
      <div class="ds-cols${langs.length > 1 ? " is-two" : ""}">${langs.map((l) =>
        `<div class="ds-col" lang="${l}">${langs.length > 1 ? `<p class="ds-lang">${LANG[l]}</p>` : ""}${block(c, kind, l)}</div>`).join("")}</div></section>`;
  }

  function entry(c) {
    const kinds = state.mode === "both" ? ["summary", "full"] : [state.mode];
    const words = full ? full[c.id].en.split(/\s+/).length : null;
    return `<article class="ds-entry" id="${c.id}">
      <div class="ds-roll">${ranges(c.rolls).join("<br>")}<small>p. ${c.page}</small></div>
      <div>
        <header class="ds-head">
          <h2>${esc(c.name)}</h2>
          ${c.author ? `<p class="ds-by">by ${esc(c.author)}</p>` : ""}
          <p class="ds-meta">${c.group === "generic" ? "Cámara genérica" : "Cámara especial"}${words ? `, ${words} palabras en el libro` : ""}.
            ${c.inApp ? "Este resumen ya está en la app." : "<b>Resumen nuevo</b>, todavía no está en la app."}</p>
        </header>
        ${kinds.map((k) => cols(c, k)).join("")}
      </div>
    </article>`;
  }

  function matches(c) {
    const q = state.q.toLowerCase();
    if (!q) return true;
    if (/^\d{1,3}$/.test(q)) { const n = +q === 0 ? 100 : +q; return c.rolls.includes(n); }
    const hay = [c.name, c.author || "", c.summary.es, c.summary.en, full ? full[c.id].es + full[c.id].en : ""].join(" ").toLowerCase();
    return hay.includes(q);
  }

  function render() {
    const shown = data.chambers.filter(matches);
    list.innerHTML = shown.length ? hl(shown.map(entry).join("")) : `<p class="ds-empty">Ninguna cámara coincide con «${esc(state.q)}». Prueba con un número de la tirada o un nombre.</p>`;
    index.querySelectorAll("a").forEach((a) => { a.hidden = !shown.some((c) => c.id === a.dataset.id); });
  }

  index.innerHTML = [["generic", "Genéricas"], ["special", "Especiales"]].map(([g, t]) =>
    `<h2>${t}</h2>` + data.chambers.filter((c) => c.group === g).map((c) =>
      `<a href="#${c.id}" data-id="${c.id}"><span>${ranges(c.rolls)[0]}${c.rolls.length > 1 && ranges(c.rolls).length > 1 ? "…" : ""}</span>${esc(c.name)}</a>`).join("")).join("");

  document.querySelectorAll("[data-mode],[data-lang]").forEach((b) => b.addEventListener("click", () => {
    const key = b.dataset.mode ? "mode" : "lang";
    state[key] = b.dataset[key];
    document.querySelectorAll(`[data-${key}]`).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    render();
  }));
  search.addEventListener("input", () => { state.q = search.value.trim(); render(); });

  // Marca en el índice la cámara que se está leyendo.
  const seen = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) index.querySelectorAll("a").forEach((a) => a.classList.toggle("is-here", a.dataset.id === e.target.id));
  }), { rootMargin: "-140px 0px -60% 0px" });
  new MutationObserver(() => list.querySelectorAll(".ds-entry").forEach((el) => seen.observe(el))).observe(list, { childList: true });

  render();
  try { full = (await BSReview.loadSecret("textos.enc.json")).chambers; render(); }
  catch (e) { list.insertAdjacentHTML("afterbegin", `<p class="ds-empty">No se pudo descifrar el texto completo. Vuelve a entrar con la clave del hub.</p>`); }
})();
