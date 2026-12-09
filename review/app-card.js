/* La ficha tal como sale en la app (la misma ventana de la sala, sin ventana), para las vistas de /review/.
   Usa el código de la app: lo que cambie allí se ve aquí sin tocar las vistas. */
import * as E from "../js/engine.js";
const { Tables } = E;
import { Db } from "../js/db.js";
import { ChamberView } from "../js/chamber.js";

const root = new URL("../", import.meta.url).href;
const ready = (async () => {
  const [tables, db, agn, sum] = await Promise.all([
    Tables.load(`${root}data/`), Db.load(`${root}db/`),
    fetch(`${root}data/agnostic.json`).then((r) => r.json()).catch(() => null),
    fetch(`${root}data/bestiary-summary.json`).then((r) => r.json()).catch(() => ({})),
  ]);
  const view = new ChamberView(tables, () => {});
  view.db = db; view.agn = agn; view.beastSum = sum;
  return view;
})();

window.BSAppCard = {
  ready,
  /** La ficha de la app para un nombre del libro; "" si la app no la tiene. `beast` fuerza una criatura. */
  async html(name, beast = false) {
    const view = await ready;
    const b = beast ? name : null;
    return view.lookup(name, b) ? view.card(name, b) : "";
  },
  /** Lo que pinta la sala cuando sale la condición `n` (d% de la Tabla B), con el código de la app:
   *  `roll` = la sección «II Condición» al tirar (con sus derivadas tiradas al azar, como en la app),
   *  `card` = la ficha que se abre al pulsar su nombre en La sala, `name` = el nombre de la Tabla B.
   *  Se usa la 35 (Standard Cube), sin reglas propias sobre la condición, para ver la condición sola. */
  async condition(n, chamber = 35) {
    const view = await ready;
    const prev = view.d;
    try {
      view.d = { rolls: {}, typed: {}, buffers: {}, round: 0, locked: false, mimicHidden: true, live: [], liveBuffers: {},
        deaths: 0, kills: {}, tab: "room", notes: "", outcome: null, noAuto: [] };
      view.d.rolls = E.typeRoll(E.typeRoll({}, "chamber", chamber), "condition", n);
      view.d.buffers = { chamber: String(chamber), condition: String(n) };
      view.autoRoll();
      const der = E.derive(view.d.rolls, view.t);
      view.seen = null; view.fresh = new Set();
      const name = view.t.name("B", n);
      const roll = view.section("condition", 2, der, view.children());
      const card = view.lookup(name) ? view.card(name) : "";
      return { name, roll, card, excluded: der.conditionExcluded };
    } finally { view.d = prev; }
  },
};
window.dispatchEvent(new Event("bs-app-card"));
export { ready };
