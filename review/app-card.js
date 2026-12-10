/* La ficha tal como sale en la app (la misma ventana de la sala, sin ventana), para las vistas de /review/.
   Usa el código de la app: lo que cambie allí se ve aquí sin tocar las vistas. */
import * as E from "../js/engine.js";
import { Db } from "../js/db.js";
import { ChamberView } from "../js/chamber.js?v=20261209i";

const { Tables } = E;
const root = new URL("../", import.meta.url).href;
const shared = Promise.all([
  Db.load(`${root}db/`),
  fetch(`${root}data/agnostic.json`).then((r) => r.json()).catch(() => null),
  fetch(`${root}data/bestiary-summary.json`).then((r) => r.json()).catch(() => ({})),
]);
async function makeView(preview = false) {
  const [tables, [db, agn, sum]] = await Promise.all([Tables.load(`${root}data/`), shared]);
  if (preview) {
    // La propuesta de /review/condiciones/: sus reglas van encima de las de la Tabla B, solo en esta vista.
    const prop = await fetch(`${root}review/condiciones/propuesta.json`, { cache: "no-cache" }).then((r) => r.json()).catch(() => ({}));
    Object.assign(tables.files.B.rules, prop.rules ?? {});
  }
  const view = new ChamberView(tables, () => {});
  view.db = db; view.agn = agn; view.beastSum = sum; view.preview = preview;
  view.save = () => {}; // aquí nada se guarda en la partida del navegador
  return view;
}
const ready = makeView(false);
let previewView = null;
const viewFor = (preview) => (preview ? (previewView ??= makeView(true)) : ready);

/* Una partida de prueba por condición (y por modo): así «Volver a tirar», las elecciones y las tiradas en partida se quedan. */
const states = new Map();
const EMPTY = () => ({ rolls: {}, typed: {}, buffers: {}, round: 0, locked: false, mimicHidden: true, live: [], liveBuffers: {},
  deaths: 0, kills: {}, tab: "room", notes: "", outcome: null, noAuto: [] });
async function withState(n, preview, fn, fresh = false) {
  const view = await viewFor(preview);
  const k = `${preview ? "p" : "a"}${n}`;
  if (fresh || !states.has(k)) {
    const d = EMPTY();
    // La 35 (Standard Cube) no tiene reglas propias sobre la condición: se ve la condición sola.
    d.rolls = E.typeRoll(E.typeRoll({}, "chamber", 35), "condition", n);
    d.buffers = { chamber: "35", condition: String(n) };
    states.set(k, d);
    const prev = view.d; view.d = d;
    try { view.autoRoll(); } finally { view.d = prev; }
  }
  const prev = view.d; view.d = states.get(k);
  try { return fn(view); } finally { view.d = prev; }
}

function paintCondition(view, n) {
  const der = E.derive(view.d.rolls, view.t);
  view.seen = null; view.fresh = new Set();
  const name = view.t.name("B", n);
  const kids = view.children();
  const roll = view.section("condition", 2, der, kids);
  // Propuesta: lo que la condición trae de enemigos va en Habitantes (Double Monster, Ghoul Pack, Torcher).
  const moved = view.preview && kids.some((c) => view.sectionOf(c) === "inhabitant");
  const inhab = moved ? view.section("inhabitant", 6, der, kids) : "";
  // En partida: la tarjeta «II Condición» de La sala (y lo que la sala pone arriba por la condición).
  view.d.locked = true;
  let play = "";
  try {
    const ids = E.ROLLS.map((x) => x.id);
    const groups = view.manifest(der, ids).filter((g) => g.id === "condition" || (moved && g.id === "inhabitant"));
    const html = view.roomTab(der, "", ids, groups);
    const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
    play = [...doc.querySelectorAll(".circle-note, fieldset.choice, .cc-torcher, .m-condition, .m-inhabitant")].map((x) => x.outerHTML).join("");
  } finally { view.d.locked = false; }
  const card = view.lookup(name) ? view.card(name) : "";
  return { name, roll, inhab, play, card, excluded: der.conditionExcluded };
}

window.BSAppCard = {
  ready,
  /** La ficha de la app para un nombre del libro; "" si la app no la tiene. `beast` fuerza una criatura. */
  async html(name, beast = false) {
    const view = await ready;
    const b = beast ? name : null;
    return view.lookup(name, b) ? view.card(name, b) : "";
  },
  /** Lo que pinta la app cuando sale la condición `n` (d% de la Tabla B): `roll` = la sección «II Condición» al tirar,
   *  `play` = su tarjeta en La sala ya en partida, `card` = la ficha de su nombre. `preview` = con la propuesta. */
  condition(n, { preview = false, reroll = false } = {}) {
    return withState(n, preview, (view) => paintCondition(view, n), reroll);
  },
  /** Un clic dentro de lo que pintó la app (elegir, tirar en partida): lo hace la app y se vuelve a pintar. */
  act(n, { preview = false, choice = null, action = null, key = null, value = null } = {}) {
    return withState(n, preview, (view) => {
      if (choice) view.setChoice(choice, Number(value));
      else if (action === "live-roll") { view.d.locked = true; try { view.liveRoll(key); } finally { view.d.locked = false; } }
      else if (action === "poly-roll") view.polyRoll();
      else if (action && typeof view[action.replace(/-(\w)/g, (_, c) => c.toUpperCase())] === "function") view[action.replace(/-(\w)/g, (_, c) => c.toUpperCase())](key);
      else if (action === "legend-piece") { view.d.typed["condition.state.legendary-piece"] = Number(value); view.setChoice(E.LEGENDARY_MODE, 2); }
      return paintCondition(view, n);
    });
  },
};
window.dispatchEvent(new Event("bs-app-card"));
export { ready };
