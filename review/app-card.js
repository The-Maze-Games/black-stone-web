/* La ficha tal como sale en la app (la misma ventana de la sala, sin ventana), para las vistas de /review/.
   Usa el código de la app: lo que cambie allí se ve aquí sin tocar las vistas. */
import { Tables } from "../js/engine.js";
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
};
window.dispatchEvent(new Event("bs-app-card"));
export { ready };
