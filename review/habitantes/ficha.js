/* La ficha nueva en /review/habitantes: es la misma de la app (js/ficha.js), con la descripción del libro
   (cifrada) en lugar del resumen y anclas a las otras fichas de la página. */
import { ready } from "../app-card.js";
import { fichaHtml, slugOf } from "../../js/ficha.js";

const link = (n, inner, cls = "") => `<a class="${cls}" href="#${slugOf(n)}">${inner}</a>`;
export async function ficha(name, opts = {}) {
  return fichaHtml(await ready, name, { ...opts, link });
}

window.BSFicha = { ficha, ready };
window.dispatchEvent(new Event("bs-ficha"));
