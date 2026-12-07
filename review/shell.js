/* Revisión interna de Black Stone: la puerta y la barra de pestañas que comparten todas las vistas de /review/.
   Cada vista incluye este archivo y shell.css, y pone <body data-section="<id>">.
   Para añadir una vista: una línea en SECTIONS y su carpeta review/<id>/index.html. */
const SECTIONS = [
  { id: "reglas",        name: "Reglas especiales", what: "Cómo se ven las reglas especiales de las 100 cámaras: orden, pasos y formato, contra el libro.", status: "revision" },
  { id: "items",         name: "Ítems",             what: "Todos los ítems: ficha, datos y cómo se muestran en la sala.", status: "revision" },
  { id: "habitantes",    name: "Habitantes",        what: "Todas las criaturas: ficha, estadísticas y lista de tropa.", status: "revision" },
  { id: "condiciones",   name: "Condiciones",       what: "Las 21 condiciones de cámara y cómo se ve cada una, con la auditoría contra el libro.", status: "revision" },
  { id: "descripciones", name: "Descripciones",     what: "El texto de cada sala: completo y resumido, en español e inglés.", status: "revision" },
];
// status: "pendiente" (sin vista aún) · "revision" (lista para que Giovani la revise) · "aprobada"
const STATUS = { pendiente: "Sin empezar", revision: "Por revisar", aprobada: "Aprobada" };

// La clave no está escrita aquí, solo su huella SHA-256 (el navegador recuerda la clave para descifrar). Ver review/README.md sobre qué protege y qué no.
const KEY_HASH = "9a1bd98df292b3e5c15dac0338b448ee73ca7060c105fa101a22aa414b12a597";
const STORE = "bs-review-key";
let unlock; // la promesa de la clave: se cumple al pasar la puerta
const KEY = new Promise((ok) => { unlock = ok; });

// Lee un JSON cifrado con tools/review_crypt.py (texto íntegro del libro). Espera a que se pase la puerta.
window.BSReview = {
  sections: SECTIONS,
  async loadSecret(url) {
    const [box, pass] = await Promise.all([fetch(url, { cache: "no-cache" }).then((r) => r.json()), KEY]);
    const raw = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: raw(box.salt), iterations: box.iter },
      base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: raw(box.iv) }, key, raw(box.data));
    return JSON.parse(new TextDecoder().decode(plain));
  },
};

(function () {
  const root = document.documentElement;
  root.classList.add("rv-locked");
  const base = new URL(".", document.currentScript.src).href; // .../review/

  async function hash(text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text.trim()));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  function header() {
    const current = document.body.dataset.section || "";
    const bar = document.createElement("header");
    bar.className = "rv-bar";
    bar.innerHTML = `
      <a class="rv-mark" href="${base}">Black Stone <span>Revisión</span></a>
      <nav class="rv-tabs" aria-label="Vistas de revisión">
        ${SECTIONS.map((s) => `<a href="${base}${s.id}/" class="is-${s.status}"${s.id === current ? ' aria-current="page"' : ""}>${s.name}</a>`).join("")}
      </nav>
      ${window.BSNums ? `<span class="rv-sys" role="radiogroup" aria-label="Sistema de los números" title="Sistema de los números (pp. 22-25)">${BSNums.SYSTEMS.map((s) =>
        `<button type="button" role="radio" data-system="${s}" aria-checked="${s === BSNums.getSystem()}">${{ "5e": "D&D 5e", pf: "Pathfinder", agnostic: "Agnostic" }[s]}</button>`).join("")}</span>` : ""}
      ${window.BSNums ? `<button type="button" class="rv-opt" data-rv-nums aria-pressed="${BSNums.getNumMode() === "only"}" title="Quita la palabra del libro y deja el número">Solo números</button>
      <span class="rv-sys rv-lang" role="radiogroup" aria-label="Idioma de las fichas de la app">${["es", "en"].map((l) => `<button type="button" role="radio" data-rv-lang="${l}" aria-checked="${(localStorage.getItem("bs.lang") || "es") === l}">${l.toUpperCase()}</button>`).join("")}</span>` : ""}
      <a class="rv-app" href="${base}../">Abrir la app</a>`;
    document.body.prepend(bar);
    // Mismo sistema que la app (se guarda en el navegador); al cambiarlo se vuelve a pintar la página.
    bar.addEventListener("click", (ev) => {
      // «Solo números» e idioma: los mismos ajustes de la app, guardados en el navegador.
      if (ev.target.closest("[data-rv-nums]")) { localStorage.setItem("bs.nums", JSON.stringify(BSNums.getNumMode() === "only" ? "both" : "only")); location.reload(); return; }
      const lg = ev.target.closest("[data-rv-lang]");
      if (lg) { localStorage.setItem("bs.lang", lg.dataset.rvLang); location.reload(); return; }
      const b = ev.target.closest("[data-system]");
      if (!b) return;
      localStorage.setItem(BSNums.KEY, JSON.stringify(b.dataset.system));
      localStorage.setItem("bs.agnostic", JSON.stringify(b.dataset.system === "agnostic"));
      location.reload();
    });
  }

  function hub() {
    const list = document.querySelector("[data-rv-hub]");
    if (!list) return;
    list.innerHTML = SECTIONS.map((s, i) => `
      <li class="is-${s.status}">
        <a href="${base}${s.id}/">
          <span class="rv-hub-n">${i + 1}</span>
          <span class="rv-hub-name">${s.name}</span>
          <span class="rv-hub-what">${s.what}</span>
          <span class="rv-hub-status">${STATUS[s.status] || s.status}</span>
        </a>
      </li>`).join("");
  }

  function gate() {
    const box = document.createElement("form");
    box.className = "rv-gate";
    box.innerHTML = `
      <p class="rv-gate-title">Black Stone</p>
      <p class="rv-gate-sub">Mesa de revisión. Solo para el Máster.</p>
      <label for="rv-key">Clave</label>
      <input id="rv-key" type="password" autocomplete="current-password" required>
      <button type="submit">Entrar</button>
      <p class="rv-gate-err" role="alert" hidden>Esa no es la clave. Revisa mayúsculas y guiones.</p>`;
    box.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const val = box.querySelector("input").value;
      if (await hash(val) === KEY_HASH) {
        localStorage.setItem(STORE, val.trim());
        box.remove();
        root.classList.remove("rv-locked");
        unlock(val.trim());
      } else {
        box.querySelector(".rv-gate-err").hidden = false;
      }
    });
    document.body.append(box);
    box.querySelector("input").focus();
  }

  function start() {
    header();
    hub();
    const saved = localStorage.getItem(STORE);
    if (saved) hash(saved).then((h) => {
      if (h === KEY_HASH) { root.classList.remove("rv-locked"); unlock(saved); }
      else { localStorage.removeItem(STORE); gate(); }
    });
    else gate();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
