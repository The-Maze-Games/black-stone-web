// La cámara: las Siete Tiradas con lo que cuelga de cada una, el juego dentro y el cierre.
// El marcado lleva clases con nombre (roll-section, derived-row, dice-row…) para el diseño final.
import { fichaHtml, familyName } from "./ficha.js";
import * as E from "./engine.js";
import { T, lang } from "./i18n.js";
import { acNum, askButton, atkNum, dcStep, distNum, getNumMode, getSystem, h, hpNum, idOf, store, withRes, withSpeed } from "./util.js";
import { ITEM_RUNES, classOf, runeName, runesOf, savesOf, sendasOf, skillsOf } from "./incursion.js";
import { Db, clean } from "./db.js";
import { I as RULE_PATHS } from "./rule-icons.js";
import { itemEs } from "./items-es.js";
import { canon, byBook } from "./habitantes-orden.js";
/** El nombre de un ítem para mostrar: en español si la app está en español; los datos siguen en inglés. */
const esName = (n) => (lang() === "es" ? itemEs(n) : n);
/** Lo típico de cada amenaza en el bestiario del libro (mediana por escalón): dados de golpe, PV, CA, ataque, +daño, ataques por turno. */
const SUGGEST_LADDER = [
  { hd: 2, hp: "Very Low", ac: "Moderate", atk: "Low", plus: 2, ma: 1 },
  { hd: 5, hp: "Low", ac: "Moderate", atk: "Moderate", plus: 4, ma: 1 },
  { hd: 7, hp: "Moderate", ac: "High", atk: "High", plus: 5, ma: 2 },
  { hd: 12, hp: "High", ac: "High", atk: "Very High", plus: 5, ma: 2 },
  { hd: 14, hp: "Very High", ac: "Very High", atk: "Very High", plus: 6, ma: 2 },
  { hd: 17, hp: "Legendary", ac: "Legendary", atk: "Legendary", plus: 7, ma: 2 },
  { hd: 20, hp: "Legendary", ac: "Legendary", atk: "Epic", plus: 12, ma: 3 },
];
const THREAT_EN = ["Low", "Moderate", "High", "Serious", "Severe", "Critical", "Archfiend"];
// Categorías y elementos de los ítems del libro (la ficha de un objeto mágico o un componente).
const ITEM_WORDS = { "Wondrous Item": "Objeto maravilloso", "Wondrous Item (consumable)": "Objeto maravilloso (consumible)", Armor: "Armadura",
  Weapon: "Arma", "Weapon/Tool": "Arma/Herramienta", "Potion (consumable)": "Poción (consumible)", Staff: "Bastón",
  Power: "Poder", Permanence: "Permanencia", Renewal: "Renovación", "Thirteenth Component": "Decimotercer componente" };
const itemWordEs = (x) => (lang() === "es" && typeof x === "string" ? ITEM_WORDS[x.trim()] ?? x : x);

/** La ficha de una condición: resumen, pruebas con su CD (cinco rombos), pasos (numerados si son secuencia), cura y Máster.
 *  Las tiradas que la app ya tira van en el árbol de abajo; aquí solo las que se tiran en la mesa (`info`). */
const COND_TABLES = new Set(["3.2", "3.3", "3.4"]);
const LEGEND_AUTHORS = { "Bookburner": "Alastor Guzman", "Bonebreaker": "Nadia Ramírez", "Braids the Smith": "Luis N. Jaime", "Epick Henpc": "Daniel Maximiliano Ruiz Cruz",
  "Gliblis": "Güs Siska", "Jim Foulweather": "Rafael Falcón", "Nutcrusher": "Diego Dozal", "Pawndissolver": "Olive You", "Pike Jumper": "Hugo Larrañaga",
  "Ser Failures": "Jaime Hernández", "Spell-Eater": "Duamn" };
/** School Forbiddance en el Sistema de Incursión (Agnostic): la escuela de la Tabla 3.4 se lee como su escuela de runas (manual, p. IV). */
const SCHOOL_RUNE = { Abjuration: "Protección", Conjuration: "Tiempo-Espacio", Divination: "Clarividencia", Enchantment: "Comando",
  Evocation: "Elementos", Illusion: "Ilusión", Necromancy: "Muerte", Transmutation: "Alteración" };
/** La tirada de magia salvaje (Wild Magic, Tabla 3.1): en partida se tira desde La sala y se ve el efecto. */
const WILD_KEY = "live.magic-use";
const POLY_KEY = "live.polymorph";
/** Lo que una condición trae de enemigos va en Habitantes (Double Monster, Ghoul Pack, Torcher). */
const TO_INHABITANTS = (c, cond) => ["condition.double.encounter", "condition.torcher.encounter"].some((k) => c.key === k || c.key.startsWith(k + "."))
  || (E.inRange(cond, 42, 45) && ["condition.fx.0", "condition.0"].includes(c.key));
/** Legendary Raider: en su lugar, qué Incursores de pieza trae (1 Caballo, 2 Alfil, 3 Torre, 4 Líder de otra Hoguera). */
const LEGEND_PIECE = "condition.state.legendary-piece";
// Los Incursores de pieza del Legendary Raider son habitantes con ficha (Giovani, 2026-12-09; orden del libro, PR #108).
const LEGEND_TROOP = ["Scoundrel Veteran (Bonfire Horse)", "Mystic Veteran (Bonfire Bishop)", "Brute Veteran (Bonfire Rook)", "Bonfire Leader (Bonfire King or Queen)"];
function conditionRuleHtml(cr, rolled = null) {
  const L = (o) => E.loc(o) ?? "";
  const dc = (d) => `<span class="cond-dc" title="${h(T("dcName")(d))}"><span class="cond-dc-pips" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<i${i <= dcStep(d) ? ' class="on"' : ""}></i>`).join("")}</span>${h(T("dcName")(d))}</span>`;
  // Las pruebas de un paso (las nieblas de Mistchamber) con su CD, debajo de su texto.
  const checks = (i) => (i.checks?.length ? `<span class="cond-mini">${i.checks.map((c) => `<span class="cond-mini-row"><span class="cond-mini-test">${h(L(c.test))}${c.note ? ` <i>(${h(L(c.note))})</i>` : ""}</span>${dc(c.dc)}</span>`).join("")}</span>` : "");
  const block = (b) => {
    switch (b.kind) {
      case "effect": return `<p class="cond-effect">${h(L(b.text))}</p>`;
      case "lore": return `<p class="cond-lore">${h(L(b.text))}</p>`;
      case "mm": return `<p class="cond-note cond-mm"><span class="cond-k">${h(T("condMM"))}</span>${h(L(b.text))}</p>`;
      case "cure": return `<p class="cond-note cond-cure"><span class="cond-k">${h(T("condCure"))}</span>${h(L(b.text))}</p>`;
      case "check": return `<div class="cond-check"><span class="cond-k">${h(/save/i.test(b.test.en) ? T("condSave") : T("condCheck"))}</span>
        <div><p class="cond-check-test">${h(L(b.test))}</p><p class="cond-check-who">${h(L(b.who))}</p>${b.text ? `<p class="cond-check-more">${h(L(b.text))}</p>` : ""}</div>${dc(b.dc)}</div>`;
      case "roll": return b.info ? `<div class="cond-roll"><span class="cond-dice">${h(b.die)}</span><p>${h(L(b.of))}${b.table ? `<span class="cond-tref">${h(T("table"))} ${h(b.table)}</span>` : ""}</p></div>` : "";
      case "steps": {
        const tag = b.ordered ? "ol" : "ul";
        return `<div class="cond-steps"><p class="cond-steps-h">${h(L(b.title))}</p><${tag}>${b.items.map((i) => `<li${rolled && i.label?.en === rolled ? ' class="is-rolled"' : ""}>${i.label ? `<b>${h(L(i.label))}${rolled && i.label?.en === rolled ? ` <span class="cond-rolled">${h(T("condRolled"))}</span>` : ""}</b>` : ""}<span>${h(L(i.text))}</span>${checks(i)}</li>`).join("")}</${tag}></div>`;
      }
    }
    return "";
  };
  return `<div class="cond-rule tone-${h(cr.tone ?? "gold")}"><p class="cond-summary">${h(L(cr.summary))}</p><!--cond-top-->${(cr.blocks ?? []).map(block).join("")}</div>`;
}

const EMPTY = () => ({ rolls: {}, typed: {}, buffers: {}, round: 0, locked: false, mimicHidden: true,
  live: [], liveBuffers: {}, deaths: 0, kills: {}, tab: "room", notes: "", outcome: null });

/** Las notas de las tablas C y D que sólo explican cómo leer la tabla: la app ya lo hace. */
const READING_NOTES = { C: ["*", "plain", "ore"], D: ["†"] };

/** «Arma 2 · 4.8» → «Arma»; «diez tiradas extra · 3 · C» → «diez tiradas extra». */
const groupTitle = (of) => of.replace(/\s·\s[\w.]+$/, "").replace(/(\s·\s|\s)\d+$/, "");
// Numerales romanos para los pisos de una tumba (hasta 39 de sobra).
const ROMAN_ALL = (n) => { let out = ""; for (const [v, r] of [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]]) while (n >= v) { out += r; n -= v; } return out; };
const REPEATED = /^(.*)\.(item|w)(\d+)$/;
const NOT_AMOUNTS = /^(Magical Infection|none|ninguno)$/i;
/** Resultados de tabla que no traen nada: la fila no se enseña. */
const NOTHING = /^no additional\b/i;
const DM_BOX = () => `<span class="dm-box" title="${h(T("dmCall"))}" aria-label="${h(T("dmCall"))}">DM</span>`;
const svg = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = {
  eye: svg('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  eyeOff: svg('<path d="M2 12s3.6-7 10-7c2 0 3.8.7 5.2 1.7M22 12s-3.6 7-10 7c-2 0-3.8-.7-5.2-1.7"/><path d="M3 3l18 18"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  heart: svg('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'),
  anvil: svg('<path d="M4 7h13a3 3 0 0 1-3 3h-1v3l3 4H7l3-4v-3H8a4 4 0 0 1-4-3z"/>'),
  warn: svg('<path d="M12 3l10 18H2z"/><path d="M12 10v5"/><path d="M12 18v.5"/>'),
};
/** Los iconos de las reglas especiales de una cámara: puerta falsa, luz que muere, infección. */
const RULE_ICON = Object.fromEntries(Object.entries(RULE_PATHS).map(([k, p]) => [k, svg(p)]));
/** Etiquetas del libro en corto: sin «(p. 101 dice…)», sin la tabla («— Tabla 4.5», «· 4.3»: basta la página), «; requiere explorar el nido» fuera
    (ya lo dice el título del grupo), y «diez tiradas extra de botín de cámara» → «+10 de botín». */
const CORPSE = /\.corpse\d+\./;
const VENDOR = /^condition\.market\.vendor(\d+)\./;
const ICON_SWORD = RULE_ICON.sword.replace("<svg", '<svg class="corpse-combat-icon"');
// La Decan House pregunta antes de tirar el Castigo si ya mataron al primero: entonces The Serpent Sun entra al sorteo.
const FIRST_KILL = "chamber.decan.first-kill";
// ¿Falta responder la pregunta del Serpent Sun? Mientras tanto no se puede entrar.
const serpentPending = (typed) => typed[FIRST_KILL] == null && Object.keys(typed).some((k) => k.endsWith(".serpent") && typed[k] === 1);
const SERPENT = { full: "The Serpent Sun (Imbalance)", arch: "The Serpent Sun", sin: "Imbalance", comp: "Sapient Metal splinter", page: 114 };
// Las tablas de metal común, metal especial y mineral: lo que sale de ellas va a una sola lista, por rareza.
const ORE = new Set(["4.3", "4.4", "4.5"]);
const TIERS = ["common", "uncommon", "rare", "very-rare", "legendary"];
const MAGIC = /^magical\s+(?!infection)/i;
/** «Magical clothing · Cap (Fabric)» → { name: «Cap (Fabric)», magic: true }; «Magical heavy armor» sigue igual, pero mágica. */
const magicOf = (full) => {
  const parts = full.split(" · ");
  const magic = parts.some((x) => MAGIC.test(x));
  return { name: magic && parts.length > 1 ? parts[parts.length - 1] : full, magic };
};
const short = (x) => String(x ?? "")
  .replace(/^(ten extra Chamber loot rolls|diez tiradas extra de botín de cámara)$/i, (m) => (/^ten/i.test(m) ? "+10 loot rolls" : "+10 de botín"))
  .replace(/\s*\((?:p\.|pp\.)[^)]*\)/g, "").replace(/\s*\([^)]*p\. \d+[^)]*\)/g, "")
  .replace(/\s*[—–]\s*(?:Table|Tabla)\s+[\w.]+(?:,\s*p\.\s*\d+)?/g, "")
  .replace(/\s·\s(?:(?:Table|Tabla)\s+)?(?:\d+(?:\.\w+)+|[A-D])(?=\s·|$)/g, "")
  .replace(/;\s*(?:requires exploring the nest|requiere explorar el nido)$/i, "")
  .replace(/^(?:rolls on|tiradas en la)\s+(?:Table|Tabla)\s+/i, (m) => (/^rolls/i.test(m) ? "Table " : "Tabla "))
  .trim();
const fold = (x) => String(x ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\u2018\u2019]/g, "'").toLowerCase().trim()
  .replace(/\badamantium\b/g, "adamantine"); // las tablas dicen Adamantium; el capítulo de materiales, Adamantine
/** Nombres que el libro usa para una ficha que se llama de otra forma (p. 222: la Blue Flower es el componente
 *  Smoke of Blue Flower; «Infernal's Fire» en la Tabla A es Infernal Fire; la astilla es Sapient Metal). */
/** «Amulet of Fire (pp. 121–122): …»: el nombre del botín único aparte de lo que hace. */
const HEAD = /^([^:()]{3,40}?)(\s*(?:\(pp?\.[^)]*\))?\s*:[\s\S]*)$/;
const ITEM_ALIAS = {
  "blue flower": "Smoke of Blue Flower", "blue flowers": "Smoke of Blue Flower", "1d4 blue flowers": "Smoke of Blue Flower",
  "incense of blue flower": "Smoke of Blue Flower", "infernal's fire": "Infernal Fire", "sapient metal splinter": "Sapient Metal",
  "a sapient metal splinter": "Sapient Metal", "everglowing mushroom": "Everglowing Mushroom (1d4 units)", "angel feathers": "Angel's Feathers",
  "1d4 angel feathers": "Angel's Feathers", "1d4 butler's beans": "Butler Beans", "butler's beans": "Butler Beans", "1d4 fruit of wonder": "Fruits of Wonder",
  "fruit of wonder": "Fruits of Wonder", "1d4 units of primordial soil": "Primordial Soil", "a cuzgulda": "Cuzgulda", "the book of roots": "Book of Roots",
  "1d4 units of fiend blood": null,
  // Botín único de cámaras (Hellmouth pp. 121–123, Chamber of Dreams p. 131, Builder's Hall).
  "amulet of fire": "The Amulet of Fire", "pearls of truth": "The Pearls of Truth", "count's blade": "The Count's Blade",
  "endless scroll": "The Endless Scroll", "one builder's tools": "Builder's Tool", "builder's tools": "Builder's Tool", "onirita": "Onirite", "herramienta de constructor": "Builder's Tool",
};
/** El metal de un arma o armadura: «Helmet (special metal)» + «Mithral (1d6 units)» → «Helmet (Mithral)».
 *  Un «Common Metal», «Special Metal» o «Mineral» sólo manda a otra tabla, así que el arma sigue sin metal. */
const METAL_SLOT = /\((?:common|special) metal\)/i;
const noUnits = (x) => String(x).replace(/\s*\([^()]*\bunits?\)\s*$/i, "");
// Los componentes del Arma Definitiva: el nombre aparte del contexto («Astral Matter» · «en el lodo»).
const COMPONENTS = ["Angel's Feathers", "Astral Matter", "Dipolarite", "Night's Water", "Primordial Soil", "Infernal's Fire", "Infernal Fire",
  "Blue Flowers", "Blue Flower", "Raw Magic", "Ichor", "Tears of the Gods", "Sapient Metal Splinter", "Dragon's Fire", "Aether", "Incense of Blue Flower"];
const splitContext = (text) => {
  const raw = String(text ?? "").trim();
  const name = COMPONENTS.find((c) => raw.toLowerCase().startsWith(c.toLowerCase()));
  if (!name) return [raw, ""];
  const ctx = raw.slice(name.length).replace(/^[\s;,:·—-]+/, "").trim();
  return [name, ctx ? ctx.charAt(0).toUpperCase() + ctx.slice(1) : ""];
};
const isRedirect = (x) => /^(?:common metal|special metal|mineral)$/i.test(String(x).trim());
const withMetal = (gear, metal) => (isRedirect(metal) ? gear : gear.replace(METAL_SLOT, `(${noUnits(metal).replace(/\s*\(.*\)$/, "")})`));
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII"];
const L_HP = () => T("statLabels").HP ?? "HP";
/** Calavera de la escala de amenaza (una por escalón, como las dificultades de un shooter). */
/** La calavera grande del sello: con cada escalón se oscurece, se agrieta, le salen cuernos y le arden los ojos
    (Giovani, 2026-12-07: «una calavera que se pone más void o peligrosa»). */
const SKULL_TONES = [
  { bone: "#e9dfcc", edge: "#8e877c", eye: "#140d0b", glow: 0 },
  { bone: "#d4c6ad", edge: "#7d6f5c", eye: "#140d0b", glow: 0 },
  { bone: "#b39f88", edge: "#6d3a30", eye: "#3a0a0e", glow: .25 },
  { bone: "#8f4a3f", edge: "#b3121e", eye: "#b3121e", glow: .45 },
  { bone: "#5e1015", edge: "#e0434d", eye: "#ff4d58", glow: .65 },
  { bone: "#26080a", edge: "#e0434d", eye: "#ff5a63", glow: .85 },
  { bone: "#070304", edge: "#ff2e3b", eye: "#fff1f1", glow: 1 },
];
const skullBig = (step) => {
  const c = SKULL_TONES[Math.max(0, Math.min(6, step))];
  const horns = step >= 4 ? `<path class="sk-horn" d="${step >= 6 ? "M17 20C5 16 1 6 4-2c3 9 9 13 18 14Z M47 20c12-4 16-14 13-22-3 9-9 13-18 14Z" : "M16 19C8 15 5 8 8 2c2 7 7 10 13 11Z M48 19c8-4 11-11 8-17-2 7-7 10-13 11Z"}" fill="${c.bone}" stroke="${c.edge}" stroke-width="1.2"/>` : "";
  const cracks = step >= 2 ? `<path d="M31 7l2 6-3 5 3 5M44 12l-3 5 2 3" fill="none" stroke="${c.edge}" stroke-width="1.3" stroke-linecap="round" opacity=".85"/>` : "";
  const glow = c.glow ? `<filter id="skg${step}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${1 + c.glow * 2.5}"/></filter>` : "";
  const eyes = (blur) => `<g fill="${c.eye}"${blur ? ` filter="url(#skg${step})" opacity="${c.glow}"` : ""}><ellipse cx="23" cy="30" rx="6" ry="${step >= 5 ? 5 : 6.5}"/><ellipse cx="41" cy="30" rx="6" ry="${step >= 5 ? 5 : 6.5}"/></g>`;
  return `<svg class="bst-skull" viewBox="-2 -4 68 68" aria-hidden="true"><defs>${glow}${step >= 4 ? `<radialGradient id="ska"><stop offset="0" stop-color="#b3121e" stop-opacity=".6"/><stop offset="1" stop-color="#b3121e" stop-opacity="0"/></radialGradient>` : ""}</defs>
    ${step >= 4 ? `<circle cx="32" cy="30" r="32" fill="url(#ska)" opacity="${c.glow}"/>` : ""}
    ${horns}
    <path d="M32 6C18 6 9 16 9 28c0 8 4 13 9 16v7c0 2 1 3 3 3h4v-5h4v5h6v-5h4v5h4c2 0 3-1 3-3v-7c5-3 9-8 9-16C55 16 46 6 32 6Z" fill="${c.bone}" stroke="${c.edge}" stroke-width="1.6"/>
    ${cracks}${eyes(false)}${c.glow ? eyes(true) : ""}
    <path d="M32 37l-3.2 6h6.4Z" fill="${step >= 5 ? c.edge : "#140d0b"}"/></svg>`;
};
/** Iconos de las piedras: escudo (CA), corazón (PV), mira (bono), colmillo (daño). */
const STONE_IC = {
  ac: "M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5Z",
  hp: "M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11Z",
  bonus: "M11 2h2v4h-2ZM11 18h2v4h-2ZM2 11h4v2H2ZM18 11h4v2h-4ZM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z",
  die: "M5 3c4 3 6 9 6 18-3-4-6-10-6-18Zm14 0c-4 3-6 9-6 18 3-4 6-10 6-18Z",
};
const SKULL = "M12 1.8C6.6 1.8 3 5.6 3 10.3c0 2.8 1.3 4.9 3 6.1V20c0 .6.4 1 1 1h1.8v-2.2h1.7V21h3v-2.2h1.7V21H17c.6 0 1-.4 1-1v-3.6c1.7-1.2 3-3.3 3-6.1 0-4.7-3.6-8.5-9-8.5ZM8.4 14.2a2.4 2.6 0 1 1 0-5.2 2.4 2.6 0 0 1 0 5.2Zm7.2 0a2.4 2.6 0 1 1 0-5.2 2.4 2.6 0 0 1 0 5.2Zm-3.6 2.6-1.3-2.4h2.6Z";
/** Tiradas al aparecer, por criatura (la sala ya las tira sola; la ficha recuerda cuáles son). */
export const APPEAR = {
  Hydra: { en: "Roll 1d4+1 for the heads of each Hydra (Table D, p. 255). Hit dice: 3d12 per head.", es: "Tira 1d4+1 para las cabezas de cada Hydra (Tabla D, p. 255). Dados de golpe: 3d12 por cabeza." },
  "Moon Giant (Black Rook)": { en: "Roll d% on Table 5.2 Lunar Phases: Full Moon 01-13, Waxing 14-38, Half-moon 39-62, Waning 63-87, New Moon 88-00.", es: "Tira d% en la Tabla 5.2 Fases lunares: Luna Llena 01-13, Creciente 14-38, Media Luna 39-62, Menguante 63-87, Luna Nueva 88-00." },
  "Sun Giant (Red Rook)": { en: "Roll d% on Table 5.3 Solar Phases: Night 01-20, Day 21-80, Sunset 81-00.", es: "Tira d% en la Tabla 5.3 Fases solares: Noche 01-20, Día 21-80, Atardecer 81-00." },
  "Dire Wolf": { en: "When Table D says Beasts, roll d% on Table 5.1 (below) for which beast.", es: "Cuando la Tabla D dice Beasts, tira d% en la Tabla 5.1 (abajo) para saber qué bestia." },
};
const r0 = (d) => d.rolls.chamber != null;

const PHASES_ES = { "Full Moon Phase": "Luna Llena", "Waxing Phase": "Creciente", "Half-moon Phase": "Media Luna", "Waning Moon Phase": "Menguante", "New Moon Phase": "Luna Nueva", "Night Phase": "Noche", "Day Phase": "Día", "Sunset Phase": "Atardecer" };
const phaseName = (x) => (lang() === "es" ? PHASES_ES[x] ?? x : x);
/** El otro nombre del libro, de subtítulo (Giovani, 2026-12-09): la Black Queen es Stonegaze (p. 366), el Red King The Bloodknight (p. 368). */
/** Un habitante en singular: «Nothics» → Nothic, «Rookie Hitmen» → Rookie Hitman. «Rhinoceros», «Succubus» se quedan. */
/** Hitmen se queda así (Giovani, 2026-12-09: «Hitmen, no Hitman»), también en «Rookie Hitman» del bestiario. */
const singular = (name) => (/[,:]/.test(name) ? String(name) : String(name).replace(/(\S+)$/, (w) => (/^hitm[ae]n$/i.test(w) ? "Hitmen" : /men$/i.test(w) ? w.replace(/men$/i, "man") : /(?:us|ss|os|is)$/i.test(w) ? w : w.replace(/s$/i, ""))));
/** La misma criatura con otro nombre (Giovani, 2026-12-09), según el orden del libro (js/habitantes-orden.js): sameAs da el nombre
 *  de su ficha y sameName cómo se lee en la lista, con su subtítulo entre paréntesis («Dark Stalker» → «Dark Hunter (Black Horse)»). */
export const sameAs = (name) => { const c = canon(name); return c && c.link !== String(name ?? "").trim() ? c.link : null; };
export const sameName = (name) => { const c = canon(name); return c ? (c.sub ? `${c.name} (${c.sub})` : c.name) : name; };
/** Un habitante como se lee en La sala y el Bestiario: su nombre de ficha (sameName) y en singular, con la pieza entre paréntesis. */
export const troopLabel = (name) => (canon(name) ? sameName(name) : String(name).replace(/^(.*?)(\s*\([^()]*\))?$/, (x, a, b) => singular(a) + (b ?? "")));
export { byBook };
/** El lugar en el libro de una fila de Habitantes (o de la fila que envuelve, como los Raiders con su equipo). */
/** Los que vienen sin dado en un resultado de la Tabla D («Black Pawn plus 1d8+1 Hitmen» → «Black Pawn»), con su nombre de tropa. */
const soloOf = (name) => String(name).split(/\s+(?:plus|and|&)\s+|\s+\+\s*/i).map((x) => x.trim()).map((x) => x.replace(/^1\s+/, "")).filter((x) => x && !/\d/.test(x))
  .map((x) => E.troopName(x.replace(/\)$/, "").replace(/\s*\([^)]*$/, (m) => m + ")")));

/** Los que trae la condición con su nombre de tropa: Ghoul Pack son Ghouls, Raiders in Distress son Common Raiders (Giovani). */
const condTroop = (key, cond) => !key.startsWith("condition.") ? null : E.inRange(cond, 42, 45) ? "Ghouls" : E.inRange(cond, 56, 59) ? "Common Raider"
  : key === "condition.market.visitors" ? "Common Raider" : null;
/** Su subtítulo: los del mercado Myconid «Llegaron al mercado» (Giovani). */
const condTroopSub = (key) => (key === "condition.market.visitors" ? T("marketVisitors") : null);

export const rowRank = (r) => { const v = r.dataset.rank ?? r.querySelector("[data-rank]")?.dataset.rank; return v == null || v === "" ? null : +v; };

export class ChamberView {
  constructor(tables, onLogChange) {
    this.t = tables;
    this.onLogChange = onLogChange;
    this.d = { ...EMPTY(), ...store.get("bs.draft", {}) };
    this.log = store.get("bs.log", []);
    this.mimics = store.get("bs.mimics", false);
  }

  save() { store.set("bs.draft", this.d); }

  // ---------------------------------------------------------------- cambios

  /** Una de las siete. Cambiar la cámara vacía todo lo demás (p. 84). */
  setRoll(id, raw) {
    const d = this.d;
    d.buffers[id] = raw;
    const der = E.derive(d.rolls, this.t);
    const n = E.typedValue(raw, id === "entries" ? der.entryDie : E.rollDef(id).die);
    const [a, b] = E.rangeOf(id, der);
    const before = d.rolls;
    let after;
    if (n == null || n < a || n > b) {
      after = id === "chamber" ? {} : { ...before };
      delete after[id];
    } else after = E.typeRoll(before, id, n);
    if (id === "chamber" && after.chamber !== before.chamber) { d.buffers = { chamber: raw }; d.typed = {}; d.noAuto = []; }
    else d.typed = E.keep(d.typed, before, after);
    d.rolls = after;
    this.autoRoll();
    this.save();
  }

  /** Las derivadas se tiran solas: el Máster sólo escribe las siete. Cada casilla sigue editable.
   *  No se tocan las elecciones del Máster, lo que se saca jugando (vetas, forrajeo) ni lo que él vació a mano. */
  autoRoll() {
    const d = this.d;
    const skip = new Set(d.noAuto ?? []);
    const die = (f) => { let v = 0; for (let i = 0; i < f.times; i++) v += 1 + Math.floor(Math.random() * f.sides); return v; };
    for (let pass = 0; pass < 40; pass++) {
      let more = false;
      for (const c of this.children()) {
        if (d.typed[c.key] != null || c.extraction || c.kind === "inside" || skip.has(c.key) || !c.formula) continue;
        let v = null;
        for (let i = 0; i < 200 && v == null; i++) { const x = die(c.formula); if (E.answerValid(c, x, this.t)) v = x; }
        if (v == null) continue;
        d.typed[c.key] = v;
        delete d.buffers[c.key];
        // The Serpent Sun es una cara más del sorteo (1 de 13). Si sale, se pregunta si ya mataron a su primer Castigo;
        // con «No» se queda el resultado del d12, que ya está tirado.
        if (this.isPunishment(c) && Math.random() < 1 / 13) { d.typed[`${c.key}.serpent`] = 1; delete d.typed[FIRST_KILL]; }
        more = true;
      }
      // Lo que el libro deja elegir (Gigantes o Ángeles, Pico/Martillo/Hacha) también sale al azar.
      for (const c of this.children()) {
        const r = (n) => 1 + Math.floor(Math.random() * n);
        if (c.options && d.typed[c.choiceKey] == null) { d.typed[c.choiceKey] = r(c.options.length); more = true; }
        if (c.pick && d.typed[c.key] != null) {
          for (let i = 1; i <= c.formula.total(d.typed[c.key]); i++) {
            if (d.typed[`${c.key}.kind${i}`] == null) { d.typed[`${c.key}.kind${i}`] = r(c.pick.length); more = true; }
          }
        }
      }
      if (!more) break;
    }
  }

  /** Una tirada derivada. Lo que colgaba de ella se borra: dependía de este valor. */
  setChild(key, raw) {
    const d = this.d;
    const c = this.children().find((x) => x.key === key);
    if (!c) return;
    d.buffers[key] = raw;
    const n = E.typedValue(raw, c.formula.die);
    // Vaciar una casilla a mano la deja vacía: la tirada automática no vuelve a llenarla.
    d.noAuto = (d.noAuto ?? []).filter((k) => k !== key && !k.startsWith(key + "."));
    if (String(raw).trim() === "") d.noAuto.push(key);
    for (const k of Object.keys(d.typed)) {
      if (k.startsWith(key + ".") && k !== `${key}.chance`) { delete d.typed[k]; delete d.buffers[k]; }
    }
    if (n != null && E.answerValid(c, n, this.t)) { d.typed[key] = n; this.autoRoll(); }
    else delete d.typed[key];
    this.save();
  }

  setChoice(key, value) {
    this.d.typed[key] = value;
    if (key === E.DOUBLE_MODE && value === 2) this.drop("condition.double.encounter");
    if (key === E.TORCHER_TRIGGER && value === 0) this.drop("condition.torcher.encounter");
    if (key === E.LEGENDARY_MODE && value === 2) this.drop("condition.fx.0");
    if (key === E.BLACK_SPOT && value === 0) this.drop("inhabitant.blackspot");
    this.autoRoll();
    this.save();
  }

  drop(prefix) {
    for (const map of [this.d.typed, this.d.buffers]) {
      for (const k of Object.keys(map)) if (k === prefix || k.startsWith(prefix + ".")) delete map[k];
    }
  }

  children() { return E.children(this.d.rolls, E.derive(this.d.rolls, this.t), this.t, this.d.typed); }

  reset() { this.d = EMPTY(); this.save(); }

  /** Entra si ya está todo; si no, lleva el foco a lo primero que falta. */
  enter(root) {
    if (serpentPending(this.d.typed)) {
      const q = root.querySelector(".archfiend-row.is-asking .archfiend-answer");
      q?.focus();
      q?.scrollIntoView({ block: "center", behavior: "smooth" });
      return false;
    }
    if (E.blockers(this.d.rolls, this.d.typed, this.t).ready) {
      this.d.locked = true;
      this.d.round = 0;
      this.d.tab = "room";
      this.save();
      return true;
    }
    const missing = root.querySelector(".roll-input:not(:disabled)[value=''], [aria-invalid='true'], .is-needed input");
    missing?.focus();
    missing?.scrollIntoView({ block: "center", behavior: "smooth" });
    return false;
  }

  recordLive(key) {
    const item = E.live(this.d.rolls, E.derive(this.d.rolls, this.t)).find((x) => x.key === key);
    if (!item) return;
    const b = this.d.liveBuffers[key] ?? {};
    const die = E.formulaOf(item.extra.die ?? "")?.die ?? "d%";
    const r = E.resolveLive(item, { chance: E.typedValue(b.chance, "d%"), total: E.typedValue(b.total, die) }, this.t);
    if (!r) return;
    this.d.live.push({ key, round: this.d.round, label: E.loc(item.extra.of), ...r });
    this.d.liveBuffers[key] = {};
    this.save();
  }

  /** Tirar una ocurrencia desde su tarjeta: la web tira el dado y lo anota en el registro de la cámara. */
  liveRoll(key) {
    const item = E.live(this.d.rolls, E.derive(this.d.rolls, this.t)).find((x) => x.key === key);
    if (!item) return;
    const e = item.extra, ch = E.Chance.of(e.chance ?? ""), f = E.formulaOf(e.die ?? "");
    const roll = (n) => 1 + Math.floor(Math.random() * n);
    const chance = ch ? roll(100) : null;
    let total = null;
    if (f) { total = 0; for (let i = 0; i < f.times; i++) total += roll(f.sides); }
    const r = E.resolveLive(item, { chance, total }, this.t);
    if (!r) return;
    this.d.live.push({ key, round: this.d.round, label: E.loc(e.of), ...r, roll: chance ?? total, at: Date.now() });
    // Pasado el momento, la tarjeta vuelve a su pista.
    clearTimeout(this.flashTimer);
    this.flashTimer = setTimeout(() => this.rerender?.(), 5200);
    this.save();
  }

  /** La Bestia de Polymorphic Field (Tabla 5.1), tirada en partida y anotada como las demás. */
  polyRoll() {
    const v = 1 + Math.floor(Math.random() * 100);
    this.d.live.push({ key: POLY_KEY, round: this.d.round, label: E.loc({ en: "Polymorphic Field · Beast", es: "Polymorphic Field · Bestia" }), text: this.t.name("5.1", v), page: this.t.page("5.1", v), table: "5.1", value: v, roll: v, at: Date.now() });
    this.save();
  }

  close(form) {
    const d = this.d, t = this.t, r = d.rolls, der = E.derive(r, t);
    const name = (roll, table) => (r[roll] != null && !E.skipped(roll, r, t) ? t.name(table, r[roll]) : "—");
    this.log.unshift({
      at: Date.now(),
      chamber: r.chamber != null ? t.chamberName(r.chamber) : "?",
      page: r.chamber != null ? t.page("A", r.chamber) : null,
      condition: der.conditionExcluded ? "—" : name("condition", "B"),
      loot: name("loot", "C"), inhabitant: name("inhabitant", "D"),
      entries: der.entries, timer: der.timer, sealed: der.sealed, open: der.open,
      rounds: d.round, outcome: form.outcome, deaths: d.deaths, kills: Object.values(d.kills ?? {}).reduce((a, n) => a + n, 0),
      notes: (form.notes || "").trim(), rolls: r, typed: d.typed, live: d.live,
    });
    store.set("bs.log", this.log);
    this.reset();
    this.onLogChange?.();
  }

  // ---------------------------------------------------------------- pintar

  render() {
    // Una cámara guardada de antes (con derivadas sin tirar) se completa al abrirla.
    if (!this.d.locked && this.d.rolls.chamber != null) this.autoRoll();
    const d = this.d, der = E.derive(d.rolls, this.t);
    const kids = this.children();
    this.fresh = new Set();
    const ids = E.ROLLS.map((x) => x.id).filter((id) => id !== "mimic" || this.mimics);
    // El cartel de la izquierda solo invita a tirar la cámara: con ella tirada, su ficha va arriba de La sala.
    const poster = r0(d) ? "" : this.poster(der);
    const sections = ids.map((id, i) => this.section(id, i + 1, der, kids)).join("");
    const ladder = this.ladder(ids, der);
    // Con las siete escritas, la columna se esconde y queda una tira con los números (se puede volver a abrir).
    const complete = r0(d) && (d.locked || this.rollsDone());
    // Mientras se escribe en la columna no se pliega: se pliega al salir de ella.
    const folded = complete && !this.showRolls && !this.holdRolls;
    const hideBtn = complete ? `<button type="button" class="quiet side-fold" data-action="rolls-hide">${h(T("hideRolls"))}</button>` : "";
    this.seen = this.fresh;
    const side = (extra = "") => folded ? "" : `<aside class="chamber-side">${poster}${ladder}${extra}${hideBtn}</aside>`;
    const enter = `<button type="button" class="primary" data-action="enter">${h(T("enter"))}</button>`;
    // «Entrar» y «Nueva cámara» viven en un solo lugar: con las tiradas (la columna, o la tira cuando se pliega).
    const again = Object.keys(d.rolls).length ? askButton(this.asking, "new", T("newChamber"), T("confirmNew"), T("yes"), T("cancel")) : "";
    const strip = folded ? this.rollStrip(ids, d.locked ? "" : enter + again) : "";
    if (d.locked) {
      return `<div class="chamber${folded ? " is-folded" : ""}" data-state="playing">
        ${side()}
        <div class="chamber-body">${strip}${this.playing(der, sections, ids)}</div>
        ${this.pop()}
      </div>`;
    }
    return `<div class="chamber${folded ? " is-folded" : ""}" data-state="setup">
      ${side(r0(d) ? `<div class="side-actions">${enter}${again}</div>` : "")}
      <div class="chamber-body">
        ${strip}${sections}
      </div>
      ${this.pop()}
    </div>`;
  }

  /** Las siete en una escalera: dónde vas, qué salió, y un salto a cada una. */
  ladder(ids, der) {
    const d = this.d, r = d.rolls, t = this.t;
    const next = d.locked ? null : r.chamber == null ? "chamber" : E.pending(r, t)[0];
    const items = ids.map((id, i) => {
      const skip = r.chamber != null && E.skipped(id, r, t);
      const fixed = skip && id === "entries" && der.entryChange === "fixed";
      const state = id === next ? "is-current" : skip && !fixed ? "is-skipped" : r[id] != null || fixed ? "is-done" : "";
      const stamp = r[id] != null ? this.isNew(`fill:${id}:${r[id]}`).replace("is-new", "is-stamped") : "";
      return `<li class="ladder-item ${state}${stamp}${id === "mimic" ? " is-mimic" : ""}">
        <label class="ladder-label" for="${idOf(`roll.${id}`)}"><span class="ladder-n">${ROMAN[i]}</span><span class="ladder-name">${h(T(`roll_${id}`))}</span></label>
        ${this.rollBox(id, der, skip, fixed)}
      </li>`;
    }).join("");
    // Mímicos (p. 85) es opcional: arriba, un botón que se vuelve la tirada VII al pulsarlo.
    const add = !d.locked && !this.mimics ? `<li class="ladder-item ladder-add"><button type="button" data-action="mimics-on">
        <span class="ladder-n">VII</span><span class="ladder-name">${h(T("useMimics"))}</span><span class="page">${h(T("page")(85))}</span></button></li>` : "";
    return `<section class="ladder" aria-label="${h(T("theRolls"))}"><h2 class="ladder-title">${h(T("theRolls"))}</h2><ol>${items}${add}</ol>${d.locked ? "" : this.blackSpotChoice()}</section>`;
  }

  /** Las siete, plegadas en una tira: el número de cada una, «Ver tiradas» y, antes de entrar, Mímicos y «Entrar». */
  rollStrip(ids, enter) {
    const d = this.d, r = d.rolls;
    const cells = ids.map((id, i) => {
      const skip = E.skipped(id, r, this.t);
      return `<li class="${skip ? "is-skipped" : ""}"><span class="ladder-n">${ROMAN[i]}</span><span class="strip-name">${h(T(`roll_${id}`))}</span><b class="strip-v">${r[id] != null ? h(String(r[id])) : "—"}</b></li>`;
    }).join("");
    const mimics = !d.locked && !this.mimics ? `<button type="button" class="quiet" data-action="mimics-on">${h(T("useMimics"))} <span class="page">${h(T("page")(85))}</span></button>` : "";
    return `<nav class="roll-strip" aria-label="${h(T("theRolls"))}"><ol>${cells}</ol>
      <div class="strip-actions"><button type="button" class="quiet" data-action="rolls-show">${h(T("showRolls"))}</button>${mimics}${enter}</div></nav>`;
  }

  /** « is-new» la primera vez que se pinta algo: así entra con animación y lo de antes se queda quieto. */
  isNew(key) {
    this.fresh?.add(key);
    return this.seen && !this.seen.has(key) ? " is-new" : "";
  }

  /** Lo que salió de una tirada, en pocas palabras: «7 Weapons», «Veteran Raider (Rook) y 5 Raiders». */
  tally(id, der, kids) {
    const d = this.d, r = d.rolls;
    const all = kids.filter((c) => this.sectionOf(c) === id && !c.extraction);
    const parentOf = this.treeParents(kids);
    // El segundo encuentro (Double Monster) y el de Torcher son tropa como la de la tirada VI.
    const moved = (k) => id === "inhabitant" && /^condition\.(?:double|torcher)\.encounter$/.test(k ?? "");
    const top = (c) => { let p = parentOf.get(c.key); while (p && /\.chance$/.test(p)) p = parentOf.get(p); return !p || moved(p); };
    const out = [];
    for (const e of this.fixedLinesOf(id, der, E.skipped(id, r, this.t))) {
      const of = typeof e.of === "string" ? e.of : E.loc(e.of);
      if (e.kind === "one") out.push(e.n > 1 ? `${e.n} ${of}` : of);
      else if (e.kind === "dm") out.push(short(of));
      else if (e.name) out.push(e.name);
    }
    const groups = new Set();
    for (const c of all) {
      if (d.typed[c.key] == null || CORPSE.test(c.key) || !top(c)) continue;
      // «diez tiradas extra de botín · 1…10»: una sola mención, «+10 de botín».
      const many = /^(.*) · \d+$/.exec(this.label(c));
      if (c.table && many) { if (!groups.has(many[1])) { groups.add(many[1]); out.push(short(many[1])); } continue; }
      if (moved(c.key)) { out.push(...soloOf(this.t.name("D", d.typed[c.key]))); continue; }
      if (c.table || !["count", "extra", "times"].includes(c.kind) || !c.formula) continue;
      const gate = parentOf.get(c.key);
      if (gate && /\.chance$/.test(gate)) { const g = kids.find((x) => x.key === gate); if (g?.chance && !g.chance.passes(d.typed[gate])) continue; }
      const n = c.formula.total(d.typed[c.key]);
      // Con nombre propio («Hydras», y la fila dice dónde): «7 Hydras (cerca de la entrada)».
      const pack = condTroop(c.key, r.condition);
      if (n > 0) out.push(c.name && c.name !== this.chosenName(c) ? `${n} ${c.name} (${this.chosenName(c).toLowerCase()})` : `${n} ${pack ?? this.chosenName(c)}`);
    }
    if (id !== "inhabitant") return out;
    // Los mismos enemigos se apilan: «Master Hitmen (Black Pawn)» dos veces es «2 Master Hitmen (Black Pawn)», 5 y 3 Hitmen son 8.
    const sum = new Map();
    for (const x of out) {
      const m = /^(\d+) (.+)$/.exec(x), [n, who] = m ? [+m[1], m[2]] : [1, x];
      sum.set(who, (sum.get(who) ?? 0) + n);
    }
    return [...sum].map(([who, n]) => (n === 1 && !out.some((x) => x === `1 ${who}`) ? who : `${n} ${who}`));
  }

  /** De quién cuelga cada fila (la misma regla que treeOf). */
  treeParents(own) {
    const keys = new Set(own.map((c) => c.key));
    const parentOf = new Map();
    for (const c of own) {
      if (keys.has(`${c.key}.chance`)) { parentOf.set(c.key, `${c.key}.chance`); continue; }
      const self = c.key.replace(/\.chance$/, "");
      let p = null;
      for (const k of keys) if (k !== self && self.startsWith(k + ".") && (!p || k.length > p.length)) p = k;
      parentOf.set(c.key, p);
    }
    return parentOf;
  }

  /** La lista de la ficha: condición, entradas, temporizador, botín y habitantes, con lo que salió y su página. */
  ledger(der, kids) {
    const t = this.t, r = this.d.rolls;
    const rows = [];
    const join = (xs) => xs.length > 1 ? `${xs.slice(0, -1).join(", ")} ${T("andWord")} ${xs[xs.length - 1]}` : xs[0] ?? "";
    const noDice = (x) => String(x).replace(/\s*\((?:\d*d\d+|\d+)[^)]*\)/g, "").trim();
    const cond = r.condition != null && !E.skipped("condition", r, t) && !der.conditionExcluded ? der.rule?.fixedCondition ?? r.condition : null;
    if (cond != null && !/^no condition$/i.test(t.name("B", cond))) {
      // Solo el nombre de la condición (Giovani, 2026-12-09): lo que trae se ve en su sección.
      const nm = noDice(t.name("B", cond).replace(/\s+by\s+.+$/, ""));
      rows.push(["condition", nm, t.page("B", cond)]);
    }
    if (der.entries != null && (r.entries != null || der.entryChange === "fixed")) rows.push(["entries", String(der.entries)]);
    if (der.sealed) rows.push(["timer", T("sealed")]);
    else if (der.open) rows.push(["timer", T("noCountdown")]);
    else if (der.timer != null) rows.push(["timer", T("rounds")(der.timer)]);
    for (const [id, tb] of [["loot", "C"], ["inhabitant", "D"]]) {
      if (r[id] == null || E.skipped(id, r, t)) continue;
      const got = this.tally(id, der, kids);
      rows.push([id, got.length ? join(got) : noDice(t.name(tb, r[id])), t.page(tb, r[id])]);
    }
    if (!rows.length) return "";
    return `<dl class="entry-ledger">${rows.map(([k, v, pg]) => `<div class="${this.isNew(`fact:${k}:${v}`).trim()}"><dt>${h(T(`roll_${k}`))}</dt><dd>${h(v)}${pg ? ` <span class="page">${h(T("page")(pg))}</span>` : ""}</dd></div>`).join("")}</dl>`;
  }

  /** La cabecera tipo cartel: número y nombre de la cámara, y en una línea lo que ya se sabe de ella. */
  poster(der) {
    const t = this.t, r = this.d.rolls;
    if (r.chamber == null) return `<header class="poster is-empty"><p class="poster-name">${h(T("posterEmpty"))}</p><p class="poster-hint">${h(T("posterHint"))}</p></header>`;
    const facts = [];
    const cond = r.condition != null ? t.name("B", der.rule?.fixedCondition ?? r.condition) : null;
    if (!E.skipped("condition", r, t) && !der.conditionExcluded && cond && !/^no condition$/i.test(cond)) facts.push(["condition", cond]);
    if (der.entries != null && (r.entries != null || der.entryChange === "fixed")) facts.push(["entries", der.entries]);
    if (der.sealed) facts.push(["timer", T("sealed")]);
    else if (der.open) facts.push(["timer", T("noCountdown")]);
    else if (der.timer != null) facts.push(["timer", T("rounds")(der.timer)]);
    if (!E.skipped("loot", r, t) && r.loot != null) facts.push(["loot", t.name("C", r.loot)]);
    if (!E.skipped("inhabitant", r, t) && r.inhabitant != null) facts.push(["inhabitant", t.name("D", r.inhabitant)]);
    return `<header class="poster${this.isNew("poster:" + r.chamber)}">
      <p class="poster-n">${h(String(r.chamber).padStart(2, "0"))}</p>
      <h1 class="poster-name">${h(t.chamberName(r.chamber))} <span class="page">${h(T("page")(t.page("A", r.chamber)))}</span></h1>${t.chamberAuthor(r.chamber) ? `<p class="poster-author">${h(T("byAuthor")(t.chamberAuthor(r.chamber)))}</p>` : ""}
      ${facts.length ? `<dl class="poster-facts">${facts.map(([k, v]) => `<div class="fact${this.isNew(`fact:${k}:${v}`)}"><dt>${h(T(`roll_${k}`))}</dt><dd>${h(v)}</dd></div>`).join("")}</dl>` : ""}
    </header>`;
  }

  /** Una de las siete, con su resultado y lo que cuelga de ella. */
  section(id, n, der, kids) {
    const d = this.d, t = this.t, r = d.rolls;
    const skip = r.chamber != null && E.skipped(id, r, t);
    const fixed = skip && id === "entries" && der.entryChange === "fixed";
    const page = { last: this.mainPage(id, der) };
    const all = kids.filter((c) => this.sectionOf(c) === id && !c.extraction);
    // El temporizador va en una sola línea: «4 rondas · abierta 1d6+1 [5] = 6».
    const win = id === "timer" && !der.sealed && !der.open ? all.find((c) => c.kind === "window") : null;
    const own = all.filter((c) => c !== win);
    const fixedLines = this.fixedLinesOf(id, der, skip);
    const lootDm = id === "loot" && r.loot != null && !skip && !own.some((c) => c.from === "loot") && !NOT_AMOUNTS.test(t.name("C", r.loot));
    // Magically Infected Monster (17-21, p. 89): los habitantes también llevan la etiqueta «Infectado».
    if (id === "inhabitant") this.infected = !!der.rule?.infected || (!der.conditionExcluded && E.inRange(der.rule?.fixedCondition ?? r.condition, 17, 21));
    // En Habitantes, si las filas de abajo ya nombran a cada criatura, el renglón de arriba repetía lo mismo.
    const covered = id === "inhabitant" && (own.some((c) => c.from === "inhabitant") || fixedLines.some((e) => e.kind === "one"));
    const body = skip && !fixed ? "" : win ? this.timerLine(der, win) : covered ? "" : this.result(id, der);
    // Las tiradas que ya se ven dentro de su tarjeta de regla («niveles») no dejan rama vacía en el árbol.
    const ruled = new Set((der.rule?.specials ?? []).flatMap((x) => [x.value ?? []].flat()).map((v) => `chamber.extra.${v}`));
    for (const x of der.rule?.specials ?? []) {
      for (const v of [x.value ?? []].flat()) for (const c of own) if (c.key.endsWith(`.distinct.${v}`)) ruled.add(c.key);
      for (const v of [x.hides ?? []].flat()) for (const c of own) if (c.key === `chamber.extra.${v}` || c.key.startsWith(`chamber.extra.${v}.`)) ruled.add(c.key);
    }
    const onlyRuled = own.length > 0 && !fixedLines.length && own.every((c) => ruled.has(c.key));
    const derived = own.length || fixedLines.length ? (onlyRuled ? `<div style="display:none">${this.derivedList(own, fixedLines, page)}</div>` : this.derivedList(own, fixedLines, page)) : "";
    const current = !d.locked && (r.chamber == null ? id === "chamber" : E.pending(r, t)[0] === id);
    const waiting = r[id] == null && !fixed && !skip;
    // Sin condición no hay nada que leer abajo: la lista de arriba ya dice el número y la carta lo nombra.
    const quiet = (id === "mimic" && d.mimicHidden) || id === "condition" && r.condition != null && !der.conditionExcluded && /^no condition$/i.test(t.name("B", der.rule?.fixedCondition ?? r.condition)) && !own.length;
    const unfold = r[id] != null ? this.isNew(`sec:${id}:${r[id]}`).replace("is-new", "is-unfolding") : "";
    // Una tirada que la cámara anula pero a la que la cámara añade algo (el Castigo de la Decan House) se ve normal.
    // En la Condición lo que salió (la niebla, el Legendary Raider, la escuela) va al principio, bajo el resumen.
    // Botín: sólo lo que salió; el árbol de tiradas queda debajo, escondido salvo el Arma Definitiva y el Castigo.
    const flat = id === "loot" && derived && !onlyRuled ? this.lootFlat(der) : "";
    // Con la lista, el resultado de la Tabla C sobra («Weapons (1d6+1) p. 180»): Giovani pidió quitar el título.
    let bodyHtml = flat ? "" : body, derivedHtml = flat ? `${flat}<div class="loot-src">${derived}</div>` : id === "inhabitant" ? this.troopSubs(this.sortPieces(this.stackTroop(derived))) : derived, choiceHtml = id === "condition" ? this.choices(der) : "";
    // El Legendary Raider (o el segundo encuentro) que salió ya va en su tarjeta de elección; no se repite debajo.
    const carded = id === "condition" && !d.locked && (E.inRange(r.condition, 65, 69) || E.inRange(r.condition, 37, 41));
    if (carded) derivedHtml = "";
    if (id === "condition" && body.includes("<!--cond-top-->") && ((carded ? "" : derived) || choiceHtml)) {
      bodyHtml = body.replace("<!--cond-top-->", `<div class="cond-top">${choiceHtml}${derivedHtml}</div>`); derivedHtml = ""; choiceHtml = "";
    }
    return `<section class="roll-section${skip && !fixed && !derived ? " is-skipped" : ""}${current ? " is-current" : ""}${waiting ? " is-waiting" : ""}${quiet ? " is-quiet" : ""}${unfold}" data-section="${id}">
      ${this.head(id, n, der, skip, fixed)}
      ${bodyHtml ? `<div class="roll-result${lootDm ? " has-dm" : ""}">${bodyHtml}${lootDm ? DM_BOX() : ""}</div>` : ""}
      ${choiceHtml}
      ${derivedHtml}
    </section>`;
  }

  /** Lo que una tirada trae sin dado. Lo que no trae dado lleva la ficha «DM»: la cantidad la decide el Máster. */
  fixedLinesOf(id, der, skip) {
    const d = this.d, t = this.t, r = d.rolls;
    // «single»: el habitante propio de la cámara (Vaugrelokht) va como uno más de la tropa, con su «1» y su ficha.
    const fixedLines = r.chamber != null ? E.fixedExtras(der.rule).filter((e) => e.section === id)
      .map((e) => (e.single ? { kind: "one", of: E.loc(e.of), ...(e.arrives ? { arrives: e.arrives } : {}) } : e)) : [];
    // Mímicos: con menos de 50 hay un Common Mimic; dónde y cómo aparece es cosa suya (p. 85).
    if (id === "mimic" && r.mimic != null && !d.mimicHidden && E.mimicKind(r.mimic) !== "none") fixedLines.unshift({ kind: "dm", of: "Common Mimic", page: 296 });
    // Habitantes sin dado («Evil Whisperer plus 1d4+2 Ghouls», «Vampire»): una fila con su página y «1».
    if (id === "inhabitant" && r.inhabitant != null && !skip) {
      // Double Monster «Duplicar las cantidades»: los que vienen sin dado también son el doble.
      const n = E.inRange(r.condition, 37, 41) && d.typed[E.DOUBLE_MODE] === 2 ? 2 : 1;
      soloOf(t.name("D", r.inhabitant)).forEach((x) => fixedLines.unshift({ kind: "one", of: x, ...(n > 1 ? { n } : {}) }));
    }
    // Legendary Raider (65-69): el que llega es un habitante más, con su ficha: el de la Tabla 3.3 o el Incursor de pieza.
    if (id === "inhabitant" && r.condition != null && !der.conditionExcluded && E.inRange(der.rule?.fixedCondition ?? r.condition, 65, 69)) {
      const roll = this.children().find((x) => x.table === "3.3" && d.typed[x.key] != null);
      const pc = d.typed[LEGEND_PIECE];
      const who = d.typed[E.LEGENDARY_MODE] === 2 ? (pc ? LEGEND_TROOP[pc - 1] : null) : roll ? t.name("3.3", d.typed[roll.key]) : null;
      if (who) fixedLines.push({ kind: "one", of: who, ...(roll && d.typed[E.LEGENDARY_MODE] !== 2 ? { page: t.page("3.3", d.typed[roll.key]) } : {}) });
    }
    // El Castigo de la Decan House trae su componente del Arma Definitiva (Tabla 3.7): va con el Arma Definitiva del Botín.
    if (id === "loot" && r.chamber != null) {
      for (const c of this.children().filter((x) => x.table === "3.7" && d.typed[x.key] != null)) {
        const { comp, arch, pending } = this.archOf(c);
        if (comp && !pending && !fixedLines.some((e) => e.kind === "ultimate" && E.loc(e.of) === comp)) {
          fixedLines.push({ kind: "ultimate", of: comp, ctx: T("heldBy")(arch), section: "loot" });
        }
      }
    }
    return fixedLines;
  }

  sectionOf(c) {
    if (TO_INHABITANTS(c, this.d.rolls.condition)) return "inhabitant";
    if (c.section) return c.section;
    if (c.kind === "window") return "timer";
    return c.from ?? "chamber";
  }

  mainPage(id, der) {
    const t = this.t, r = this.d.rolls;
    if (id === "chamber") return r.chamber != null ? t.page("A", r.chamber) : null;
    if (id === "condition") return r.condition != null ? t.page("B", r.condition) : null;
    if (id === "loot") return r.loot != null ? t.page("C", r.loot) : null;
    if (id === "inhabitant") return r.inhabitant != null ? t.page("D", r.inhabitant) : null;
    if (id === "timer") return 84;
    if (id === "mimic") return 85;
    return null;
  }

  /** La cabeza de cada tirada abajo: sello con su numeral, nombre y lo que salió. Las casillas viven arriba. */
  head(id, n, der, skip, fixed) {
    const d = this.d, r = d.rolls;
    const v = fixed ? der.entries : skip ? "—" : id === "mimic" && this.d.mimicHidden && r[id] != null ? "•" : r[id];
    return `<div class="roll-head"><h2 class="roll-label"><span class="roll-n">${ROMAN[n - 1]}</span> <span class="roll-name">${h(T(`roll_${id}`))}</span></h2>${d.locked && v != null ? `<span class="roll-value">${h(v)}</span>` : ""}</div>`;
  }

  /** La casilla de una de las siete, para la lista de arriba. */
  rollBox(id, der, skip, fixed) {
    const d = this.d, r = d.rolls;
    const input = idOf(`roll.${id}`);
    if (fixed) return `<span class="roll-value">${h(der.entries)}</span>`;
    if (skip) return `<span class="roll-value">—</span>`;
    const die = id === "entries" ? der.entryDie : id === "timer" ? `${der.timerDice}d10` : E.rollDef(id).die;
    const raw = d.buffers[id] ?? (r[id] != null ? String(r[id]) : "");
    const hidden = id === "mimic" && d.mimicHidden;
    if (d.locked) return `<span class="roll-value">${hidden && r[id] != null ? "•" : h(r[id] ?? "—")}</span>`;
    const [a, b] = E.rangeOf(id, der);
    const v = E.typedValue(raw, die);
    const bad = String(raw).trim() !== "" && (v == null || v < a || v > b);
    const waiting = id !== "chamber" && r.chamber == null;
    return `<input id="${input}" class="roll-input${bad ? " is-invalid" : ""}" data-roll="${id}" type="${hidden ? "password" : "text"}"
        inputmode="numeric" pattern="[0-9]*" autocomplete="off" value="${h(raw)}" placeholder="${h(die)}"
        ${waiting ? "disabled" : ""} ${bad ? 'aria-invalid="true"' : ""} aria-describedby="${input}-die">
      ${id === "mimic" ? `<button type="button" class="icon-btn" data-action="mimic-toggle" aria-pressed="${!hidden}" aria-label="${h(hidden ? T("show") : T("hide"))}" title="${h(hidden ? T("show") : T("hide"))}">${hidden ? ICON.eyeOff : ICON.eye}</button><button type="button" class="icon-btn" data-action="mimics-off" aria-label="${h(T("dropMimics"))}" title="${h(T("dropMimics"))}">${ICON.close}</button>`
        : `<span id="${input}-die" class="roll-die${bad ? " is-invalid" : ""}">${h(bad ? `${a}–${b}` : die)}</span>`}`;
  }

  /** El lore de la sala (Giovani eligió la A): un recuadro para leer a los jugadores y, debajo, lo que sabe el Máster.
   *  Los puntos «key» son importantes; los «ask» piden algo a la mesa. Texto nuestro, resumido del libro. */
  loreHtml(lore) {
    if (!lore?.read) return "";
    const L = T("lore");
    return `<div class="lore"><p class="lore-lab">${h(L.read)}</p><p class="lore-read">${h(E.loc(lore.read))}</p></div>`;
  }

  /** El nombre del resultado con su página, y la nota plegada. */
  result(id, der) {
    const t = this.t, r = this.d.rolls, n = r[id];
    if (n == null) return "";
    if (id === "mimic" && this.d.mimicHidden) return `<p class="result is-hidden">${h(T("hidden"))}</p>`;
    // Con `ref` (tabla, número) el nombre lleva a su ficha en la Referencia.
    const line = (name, page, cls = "", extra = "") => `<p class="result${cls}${this.isNew(`r:${id}:${n}:${name}`)}"><span class="result-name">${h(esName(name))}</span>${page ? ` <span class="page">${h(T("page")(page))}</span>` : ""}${extra}</p>`;
    const note = (title, ...texts) => {
      const body = texts.filter(Boolean).map((x) => `<p>${h(x)}</p>`).join("");
      return body ? `<details class="roll-note"><summary>${h(title)}</summary>${body}</details>` : "";
    };
    switch (id) {
      case "chamber":
        {
        // El nombre y la descripción en un mismo cartel enmarcado.
        const desc = der.rule?.description ? `<p class="chamber-desc">${h(E.loc(der.rule.description))}</p>` : "";
        const by = t.chamberAuthor(n);
        // Ficha de libro: número y nombre, «por …» alineado con el nombre, la descripción y lo que salió.
        return `<div class="chamber-entry${this.isNew("entry:" + n)}">
          <div class="entry-head"><span class="entry-n">${h(String(n).padStart(2, "0"))}</span><h1 class="entry-name">${h(t.chamberName(n))} <span class="page">${h(T("page")(t.page("A", n)))}</span></h1>${by ? `<p class="entry-author">${h(T("byAuthor")(by))}</p>` : ""}</div>
          ${desc}${this.loreHtml(der.rule?.lore)}${this.ledger(der, this.children())}
        </div>${this.chamberRules(der)}`;
      }
      case "condition": {
        if (der.conditionExcluded) {
          return line(t.name("B", n), null, " is-invalid") + `<p class="result-hint">${h(der.rule?.reroll ? E.loc(der.rule.reroll) : T("excluded"))}</p>`;
        }
        const c = der.rule?.fixedCondition ?? n;
        const cr = t.conditionRule(c);
        if (cr) {
          // Sin título: el nombre, la página y el autor ya están en la ficha de la cámara (Giovani).
          // La niebla que salió (Tabla 3.2) se marca en la lista de las cuatro.
          const mist = this.children().find((x) => x.table === "3.2" && this.d.typed[x.key] != null);
          return conditionRuleHtml(cr, mist ? t.name("3.2", this.d.typed[mist.key]) : null);
        }
        // El efecto se lee de una vez, sin desplegarlo.
        const fx = E.loc(der.fx?.note);
        return fx ? `<p class="effect-text">${h(fx)}</p>` : "";
      }
      case "entries":
        return der.entryChange === "raised" ? `<p class="result"><span class="result-name">${h(der.entries)}</span> <span class="result-hint">${h(T("raised"))}</span></p>` : "";
      case "timer": {
        if (der.sealed) return line(T("sealed"));
        if (der.open) return line(T("noCountdown"));
        const ops = der.steps.slice(1).map((s) => ({ extended: "×2", reduced: "÷2", "one-entry": T("oneEntry") })[s.kind]).filter(Boolean);
        const jam = der.steps.some((s) => s.kind === "jammed");
        return `<p class="result"><span class="result-name">${h(T("rounds")(der.timer))}</span>${ops.length ? ` <span class="result-hint">${h(der.steps[0].value)} ${h(ops.join(" "))}</span>` : ""}</p>${jam ? `<p class="result-hint">${h(T("jammed")())}</p>` : ""}`;
      }
      case "loot":
      case "inhabitant": {
        const tb = id === "loot" ? "C" : "D";
        const raw = t.entry(tb, n).result;
        const mark = /^\*+|[†ª]+$/.exec(raw)?.[0] ?? (raw.includes("(") ? "plain" : null);
        const foot = mark && !(READING_NOTES[tb] ?? []).includes(mark) && !(tb === "C" && mark === "*") ? t.footnote(tb, n) : null;
        // En Habitantes no van descripciones: cada criatura lleva su página del bestiario (petición de Giovani).
        if (tb === "D") return line(t.name(tb, n), t.page(tb, n), "", this.infected ? ` <span class="infect-tag" title="${h(T("infectedHint"))}">${h(T("infectedTag"))}</span>` : "");
        return line(t.name(tb, n), t.page(tb, n)) + note(T("note"), E.loc(t.noteOf(tb, n)), E.loc(foot));
      }
      case "mimic":
        return E.mimicKind(n) === "none" ? `<p class="result-hint">${h(T("mimic").none)}</p>` : "";
    }
    return "";
  }

  /** Las reglas especiales de la cámara, en tarjetas con su icono. Las que se tiran jugando llevan su botón
   *  (después de entrar) y la última tirada; abajo, las condiciones que aquí no aplican. */
  chamberRules(der) {
    const rule = der.rule, d = this.d;
    const specials = rule?.specials ?? [];
    const points = rule?.lore?.points ?? [];
    if (!specials.length && !points.length) return "";
    // Propuesta D (Giovani, 2026-12-08): «Lo que sabe el Máster» como una página del libro. Primero el lore suelto;
    // luego las reglas por el momento de la partida, cada una en la columna principal (capitular solo en la primera
    // de cada momento, opción 2) y, al margen, lo que sabe el Máster de esa regla, unido por su llamada.
    const L = (o) => E.loc(o) ?? "";
    let fn = 0;
    const valueOf = (id) => {
      const vc = this.children().find((x) => x.key === `chamber.extra.${id}` || x.key.endsWith(`.distinct.${id}`));
      const raw = vc ? d.typed[vc.key] : null;
      // Si la tirada es de una tabla (los templos de Ha'o), junto al número va lo que salió.
      const name = vc?.table && raw != null ? this.t.name(vc.table, raw) : null;
      return vc ? { n: raw != null ? vc.formula.total(raw) : null, label: vc.formula.label, name } : null;
    };
    const row = (s, first, notes) => {
      const text = L(s.text);
      const said0 = s.linkText ?? "Magical Infection";
      const body = !text ? "" : s.link ? text.split(said0).map((x) => h(x)).join(this.named(s.link, null, said0)) : h(text);
      const vals = [s.value ?? []].flat().map(valueOf).filter(Boolean);
      const value = vals.length ? `<div class="rc-value">${vals.map((v) => `<span class="rc-value-n">${v.n ?? "—"}</span>${v.name ? `<span class="rc-value-name">${h(v.name)}</span>` : ""}`).join('<span class="rc-value-sep">·</span>')}<span class="rc-value-cap">${h(L(s.valueLabel))}<span class="rc-value-dice">${h(vals[0].label)}</span></span></div>` : "";
      const save = s.save ? `<span class="rc-tag is-save" title="${h(T("dcName")(s.save.dc))}">${h(L(s.save.stat))}<span class="cond-dc-pips" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<i${i <= dcStep(s.save.dc) ? ' class="on"' : ""}></i>`).join("")}</span>${h(T("dcName")(s.save.dc))}</span>` : "";
      const dice = s.dice && !s.live && !vals.length ? `<span class="rc-tag">${h(s.dice)}</span>` : "";
      const when = s.when && !s.live ? `<p class="rc-when"><span>${h(T("ruleWhen"))}</span> ${h(L(s.when))}</p>` : "";
      const quote = s.quote ? `<blockquote class="rc-quote">${h(L(s.quote))}</blockquote>` : "";
      const track = s.track ? `<div class="rc-track"><span class="rc-pips is-good"><b>${h(T("ruleSuccesses"))}</b>${"<i></i>".repeat(s.track.success)}</span><span class="rc-pips is-bad"><b>${h(T("ruleFailures"))}</b>${"<i></i>".repeat(s.track.fail)}</span></div>` : "";
      const steps = s.steps?.length ? `<ol class="rc-steps">${s.steps.map((x, i) => `<li${x.good ? ' class="is-good"' : ""}><span class="rc-step-n">${i + 1}</span><div>${x.label ? `<b>${h(L(x.label))}</b>` : ""}<span>${h(L(x.text ?? x))}</span></div></li>`).join("")}</ol>` : "";
      const fail = s.fail ? `<p class="rc-fail"><b>${h(T("ruleOtherwise"))}</b> ${h(L(s.fail))}</p>` : "";
      const pick = s.branch && vals[0]?.n != null ? s.branch.findIndex((b) => b.max == null || vals[0].n <= b.max) : -1;
      const branch = s.branch ? `<div class="rc-branch${pick >= 0 ? " has-pick" : ""}">${s.branch.map((b, i) => `<div class="rc-case${i === pick ? " is-picked" : ""}"><b>${h(L(b.when))}</b><span>${h(L(b.text))}</span></div>`).join("")}</div>` : "";
      const odds = s.odds ? `<table class="rc-odds"><tbody>${s.odds.map((o) => `<tr><th scope="row">${h(L(o.who))}</th><td>${h(o.chance)}</td></tr>`).join("")}</tbody></table>` : "";
      const tag = s.numbered ? "ol" : "ul";
      const list = s.list ? `<${tag} class="rc-points${s.numbered ? " is-numbered" : ""}">${s.list.map((x) => `<li>${h(L(x))}</li>`).join("")}</${tag}>` : "";
      // Una tirada que se hace jugando (Entradas falsas): botón después de entrar; lo que sale se ve 5 s y queda en Extraer.
      const key = s.live ? `chamber.extra.${s.live}` : null;
      const last = key ? [...d.live].reverse().find((x) => x.key === key) : null;
      const said = last ? (last.value != null ? String(last.value) : last.text) : "";
      const fresh = last && Date.now() - (last.at ?? 0) < 5000;
      const live = key && d.locked ? `<div class="rule-live"><button type="button" class="rule-roll" data-action="live-roll" data-key="${h(key)}">${h(T("rollNow"))} <span class="rule-dice">${h(s.dice ?? "")}</span></button>${fresh ? `<span class="rule-flash" role="status">${h(said)}</span>` : `<span class="rule-where">${h(T("loggedInExtract"))}</span>`}</div>`
        : key ? `<p class="rule-live is-idle"><span class="rule-dice">${h(s.dice ?? "")}</span> ${h(L(s.when) || T("rollWhilePlaying"))}</p>` : "";
      const num = notes.length ? ++fn : 0;
      const title = L(s.title);
      const head = first && title ? `<span class="mp-cap" aria-hidden="true">${h(title[0])}</span><b class="mp-t"><span class="sr-only">${h(title[0])}</span>${h(title.slice(1))}.</b>` : `<b class="mp-t">${h(title)}.</b>`;
      const sup = num ? `<sup class="mp-fn">${num}</sup>` : "";
      const side = notes.map((x, i) => `<p${x.mark === "key" ? ' class="is-key"' : ""}>${i === 0 ? `<sup class="mp-fn">${num}</sup>` : ""}${h(E.loc(x))}</p>`).join("");
      return `<div class="mp-row${notes.length ? "" : " no-side"}"><div class="mp-main">
        <p class="mp-lead">${head} ${save}${dice}${body}${sup}${this.page(s.page, {})}</p>
        ${when}${value}${quote}${track}${steps}${fail}${branch}${odds}${list}${live}</div>${side ? `<div class="mp-side">${side}</div>` : ""}</div>`;
    };
    const titles = new Set(specials.map((s) => s.title?.en));
    const notesOf = (s) => points.filter((x) => x.rule && x.rule === s.title?.en);
    const prose = points.filter((x) => !x.rule || !titles.has(x.rule));
    const proseHtml = prose.length ? `<div class="mp-prose">${prose.map((x) => `<p${x.mark === "key" ? ' class="is-key"' : ""}>${h(E.loc(x))}</p>`).join("")}</div>` : "";
    const PH = ["setup", "enter", "inside", "exit", "after"];
    const phases = PH.map((p) => [p, specials.filter((s) => (s.phase ?? "inside") === p)]).filter(([, l]) => l.length)
      .map(([p, l]) => `<div class="mp-phase ph-${p}"><p class="mp-orn"><span>${h(T("rulePhase")[p])}</span></p>${l.map((s, i) => row(s, i === 0, notesOf(s))).join("")}</div>`).join("");
    return `<div class="chamber-rules master-page"><p class="group-title rules-title">${h(T("lore").dm)}</p><div class="mp-page">${proseHtml}${phases}</div></div>`;
  }

  timerLine(der, c) {
    const d = this.d, v = d.typed[c.key];
    const raw = d.buffers[c.key] ?? "";
    const bad = String(raw).trim() !== "" && v == null;
    const ops = der.steps.slice(1).map((s) => ({ extended: "×2", reduced: "÷2", "one-entry": T("oneEntry") })[s.kind]).filter(Boolean);
    const jam = der.steps.some((s) => s.kind === "jammed");
    // Dos esferas de reloj: cuánto falta para que cierre y cuánto queda abierta la entrada.
    return `<div class="timer-line${this.isNew(`r:timer:${der.timer}`)}">
      <div class="timer-stat"><span class="timer-n">${h(der.timer)}</span><span class="timer-cap">${h(T("timerCap"))}${ops.length ? `<span class="timer-ops">${h(der.steps[0].value)} ${h(ops.join(" "))}</span>` : ""}</span></div>
      <div class="timer-stat is-window"><span class="timer-n">${this.input(c)}</span><span class="timer-cap"><label for="${idOf(c.key)}">${h(T("windowCap"))}</label></span></div>
    </div>${jam ? `<p class="result-hint">${h(T("jammed")())}</p>` : ""}`;
  }

  /** Las siete escritas y la pregunta de los Ghouls contestada: entonces la columna se puede plegar. */
  rollsDone() {
    const d = this.d;
    return d.rolls.chamber != null && !E.pending(d.rolls, this.t).length && !E.blackSpotPending(d.rolls, d.typed, this.t);
  }

  /** Pliega la columna de tiradas tras una pausa, cuando ya está todo (no a media cifra). */
  scheduleFold(rerender) {
    clearTimeout(this.foldTimer);
    if (this.showRolls || !this.rollsDone()) return;
    this.holdRolls = true;
    this.foldTimer = setTimeout(() => {
      if (!this.holdRolls || this.showRolls || !this.rollsDone()) return;
      this.holdRolls = false;
      if (document.querySelector(".chamber-side")?.contains(document.activeElement)) document.activeElement.blur();
      rerender();
    }, 1200);
  }

  /** Black Spot (p. 331): en cada cámara se pregunta si el grupo lleva la marca de los Ghouls. No se guarda entre cámaras.
   *  Va con las siete tiradas (Giovani): sin contestarla, la columna no se pliega ni se entra. */
  blackSpotChoice() {
    const d = this.d, r = d.rolls;
    if (r.chamber == null || E.skipped("inhabitant", r, this.t)) return "";
    const v = d.typed[E.BLACK_SPOT];
    const waiting = v == null && !E.pending(r, this.t).length;
    const opt = (value, label) => `<label class="gq-opt${v === value ? " is-on" : ""}"><input type="radio" name="black-spot" data-choice="${E.BLACK_SPOT}" value="${value}" ${v === value ? "checked" : ""}><span>${h(label)}</span></label>`;
    return `<div class="ghoul-q${v == null ? " is-needed" : " is-answered"}${waiting ? " is-waiting" : ""}" role="radiogroup" aria-labelledby="ghoul-q-text">
      <svg class="gq-ic" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3c4 0 6 3 9 4s5 4 4 8-1 5 0 8-3 6-7 5-5 1-8 0-6-1-8-4-2-6-1-9-1-6 2-8 5-4 9-4Z"/><circle cx="12.5" cy="14" r="2.2"/><circle cx="20" cy="14" r="2.2"/><path d="M12 21.5c2.6 1.8 5.4 1.8 8 0" fill="none"/></svg>
      <p class="gq-text" id="ghoul-q-text">${h(T("blackSpotQ"))}</p>
      <p class="gq-src" title="${h(T("blackSpotHint"))}">${h(T("blackSpotShort"))}</p>
      <span class="gq-pick">${opt(1, T("yesWord"))}${opt(0, T("noWord"))}</span>
</div>`;
  }

  // ------------------------------------------------ condiciones (Giovani, 2026-12-09; trabajado en /review/condiciones/)

  /** Double Monster y Legendary Raider: las dos salidas lado a lado, como tarjetas que se eligen. */
  choiceCards(der) {
    const d = this.d, r = d.rolls, c = r.condition, t = this.t;
    const P = T("prop");
    const card = (key, name, value, on, title, body, cls = "") => `<label class="cc-card${on ? " is-on" : ""}${cls}">
        <input type="radio" name="${name}" data-choice="${key}" value="${value}" ${on ? "checked" : ""} ${d.locked ? "disabled" : ""}>
        <span class="cc-tick" aria-hidden="true"></span><span class="cc-title">${h(title)}</span>${body}</label>`;
    if (c >= 37 && c <= 41) {
      const v = d.typed[E.DOUBLE_MODE];
      return `<fieldset class="cc${v == null ? " is-needed" : ""}"><legend>${h(P.doubleQ)}</legend><div class="cc-cards">
        ${card(E.DOUBLE_MODE, "double", 1, v === 1, T("doubleTwo"), `<span class="cc-text">${h(P.doubleTwoText)}</span>`)}
        ${card(E.DOUBLE_MODE, "double", 2, v === 2, T("doubleTimes"), `<span class="cc-text">${h(P.doubleTimesText)}</span><span class="cc-big" aria-hidden="true">×2</span>`)}
      </div></fieldset>`;
    }
    const v = d.typed[E.LEGENDARY_MODE] ?? 1;
    const roll = this.children().find((x) => x.table === "3.3");
    const who = roll && d.typed[roll.key] != null ? t.name("3.3", d.typed[roll.key]) : null;
    const page = roll && d.typed[roll.key] != null ? t.page("3.3", d.typed[roll.key]) : null;
    const by = who ? LEGEND_AUTHORS[who] : null;
    const legend = who ? `<span class="cc-who">${this.named(who)}${page ? ` <span class="page">${h(T("page")(page))}</span>` : ""}</span>${by ? `<span class="cc-by">${h(T("byAuthor")(by))}</span>` : ""}` : `<span class="cc-text">${h(P.legendRolls)}</span>`;
    const pc = d.typed[LEGEND_PIECE];
    const pieces = P.pieces.map((p, i) => `<button type="button" class="cc-piece${pc === i + 1 ? " is-on" : ""}" data-action="legend-piece" data-n="${i + 1}" aria-pressed="${pc === i + 1}" ${v === 2 ? "" : "tabindex=\"-1\""}>${h(LEGEND_TROOP[i].replace(/\s*\(.*$/, ""))}<span class="cc-piece-sub">${h(/\(([^)]+)\)/.exec(LEGEND_TROOP[i])[1])}</span></button>`).join("");
    return `<fieldset class="cc"><legend>${h(P.legendQ)}</legend><div class="cc-cards">
      ${card(E.LEGENDARY_MODE, "legendary", 1, v !== 2, P.legendOne, legend, " is-crown")}
      ${card(E.LEGENDARY_MODE, "legendary", 2, v === 2, P.legendPieces, `<span class="cc-text">${h(P.legendPiecesText)}</span><span class="cc-pieces">${pieces}</span>`)}
    </div></fieldset>`;
  }

  /** Torcher en partida: ¿escapó o se cumplió el plazo? Dos tarjetas como las de Double Monster. */
  torcherCards() {
    const d = this.d, v = d.typed[E.TORCHER_TRIGGER], P = T("prop");
    const card = (value, title, text, extra = "") => `<label class="cc-card${v === value ? " is-on" : ""}">
        <input type="radio" name="torcher" data-choice="${E.TORCHER_TRIGGER}" value="${value}" ${v === value ? "checked" : ""}>
        <span class="cc-tick" aria-hidden="true"></span><span class="cc-title">${h(title)}</span><span class="cc-text">${h(text)}</span>${extra}</label>`;
    return `<fieldset class="cc cc-torcher"><legend>${h(P.torcherQ)}</legend><div class="cc-cards">
      ${card(1, T("torcherYes"), P.torcherYesText, `<span class="cc-big is-flame" aria-hidden="true">+1</span>`)}
      ${card(0, P.torcherKilled, P.torcherNoText)}
    </div></fieldset>`;
  }

  /** En partida, dentro de la tarjeta «II Condición» de La sala: lo que hace falta tener a la vista. */
  condInPlay(der) {
    const d = this.d, r = d.rolls, t = this.t;
    if (r.condition == null || der.conditionExcluded) return "";
    const c = der.rule?.fixedCondition ?? r.condition;
    const P = T("prop");
    // Wild Magic: cada vez que se usa magia se tira y se ve el efecto (sin la tabla; reconocerlo es en la mesa).
    // Solo el último y el anterior, que se desvanece (Giovani). Los huecos del libro («To review») son decisión del Máster.
    if (E.live(r, der).some((x) => x.key === WILD_KEY)) {
      const got = (d.live ?? []).filter((x) => x.key === WILD_KEY).slice(-2).reverse();
      const row = (x, i) => {
        const gap = /^to review$/i.test(x.text);
        return `<li class="wild-fx${i === 0 ? " is-last" : " is-prev"}"><span class="wild-n">${h(String(x.roll ?? x.value ?? "").padStart(2, "0"))}</span>
        <span class="wild-body"><span><b>${h(gap ? P.mmDecides : x.text)}</b>${x.page ? ` <span class="page">${h(T("page")(x.page))}</span>` : ""}</span><span class="wild-note">${h(gap ? "" : E.loc(x.note) ?? "")}</span></span></li>`;
      };
      return `<div class="wild"><button type="button" class="rule-roll" data-action="live-roll" data-key="${WILD_KEY}">${h(P.wildRoll)} <span class="rule-dice">d%</span></button>
        ${got.length ? `<ol class="wild-list">${got.map(row).join("")}</ol>` : ""}</div>`;
    }
    // Polymorphic Field: en partida se tira la Bestia (Tabla 5.1) de quien cae en el campo.
    if (E.inRange(c, 27, 31)) {
      const got = (d.live ?? []).filter((x) => x.key === POLY_KEY).slice(-2).reverse();
      const row = (x, i) => `<li class="wild-fx${i === 0 ? " is-last" : " is-prev"}"><span class="wild-n">${h(String(x.roll).padStart(2, "0"))}</span>
        <span class="wild-body"><span><b>${this.named(x.text, x.text)}</b>${x.page ? ` <span class="page">${h(T("page")(x.page))}</span>` : ""}</span></span></li>`;
      return `<div class="wild is-poly"><button type="button" class="rule-roll" data-action="poly-roll">${h(P.polyRoll)} <span class="rule-dice">d%</span></button>
        ${got.length ? `<ol class="wild-list">${got.map(row).join("")}</ol>` : ""}</div>`;
    }
    // Legendary Raider con Incursores de pieza: quién llega.
    if (c >= 65 && c <= 69 && d.typed[E.LEGENDARY_MODE] === 2) {
      const pc = d.typed[LEGEND_PIECE];
      return `<p class="cc-play">${pc ? this.named(LEGEND_TROOP[pc - 1], null, LEGEND_TROOP[pc - 1].replace(/\s*\(.*$/, "")) : h(P.legendPiecesText)}</p>`;
    }
    // Mistchamber: la niebla que salió, completa (con lo de Greymist, que todas tienen).
    const mist = this.children().find((x) => x.table === "3.2" && d.typed[x.key] != null);
    const cr = t.conditionRule(c);
    if (mist && cr) {
      const name = t.name("3.2", d.typed[mist.key]);
      const items = (cr.blocks ?? []).find((b) => b.kind === "steps")?.items ?? [];
      const base = items.find((i) => i.label?.en === "Greymist"), it = items.find((i) => i.label?.en === name);
      const variant = this.children().filter((x) => /^3\.2\./.test(x.table ?? "") && d.typed[x.key] != null).map((x) => t.name(x.table, d.typed[x.key]));
      const dcTag = (g) => `<span class="cond-dc"><span class="cond-dc-pips" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 7, 8].map((k) => `<i${k <= dcStep(g) ? ' class="on"' : ""}></i>`).join("")}</span>${h(T("dcName")(g))}</span>`;
      const checks = (i) => (i.checks?.length ? `<span class="cond-mini">${i.checks.map((x) => `<span class="cond-mini-row"><span class="cond-mini-test">${h(E.loc(x.test))}${x.note ? ` <i>(${h(E.loc(x.note))})</i>` : ""}</span>${dcTag(x.dc)}</span>`).join("")}</span>` : "");
      const part = (i, extra = "") => i ? `<div class="mist-part"><p class="mist-h">${h(E.loc(i.label))}${extra}</p><p>${h(E.loc(i.text))}</p>${checks(i)}</div>` : "";
      return `<div class="mist">${part(it, variant.length ? ` <span class="mist-var">${h(variant.join(" · "))}</span>` : "")}${it !== base ? part(base, ` <span class="mist-var">${h(P.mistBase)}</span>`) : ""}</div>`;
    }
    return "";
  }

  choices(der) {
    const d = this.d, r = d.rolls, c = r.condition;
    if (c == null || der.conditionExcluded || E.skipped("condition", r, this.t)) return "";
    if (((c >= 37 && c <= 41) || (c >= 65 && c <= 69 && !d.locked))) return this.choiceCards(der);
    const radio = (key, name, value, label, checked, disabled) => `<label class="choice-option"><input type="radio" name="${name}" data-choice="${key}" value="${value}" ${checked ? "checked" : ""} ${disabled ? "disabled" : ""}> ${h(label)}</label>`;
    if (c >= 37 && c <= 41) {
      const v = d.typed[E.DOUBLE_MODE];
      return `<fieldset class="choice${v == null ? " is-needed" : ""}"><legend>${h(T("doubleTitle"))}</legend>${radio(E.DOUBLE_MODE, "double", 1, T("doubleTwo"), v === 1, d.locked)}${radio(E.DOUBLE_MODE, "double", 2, T("doubleTimes"), v === 2, d.locked)}</fieldset>`;
    }
    if (c >= 65 && c <= 69 && !d.locked) {
      const v = d.typed[E.LEGENDARY_MODE] ?? 1;
      return `<fieldset class="choice"><legend>${h(T("legendaryTitle"))}</legend>${radio(E.LEGENDARY_MODE, "legendary", 1, T("legendaryTable"), v !== 2)}${radio(E.LEGENDARY_MODE, "legendary", 2, T("legendaryMM"), v === 2)}</fieldset>`;
    }
    if (E.schoolExcluded(r, d.typed)) return `<p class="result-hint is-invalid">${h(T("schoolExcluded"))}</p>`;
    return "";
  }

  /** Lo que cuelga de una tirada, como árbol: cada derivada va debajo de la tirada que la pidió
   *  (la clave de la hija empieza por la de la madre). Las repetidas van en una fila de casillas,
   *  y lo que cuelga de cada casilla, debajo con su número. El Arma Definitiva, junta al final. */
  /** Quién cuelga de quién: cada tirada de su madre más cercana; «X» de su puerta «X.chance». */
  treeOf(own) {
    const keys = new Set(own.map((c) => c.key));
    const parentOf = new Map();
    for (const c of own) {
      // «X.chance» es la puerta de «X»: «X» cuelga de ella, no al revés.
      if (keys.has(`${c.key}.chance`)) { parentOf.set(c.key, `${c.key}.chance`); continue; }
      const self = c.key.replace(/\.chance$/, "");
      let p = null;
      for (const k of keys) if (k !== self && self.startsWith(k + ".") && (!p || k.length > p.length)) p = k;
      parentOf.set(c.key, p);
    }
    return (key) => own.filter((c) => parentOf.get(c.key) === key);
  }

  derivedList(own, fixedLines, page) {
    const kidsOf = this.treeOf(own);
    const ultimate = own.filter((c) => c.group === "ultimate");
    const isDm = (e) => !e.perKill && (e.kind === "dm" || (["loot", "exclusiveLoot"].includes(e.kind) && !NOT_AMOUNTS.test(E.loc(e.of))));
    const rows = fixedLines.filter((e) => e.kind === "one").reverse().map((e) => this.oneRow(e));
    rows.push(...fixedLines.filter(isDm).map((e) => this.dmRow(e, page)));
    // Primero lo seguro (lo que está sin tirar), luego lo que hace falta para entrar y al final lo opcional.
    const top = kidsOf(null).filter((c) => c.group !== "ultimate");
    const saved = this.ores;
    this.ores = [];
    const tree = this.nodes([...top.filter((c) => c.required), ...top.filter((c) => !c.required)], kidsOf, page);
    rows.unshift(this.oreList());
    this.ores = saved;
    rows.push(...tree);
    if (ultimate.length || fixedLines.some((e) => e.kind === "ultimate")) rows.push(this.ultimateGroup(ultimate, fixedLines.filter((e) => e.kind === "ultimate")));
    fixedLines.filter((e) => e.kind !== "ultimate" && e.kind !== "one" && !e.perKill && !isDm(e)).forEach((e) => rows.push(`<p class="fixed-line">${h(E.loc(e.of))}</p>`));
    return `<div class="derived">${rows.join("")}</div>`;
  }

  /** Una fila sin dado: el nombre y la ficha «DM», porque la cantidad la decide el Máster. */
  dmRow(e, page) {
    const raw = typeof e.of === "string" ? e.of : E.loc(e.of);
    // Con nombre propio («Water»), el texto de la cámara va debajo como nota para el Máster.
    const [title, ctx] = e.name ? [e.name, raw] : e.kind === "ultimate" && typeof e.of !== "string" ? splitContext(raw) : [raw, ""];
    const label = title.charAt(0).toUpperCase() + title.slice(1);
    const sure = ["loot", "exclusiveLoot", "ultimate"].includes(e.kind);
    // «Amulet of Fire (pp. 121–122): …»: sólo el nombre abre la ficha; el resto queda como texto.
    const hm = HEAD.exec(label);
    const labelHtml = hm && this.lookup(hm[1]) ? this.named(hm[1]) + h(hm[2]) : this.named(label);
    return `<div class="derived-row dm-row${sure ? " is-sure" : ""}${ctx ? " has-context" : ""}${this.isNew("dm:" + label)}"${sure ? ` title="${h(T("sure"))}"` : ""}>
      <p class="derived-label">${labelHtml}${e.page ? this.page(e.page, page) : ""}</p>${DM_BOX()}
      ${ctx ? `<p class="row-context">${h(ctx.charAt(0).toUpperCase() + ctx.slice(1))}</p>` : ""}</div>`;
  }

  /** Un habitante que viene solo: su nombre, su página del bestiario y una ficha fija «1». */
  /** La etiqueta «Infectado» de las criaturas de una cámara donde todas tienen la Magical Infection. */
  infectTag() { return this.infected ? ` <span class="infect-tag" title="${h(T("infectedHint"))}">${h(T("infectedTag"))}</span>` : ""; }

  oneRow(e) {
    const tr = this.troop(e.of, true);
    const p = tr.page ?? this.creaturePage(e.of) ?? e.page;
    return `<div class="derived-row dm-row is-count${this.isNew("one:" + e.of)}"${tr.rank != null ? ` data-rank="${tr.rank}"` : ""}>
      <p class="derived-label">${this.named(tr.link, null, tr.text)}${p ? ` <span class="page">${h(T("page")(p))}</span>` : ""}${this.infectTag()}</p><span class="derived-value is-fixed">${h(e.arrives?.die ?? String(e.n ?? 1))}</span></div>`;
  }

  /** Un habitante en la lista de tropa (Giovani, 2026-12-09): siempre en singular, con el nombre y el subtítulo del orden del libro
   *  (js/habitantes-orden.js), y lo que se tiró al aparecer va de subtítulo (la bestia de la Tabla 5.1, las cabezas de cada Hydra,
   *  la fase lunar o solar), en vez de filas aparte. «own»: sale de la tirada VI. «extra»: otro subtítulo, al final.
   *  Devuelve el texto «Nombre (subtítulo)» (troopSubs lo parte), el nombre que abre la ficha, su página y su lugar en el libro. */
  troop(raw, own, extra = null) {
    const d = this.d, t = this.t, es = lang() === "es";
    const m = /^(.*?)\s*\(([^()]*)\)\s*$/.exec(String(raw).trim());
    let title = singular(m ? m[1] : String(raw).trim());
    let subs = m ? [m[2]] : [];
    // «Myconid Raiders Hostile» (los paréntesis se pierden al leer el dado): «Myconid Raider», subtítulo «Hostile».
    const adj = / (Hostile)$/i.exec(title);
    if (adj) { title = singular(title.slice(0, adj.index)); subs.unshift(adj[1]); }
    const c = canon(raw) ?? canon(title);
    // Su nombre en el libro: «Dark Stalker (Black Horse)» → Dark Hunter, «Veteran Raider (Rook)» → Brute Veteran (Bonfire Rook).
    if (c) { title = c.name; subs = [c.sub, ...subs.filter((x) => /^hostile$/i.test(x))].filter(Boolean); }
    let link = c?.link ?? null, page = c ? c.page ?? this.creaturePage(c.link) : null, rank = c?.rank ?? null;
    const kids = own ? this.children().filter((k) => k.creation && d.typed[k.key] != null) : [];
    const beast = kids.find((k) => k.key === "inhabitant.beast");
    if (/^beast$/i.test(title) && beast) {
      title = link = t.name("5.1", d.typed[beast.key]);
      page = this.creaturePage(title) ?? t.page("5.1", d.typed[beast.key]);
      rank = canon(title)?.rank ?? null;
      subs.unshift("Beast");
    }
    if (/^hydra$/i.test(title)) {
      const heads = kids.filter((k) => k.heads);
      // Cuántas tiene cada una se ve en su tarjeta del Bestiario (Giovani: aquí basta con saber si ya se tiraron).
      subs.push(heads.length ? (es ? "Cabezas ya calculadas" : "Heads already rolled") : es ? "Cabezas por tirar" : "Heads to roll");
    }
    const ph = kids.find((k) => k.key === "inhabitant.phase" && title.startsWith(k.beast.split(" (")[0]));
    if (ph) subs.push(phaseName(t.name(ph.table, d.typed[ph.key])));
    if (extra) subs.push(extra);
    const text = subs.length ? `${title} (${subs.join(" · ")})` : title;
    return { text, link: link ?? (m ? `${title} (${m[2]})` : title), page, rank };
  }

  /** Cuántos salieron de una tirada por nivel («1d% Dwarven Skeletons por nivel»), o null si falta algún nivel. */
  levelTotal(id) {
    const cs = this.children().filter((c) => c.levels === id);
    if (!cs.length || cs.some((c) => c.kind === "inside" || this.d.typed[c.key] == null)) return null;
    return cs.reduce((a, c) => a + c.formula.total(this.d.typed[c.key]), 0);
  }

  /** Un 1d% de no muertos repartido (Tombs): 1 Vampire por cada 10; de los Skeletons, los gigantes que ponga el Máster. */
  splitOf(c) {
    const v = this.d.typed[c.key];
    if (v == null) return null;
    const n = c.formula.total(v), extra = Math.floor(n / c.split.every);
    const main = n - extra, giant = Math.min(this.d.typed[`${c.key}.giants`] ?? 0, main);
    return { n, main, extra, giant };
  }

  /** Cuántos enemigos cuentan para un botín por enemigo: la suma por nivel, o una parte del reparto. */
  countOf(id, part) {
    const lv = this.levelTotal(id);
    if (lv != null || !part) return lv;
    const c = this.children().find((x) => x.key === `chamber.extra.${id}` && x.split);
    const sp = c ? this.splitOf(c) : null;
    return sp ? sp[part] : null;
  }

  /** Las tiradas por nivel en una sola fila: una casilla por nivel con su número encima, y la suma. */
  levelRow(cs, page) {
    const first = cs[0];
    const name = first.beast ?? first.base;
    const label = `<p class="derived-label">${this.named(name)} <span class="page">${h(T("page")(this.creaturePage(name) ?? first.page))}</span></p>`;
    if (first.kind === "inside") return `<div class="derived-row level-row is-waiting${this.isNew("lv:" + first.key)}">${label}<p class="level-wait">${h(T("levelsFirst"))}</p></div>`;
    const total = this.levelTotal(first.levels);
    // Arriba el total, como cualquier otra fila; debajo, en pequeño, cuántos hay en cada nivel.
    return `<div class="derived-row level-row is-count${this.isNew("lv:" + first.levels + cs.length)}">${label}
      <span class="derived-value is-fixed level-total">${h(total ?? "—")}</span>
      <ol class="crypt" aria-label="${h(T("perLevelWord"))}">${cs.map((c) => {
        const v = this.d.typed[c.key], n = v != null ? c.formula.total(v) : 0;
        return `<li style="--h:${Math.max(4, Math.round(n / Math.max(1, c.formula.max + c.formula.plus) * 100))}%"><span class="crypt-bar" aria-hidden="true"></span>${this.input(c, "dice-cell crypt-n", `aria-label="${h(T("levelN")(c.level))}"`)}<span class="crypt-level">${h(ROMAN_ALL(c.level))}</span></li>`;
      }).join("")}</ol>
    </div>`;
  }

  /** El Máster elige: botones en fila («Gigantes | Ángeles», «Pico | Martillo | Hacha»). */
  pickRow(key, options, labels, aria) {
    const v = this.d.typed[key];
    // Lo elige la web al azar y queda fijo: sólo se ve lo que salió.
    if (v) return `<span class="pick is-fixed" aria-label="${h(aria)}"><span class="pick-opt is-on">${h(labels[v - 1] ?? options[v - 1])}</span></span>`;
    return `<span class="pick" role="radiogroup" aria-label="${h(aria)}">${options.map((o, i) => `<label class="pick-opt${v === i + 1 ? " is-on" : ""}"><input type="radio" name="${h(key)}" data-choice="${h(key)}" value="${i + 1}" ${v === i + 1 ? "checked" : ""}><span>${h(labels[i] ?? o)}</span></label>`).join("")}</span>`;
  }

  /** El reparto de los no muertos: cada criatura con su ficha y cuántos; los gigantes con − y +. */
  splitRow(c) {
    const sp = this.splitOf(c), S = c.split, key = `${c.key}.giants`;
    // Híbrido B + C (2026-12-08): las partes como renglones de tropa; los gigantes, con su llamada ✠, y la decisión del Máster
    // como nota al pie dentro del mismo recuadro.
    const beast = (name, q, mark = "") => `<li class="split-beast${q ? "" : " is-zero"}"><span class="split-q">${q}</span><span class="split-name">${this.named(name)}${mark}${this.page(this.creaturePage(name), {})}</span></li>`;
    const mark = `<span class="troop-mark" aria-hidden="true">✠</span>`;
    return `<ul class="split">
      ${beast(S.main, sp.main - sp.giant)}${sp.giant ? beast(S.giant, sp.giant, mark) : ""}${beast(S.extra, sp.extra)}
      <li class="split-master${sp.giant ? "" : " is-zero"}">
        <p class="split-master-q">${mark}${h(T("giantNote")(esName(S.main)))}</p>
        <div class="split-master-ctl">
          <button type="button" class="round-btn" data-action="step" data-key="${h(key)}" data-d="-1" data-max="${sp.main}" aria-label="−1 ${h(S.giant)}" ${sp.giant ? "" : "disabled"}>−</button>
          <span class="split-q">${sp.giant}</span>
          <button type="button" class="round-btn is-next" data-action="step" data-key="${h(key)}" data-d="1" data-max="${sp.main}" aria-label="+1 ${h(S.giant)}" ${sp.giant < sp.main ? "" : "disabled"}>+</button>
        </div></li>
    </ul>`;
  }

  /** Las filas de Habitantes en el orden del libro (byBook, con el data-rank que les pone troop). */
  sortPieces(html) {
    const tpl = document.createElement("template");
    tpl.innerHTML = html;
    const box = tpl.content.querySelector(".derived") ?? tpl.content, rows = [...box.children];
    if (rows.filter((r) => rowRank(r) != null).length < 2) return html;
    byBook(rows, rowRank, (v) => v).forEach((r) => box.appendChild(r));
    return tpl.innerHTML;
  }

  /** Habitantes: los enemigos se apilan (Giovani, 2026-12-09): las filas de la misma criatura suman su número
   *  en la primera (las demás quedan escondidas, en su sitio del árbol). */
  stackTroop(html) {
    const tpl = document.createElement("template");
    tpl.innerHTML = html;
    const box = tpl.content.querySelector(".derived");
    if (!box) return html;
    const seen = new Map();
    for (const row of [...box.querySelectorAll(".derived-row.is-count")].filter((r) => !r.closest(".merge-src") && (r.parentElement === box || r.parentElement.matches(".node.is-merged")))) {
      const who = row.querySelector(".derived-label .name-link, .derived-label .name-plain")?.textContent.trim();
      const cell = row.querySelector(":scope > .derived-value");
      const n = cell && /^\d+$/.test(cell.textContent.trim()) ? +cell.textContent.trim() : null;
      if (!who || n == null) continue;
      const first = seen.get(who);
      if (!first) { seen.set(who, row); continue; }
      const fc = first.querySelector(":scope > .derived-value");
      fc.textContent = String(+fc.textContent + n);
      row.hidden = true;
    }
    return tpl.innerHTML;
  }

  /** Habitantes: «Veteran Raider (Horse)» se lee como nombre y, debajo, su subtítulo («Horse»). */
  troopSubs(html) {
    return html.replace(/(<button type="button" class="name-link"[^>]*>|<span class="name-plain">)([^<]+?)\s*\(([^)<]+)\)<\/(button|span)>/g,
      (m, open, name, sub, tag) => `${open}${name}</${tag}><span class="troop-sub">${sub}</span>`);
  }

  /** El nombre con lo que eligió el Máster: «Angel Skeletons», «Builder's Tool (Pick)». */
  chosenName(c) {
    if (c.options) { const v = this.d.typed[c.choiceKey]; return v ? c.options[v - 1] : this.label(c); }
    return this.label(c);
  }

  // ---------------------------------------------------------------- fichas del manual

  /** La base del libro (db/) se carga al entrar a la cámara; al llegar se repinta para mostrar los botones de ficha. */
  ensureDb(rerender) {
    if (this.db || this.dbLoading) return;
    this.dbLoading = Promise.all([Db.load("db/"), fetch("data/agnostic.json").then((r) => r.json()).catch(() => null),
      fetch("data/bestiary-summary.json").then((r) => r.json()).catch(() => ({}))])
      .then(([db, agn, sum]) => { this.db = db; this.agn = agn; this.beastSum = sum; rerender?.(); }, (err) => console.error(err));
  }

  /** La ficha del manual de un nombre de la cámara: criatura, ítem, material, arma o fila de tabla. */
  lookup(name, beastId = null) {
    const db = this.db;
    if (!db || !name) return null;
    if (beastId) { const c = db.creatures.find((x) => x.name === beastId); if (c) return { entry: c }; }
    // Los Castigos de la Decan House: «The Fishman (Fickleness)» es «The Fish: Thet, Archfiend of Fickleness».
    const sin = /^The\s+\w+\s+\((\w+)\)$/.exec(String(name).trim())?.[1];
    if (sin) {
      const want = fold({ Lust: "Luxury" }[sin] ?? sin);
      const c = db.creatures.find((y) => fold(y.name).endsWith(`archfiend of ${want}`) || fold(y.name).endsWith(`demon of ${want}`));
      if (c) return { entry: c };
    }
    // Los Legendary Raiders (Tabla 3.3): su ficha es la descripción del Capítulo 1.
    const legend = this.t.source("3.3");
    const lr = Object.values(legend?.results ?? {}).find((r) => r.result === name);
    if (lr) return { legend: { name, page: lr.page, text: legend.special?.[name], author: LEGEND_AUTHORS[name] ?? null } };
    const tries = [name];
    // «Mistchamber by Rob Donoghue» es la condición Mistchamber (su ficha salía vacía).
    if (/ by [^()]+$/.test(name)) tries.unshift(name.replace(/\s+by\s+[^()]+$/, ""));
    let x = name;
    while (/\s*\([^()]*(?:\([^()]*\))?[^()]*\)\s*$/.test(x)) { x = x.replace(/\s*\([^()]*(?:\([^()]*\))?[^()]*\)\s*$/, ""); tries.push(x); }
    // Otros nombres del libro para la misma ficha (auditoría de ítems, 2026-12-07).
    tries.push(...tries.map((y) => ITEM_ALIAS[fold(y)]).filter(Boolean));
    if (/^rookie mazeknights?$/i.test(String(name).trim())) tries.push("Mazeknight (Rookie)");
    for (const y of [...tries]) { const k = sameAs(y); if (k) tries.push(k); }
    const mat = /\(([^()]+)\)\s*$/.exec(name)?.[1];
    const matOf = (m) => (m ? db.materials.find((y) => fold(y.name) === fold(m)) : null);
    // Armaduras, escudos y cascos: «Chain mail (iron)» → su clase Agnostic y su material.
    const armors = this.agn?.armors ?? {};
    for (const t of tries.map((y) => y.replace(/^\*/, ""))) {
      const k = Object.keys(armors).find((y) => fold(y) === fold(t));
      if (k) {
        const v = armors[k], cls = typeof v === "string" ? v : v.class, bonus = typeof v === "object" ? v.bonus : null;
        const row = db.table("4.7")?.rows.find((r) => fold(clean(r.label)).startsWith(fold(k)));
        return { armor: { name: k, cls, bonus }, material: matOf(mat), page: row?.page ?? db.table("4.7")?.page };
      }
    }
    // Armas: «One-handed Axe (Iron)» → la ficha del arma y la de su material.
    const weapons = db.table("4.8")?.weapons ?? {};
    for (const t of tries) {
      const w = Object.keys(weapons).find((k) => fold(k) === fold(t));
      if (w) {
        const m = matOf(mat);
        return { weapon: { name: w, ...weapons[w] }, material: m, page: db.table("4.8").rows.find((r) => fold(r.label).startsWith(fold(w)))?.page ?? db.table("4.8").page };
      }
    }
    const pools = [db.creatures, db.items, db.materials, db.conditions, db.chambers];
    for (const t of tries) {
      for (const pool of pools) { const e = pool.find((y) => fold(y.name) === fold(t)); if (e) return { entry: e }; }
    }
    // Criaturas en plural o con otra forma: «Ghouls», «Rookie Hitmen».
    const page = this.creaturePage(name);
    const best = (this.t.bestiary ?? []).find((b) => b.page === page && this.creaturePage(b.name) === page);
    if (page && best) { const c = db.creatures.find((y) => y.name === best.name); if (c) return { entry: c }; }
    for (const t of tries) {
      const row = db.index.find((y) => y.type === "row" && fold(y.label) === fold(t));
      if (row) return { row, table: db.get(row.parent) };
    }
    return null;
  }

  /** El nombre de algo con ficha (bestia, ítem): se pulsa el propio nombre para abrirla. Sin ficha, texto normal. */
  named(name, beastId = null, text = name) {
    if (text === name && !beastId) text = esName(name);
    if (!this.lookup(name, beastId)) return `<span class="name-plain">${h(text)}</span>`;
    return `<button type="button" class="name-link" data-action="info" data-name="${h(name)}"${beastId ? ` data-beast="${h(beastId)}"` : ""} title="${h(T("infoAbout")(name))}">${h(text)}</button>`;
  }

  /** La ventana con la ficha: arriba lo que sirve en la partida, el resto plegado en «Ficha completa». */
  /** La ficha de un nombre fuera de la ventana (Referencia y /review/): la misma que abre la sala. */
  card(name, beast = null) {
    const prev = this.popFor;
    this.popFor = { name, beast };
    try { return this.pop(true); } finally { this.popFor = prev; }
  }

  pop(inline = false) {
    if (!this.popFor) return "";
    const f = this.lookup(this.popFor.name, this.popFor.beast);
    if (!f) return "";
    const L = T("statLabels");
    const txt = (v) => (v == null ? "" : typeof v === "string" ? v : E.loc(v));
    const val = (v) => h(String(v).replace(/^:\s*/, ""));
    const dl = (pairs, cls = "pop-stats") => {
      const ok = pairs.filter(([, v]) => v != null && v !== "" && !(Array.isArray(v) && !v.length));
      return ok.length ? `<dl class="${cls}">${ok.map(([k, v]) => `<dt>${h(L[k] ?? k)}</dt><dd>${Array.isArray(v) ? `<ul>${v.map((y) => `<li>${val(y)}</li>`).join("")}</ul>` : val(v)}</dd>`).join("")}</dl>` : "";
    };
    const chips = (pairs) => {
      const ok = pairs.filter(([, v]) => v);
      return ok.length ? `<div class="pop-chips">${ok.map(([k, v]) => `<div class="pop-chip"><span>${h(L[k] ?? k)}</span><strong>${val(v)}</strong></div>`).join("")}</div>` : "";
    };
    const agn = store.get("bs.agnostic", false);
    const A = this.agn;
    const rarity = this.rarityOf(f);
    let kind = "", name = this.popFor.name, page = null, sub = "", subHtml = "", body = "", popCls = "", popStyle = "", headSeal = "";

    // Una ficha de oficio: casillas cortas en fila (coste, material, PV, dureza) y el uso del material debajo.
    const inch = (v) => (v ? String(v).replace(/\/inch$/, ` / ${T("inch")}`) : "");
    const usesOf = (e) => (e ? (lang() === "es" && e.uses_es ? e.uses_es : e.stats?.Uses) : "");
    const specs = (cells) => {
      const ok = cells.filter(([, v]) => v);
      return ok.length ? `<div class="pop-specs">${ok.map(([k, v, extra]) => `<div class="pop-spec"><span>${h(k)}</span><strong>${h(v)}</strong>${extra ?? ""}</div>`).join("")}</div>` : "";
    };
    const uses = (e) => (usesOf(e) ? `<p class="pop-uses"><span>${h(T("usesWord"))}</span> ${h(usesOf(e))}</p>` : "");

    if (f.legend) {
      kind = "Legendary Raider"; page = f.legend.page;
      sub = f.legend.author ? T("byAuthor")(f.legend.author) : "";
      body = `<p class="pop-legend">${h(txt(f.legend.text))}</p>`;
    } else if (f.weapon || f.armor) {
      // Título: la pieza sola («Knife»). Subtítulo: el material con su página, el tamaño y las manos.
      const m = f.material;
      page = f.page;
      const paren = (/\(([^()]*)\)\s*$/.exec(name) ?? [])[1];
      const slot = (/^(common|special) metal$/i.exec(paren ?? "") ?? [])[1];
      name = f.weapon ? f.weapon.name : f.armor.name;
      const matSub = m ? `<span class="pop-mat">${h(m.name)} <span class="page">${h(T("page")(m.page))}</span></span>`
        : slot ? `<span class="pop-mat is-pending">${h(T("metalPending")[slot.toLowerCase()])}</span>`
        : paren ? `<span class="pop-mat">${h(paren)}</span>` : "";
      const vitals = m?.stats ? `<p class="pop-vitals">
          <span title="HP">${ICON.heart}<b>HP</b> ${h(inch(m.stats.HP))}</span>
          <span title="${h(L.Hardness)}">${ICON.anvil}<b>${h(L.Hardness)}</b> ${h(m.stats.Hardness)}</span></p>` : "";
      if (f.weapon) {
        const w = f.weapon;
        kind = T("weapon");
        subHtml = [matSub, h(txt(w.size))].filter(Boolean).join(" · ");
        // El material cambia el arma según el manual (Tabla 4.8): es un aviso, no parte del Agnostic.
        const pen = m ? this.db.table("4.8")?.weapon_materials?.[m.name.toLowerCase()] : null;
        body = vitals + (pen ? `<p class="pop-warn">${ICON.warn}<span>${h(txt(pen.note))}</span></p>` : "") + (m ? uses(m) : "");
        if (agn && A) {
          const c = A.weaponClasses[w.damage];
          body += `<section class="pop-agnostic"><p class="pop-agn-title">${h(T("agnostic"))}</p>
            <div class="pop-agn-grid"><div class="pop-agn-die"><span>${h(T("damage"))}</span><strong>${h(w.damage)}</strong></div>
              ${chips([[T("dmgType"), txt(w.type)], [T("wClass"), c ? E.loc(c) : ""]])}</div></section>`;
        }
      } else {
        const a = f.armor;
        const c = A?.armorClasses[a.cls];
        kind = T("armor");
        subHtml = [matSub, c ? h(E.loc(c)) : ""].filter(Boolean).join(" · ");
        body = vitals + (m ? uses(m) : "");
        if (agn && c) {
          body += `<section class="pop-agnostic"><p class="pop-agn-title">${h(T("agnostic"))}</p>
            <div class="pop-agn-grid"><div class="pop-agn-die"><span>${h(T("armorBonus"))}</span><strong>${h(a.bonus ?? c.bonus)}</strong></div>
              ${chips([[T("aClass"), E.loc(c)], [T("note"), c.note ? E.loc(c.note) : ""]])}</div></section>`;
        }
      }
    } else if (f.entry) {
      const e = f.entry, st = e.stats ?? {};
      name = e.name; page = e.page;
      kind = T("kind")[e.type] ?? "";
      if (e.type === "creature") {
        // La ficha nueva (Giovani, 2026-12-07, aprobada en /review/habitantes): js/ficha.js, con su propia cabecera.
        const card = fichaHtml(this, e.name);
        if (card) {
          const sec = `<section class="pop is-ficha${inline ? " is-inline" : ""}"${inline ? "" : ` role="dialog" aria-modal="true" aria-label="${h(e.name)}"`}>
            ${inline ? "" : `<button type="button" class="icon-btn pop-close" data-action="pop-close" aria-label="${h(T("closeWord"))}">${ICON.close}</button>`}${card}</section>`;
          return inline ? sec : `<div class="pop-layer"><button type="button" class="pop-backdrop" data-action="pop-close" tabindex="-1" aria-label="${h(T("closeWord"))}"></button>${sec}</div>`;
        }
        popCls = " is-beast";
        sub = [st["S&T"], st.Role].filter(Boolean).map((x) => this.beastEs(x)).join(" · ");
        body = this.beastBody(e, st, L, val);
        // El sello de amenaza va arriba a la izquierda, junto al nombre (Giovani, 2026-12-07).
        const stp = this.beastSummary(st).step;
        headSeal = this.threatSeal(stp);
        if (stp >= 0) popStyle = ` style="--t:${stp}"`;
      } else if (e.type === "condition") {
        const cr = this.t.files.B.rules?.[e.name] ?? e.rule;
        const mist = this.children().find((x) => x.table === "3.2" && this.d.typed[x.key] != null);
        body = cr ? conditionRuleHtml(cr, mist ? this.t.name("3.2", this.d.typed[mist.key]) : null) : dl([[T("effect"), txt(e.effect?.note)]]);
        if (cr?.author) sub = T("byAuthor")(cr.author);
      } else if (e.type === "material") {
        sub = T("materialKind")[e.kind] ?? e.kind ?? "";
        body = specs([[L.HP, inch(st.HP)], [L.Hardness, st.Hardness]]) + uses(e);
      } else {
        sub = [st.Category, e.kind === "component" ? T("component") : null].filter(Boolean).map((x) => itemWordEs(String(x).replace(/^:\s*/, ""))).join(" · ");
        body = dl(Object.entries(st).filter(([k]) => k !== "Category" && k !== "Rarity").map(([k, v]) => [k, itemWordEs(v)]));
        // Agnostic: la escuela de runas del objeto mágico o componente (Sistema de Incursión).
        const runes = ITEM_RUNES[e.name];
        if (getSystem() === "agnostic" && runes) body += `<section class="bst-incursion"><p class="bst-incursion-title">${h(T("beast").incursion)}</p><dl><div><dt>${h(T("beast").runes)}</dt><dd><span class="bst-runes">${runes.map((k) => `<span class="bst-rune">${h(runeName(k, lang()))}</span>`).join("")}</span></dd></div></dl></section>`;
      }
    } else {
      kind = `${T("table")} ${f.table?.code ?? ""}`; name = clean(f.row.label ?? f.row.name); page = f.row.page;
      body = dl([[T("inTable"), f.table?.name ?? ""]]);
    }
    const section = `<section class="pop${popCls}${rarity ? ` rarity-${rarity.slug}` : ""}${inline ? " is-inline" : ""}"${popStyle}${inline ? "" : ` role="dialog" aria-modal="true" aria-labelledby="pop-title"`}>
        <header class="pop-head${headSeal ? " has-seal" : ""}">${headSeal}
          <p class="pop-kind">${h(kind)}${rarity ? ` · <span class="rarity-label">${h(rarity.label)}</span>` : ""}${page ? ` · <span class="page">${h(T("page")(page))}</span>` : ""}</p>
          <h2${inline ? "" : ` id="pop-title"`} class="pop-name">${h(esName(name))}</h2>${esName(name) !== name ? `<p class="pop-orig">${h(name)}</p>` : ""}
          ${subHtml || sub ? `<p class="pop-subtitle">${subHtml || h(sub)}</p>` : ""}
          ${inline ? "" : `<button type="button" class="icon-btn pop-close" data-action="pop-close" aria-label="${h(T("closeWord"))}">${ICON.close}</button>`}
        </header>
        <div class="pop-body">${body || `<p class="empty">${h(T("noText"))}</p>`}</div>
      </section>`;
    if (inline) return section;
    return `<div class="pop-layer">
      <button type="button" class="pop-backdrop" data-action="pop-close" tabindex="-1" aria-label="${h(T("closeWord"))}"></button>
      ${section}
    </div>`;
  }

  /** La ficha de una criatura, como el bloque del libro: nivel en la escalera de las 7 amenazas, defensas,
      ataques con el daño grande, habilidades con su texto, debilidades, lo que deja al morir y sus reliquias. */
  beastBody(e, st, L, val) {
    const B = T("beast");
    const tr = (x) => this.beastEs(x);
    const md = (x) => val(tr(x)).replace(/_([^_]+)_/g, "<em>$1</em>").replace(/_/g, "");
    const row = (k, v, lab = L[k] ?? B[k] ?? k) => (v ? `<div><dt>${h(lab)}</dt><dd>${md(v)}</dd></div>` : "");
    const out = [];
    if (e.family && e.family !== e.name) out.push(`<p class="bst-family">${h(B.family)}: ${this.named(e.family)}</p>`);
    if (st.nostats) out.push(`<p class="bst-nostats">${h(B.nostats)}</p>`);
    const agn = getSystem() === "agnostic";
    const allText = [...(st.specials ?? []).flatMap((x) => [x.text, ...(x.sub ?? [])]), ...(st.notes ?? [])];
    const cls = classOf(allText, lang());
    if (cls) out.push(`<p class="bst-class"><span class="bst-class-lv">${h(B.lv)} ${cls.level}</span><span class="bst-class-name">${h(cls.name)}</span>${agn ? `<span class="bst-class-senda">${h(cls.senda)}</span>` : ""}</p>`);
    // «High (3d12 + 3d12 per extra head, Very High HP)» → escalón, dados y PV
    const al = /^\s*([A-Za-z]+)\s*\((.*)\)\s*$/.exec(st.AL ?? "");
    const EN = ["low", "moderate", "high", "serious", "severe", "critical", "archfiend"];
    const step = al ? EN.indexOf(al[1].toLowerCase()) : -1;
    const sm = this.beastSummary(st);
    if (step >= 0) out.push(`<div class="bst-hero"><div class="bst-stones">${this.beastStones(sm)}</div></div>`);
    // Lo que el libro manda tirar al aparecer (Tabla D, p. 255; Tablas 5.2 y 5.3).
    const appear = APPEAR[e.name];
    if (appear) out.push(`<section class="bst-box is-appear"><h3>${h(B.appear)}</h3><p>${md(E.loc(appear))}</p></section>`);
    if (step < 0 && st.AL) out.push(`<dl class="bst-grid">${row("AL", st.AL, B.level)}</dl>`);
    // Tabla 1.3 y velocidades (p. 25): la CA del libro a veces sale como «(Epic DC)».
    const fix = { Armor: (v) => String(v).replace(/\((Very Low|Low|Moderate|Very High|High|Legendary|Epic)(?: DC)?\)/g, "($1 AC)"), Speed: (v) => withSpeed(tr(v)) };
    // Traducida, la CA ya viene como «(CA alta)»; sin traducción se arregla el inglés.
    const core = ["Armor", "Speed", "Perception", "Savings"].map((k) => row(k, st[k] && (k === "Armor" && tr(st[k]) !== st[k] ? tr(st[k]) : (fix[k] ?? String)(st[k])))).join("");
    if (core) out.push(`<dl class="bst-grid">${core}</dl>`);
    const def = ["Immunities", "Resistances", "Vulnerabilities"].map((k) => row(k, k === "Resistances" && st[k] ? withRes(tr(st[k])) : st[k])).join("");
    if (def) out.push(`<dl class="bst-grid bst-wide">${def}</dl>`);
    // Ataques: con dados, en columnas y el daño grande; sin dados (Multiattack, Charge), como regla.
    const atks = st.attacks ?? (st.Attacks ?? []).map((x) => {
      const m = /^(.*?)(?:\s*\(([^)]*)\))?\s*(?:\[(.*)\])?$/.exec(String(x).trim()) ?? [];
      return { name: m[1] || x, type: m[2], stats: m[3] };
    });
    const attack = (a) => {
      if (!a.stats) return `<li class="bst-atk is-rule"><p><b>${md(a.name)}.</b>${a.type ? ` <em>${md(a.type)}</em>` : ""} ${md(a.text ?? "")}</p></li>`;
      let s2 = a.stats, ma = "";
      const mm = /[.,]?\s*Ma\s*:\s*(\w+)\s*$/i.exec(s2);
      if (mm) { ma = { two: "2", three: "3", four: "4" }[mm[1].toLowerCase()] ?? mm[1]; s2 = s2.slice(0, mm.index); }
      const parts = s2.split(/,\s*/).filter(Boolean);
      const area = /area|cone|line|radius/i.test(parts[0] ?? "");
      const bonus = area ? "" : parts.shift();
      const at = parts.findIndex((y) => /\d+d\d+|^\d+$/.test(y.trim()));
      let die = "", tail = "";
      if (at >= 0) {
        const dm = /\d+d\d+(?:\s*[+−-]\s*\d+(?!d))?|^\d+$/.exec(parts[at].trim());
        die = dm[0]; tail = parts[at].trim().replace(dm[0], "").replace(/^[\s.,;]+/, "");
        parts.splice(at, 1);
      }
      // Bono, alcance y área: solo el número de las Tablas 1.3 y 1.4 (Giovani, 2026-12-07).
      const where = parts.join(", ");
      const dw = /\b(very close|close|shallow|medium|very long|long|wide|distant)\b/i.exec(where)?.[1];
      const shape = area ? (/cone/i.test(where) ? B.cone : /line/i.test(where) ? B.line : /radius/i.test(where) ? B.radius : B.area) : /ranged/i.test(where) ? B.ranged : B.reach;
      const reach = dw && distNum(dw) ? distNum(dw) : tr(where);
      const cells = [[B.bonus, atkNum(bonus) ?? (bonus ? tr(bonus) : "")], [shape, where ? reach : ""], [B.perTurn, ma ? `×${ma}` : ""]].filter(([, v]) => v);
      const note = [tr(tail), tr(a.text)].filter(Boolean).join(". ");
      return `<li class="bst-atk">
        <div class="bst-atk-head"><p class="bst-atk-name"><b>${md(a.name)}</b>${a.type ? `<span class="bst-atk-type">${md(a.type)}</span>` : ""}</p>
        ${die ? `<strong class="bst-die">${h(die)}</strong>` : ""}</div>
        ${cells.length ? `<dl class="bst-atk-cells">${cells.map(([k, v]) => `<div><dt>${h(k)}</dt><dd>${md(v)}</dd></div>`).join("")}</dl>` : ""}
        ${note ? `<p class="bst-atk-note">${md(note)}</p>` : ""}</li>`;
    };
    if (agn) {
      const rs = new Map();
      for (const x of st.specials ?? []) for (const r of runesOf([x.text, ...(x.sub ?? [])].join(" "))) rs.set(r.key, Math.max(rs.get(r.key) ?? 0, r.rank ?? 0));
      const rowsI = [[B.senda, sendasOf(st.Role, lang()).join(", ")], [B.saves, savesOf(st.Savings, lang()).join(", ")],
        [B.skills, skillsOf(allText, lang()).join(", ")],
        [B.runes, [...rs].map(([k, r]) => `${runeName(k, lang())}${r ? ` ${ROMAN[r - 1]}` : ""}`).join(", ")]].filter(([, v]) => v);
      if (rowsI.length) out.push(`<section class="bst-incursion"><p class="bst-incursion-title">${h(B.incursion)}</p><dl>${rowsI.map(([k, v]) => `<div><dt>${h(k)}</dt><dd>${h(v)}</dd></div>`).join("")}</dl></section>`);
    }
    if (atks.length) out.push(`<h3 class="pop-sub">${h(L.Attacks)}</h3><ul class="bst-atks">${atks.map(attack).join("")}</ul>`);
    const sps = st.specials ?? (st.Special ?? []).map((x) => ({ name: x }));
    // Agnostic: cada habilidad con conjuros lleva sus runas (Sistema de Incursión).
    const runeChips = (x) => { if (!agn) return ""; const rs = runesOf([x.text, ...(x.sub ?? [])].join(" ")); return rs.length ? `<p class="bst-runes">${rs.map((r) => `<span class="bst-rune">${h(runeName(r.key, lang()))}${r.rank ? ` <i>${ROMAN[r.rank - 1]}</i>` : ""}</span>`).join("")}</p>` : ""; };
    if (sps.length) out.push(`<h3 class="pop-sub">${h(B.special)}</h3><ul class="bst-sps">${sps.map((x) => `<li>
      ${x.name ? `<p class="bst-sp-name">${md(x.name)}</p>` : ""}${x.text ? `<p>${md(x.text)}</p>` : ""}
      ${x.sub?.length ? `<ul class="bst-sp-sub">${x.sub.map((y) => `<li>${md(y)}</li>`).join("")}</ul>` : ""}${runeChips(x)}</li>`).join("")}</ul>`);
    const named = (title, base, list, cls = "") => (base || list?.length ? `<section class="bst-box${cls}"><h3>${h(title)}</h3>
      ${base && !(list?.length && list.map((x) => x.name).join("; ") === base) ? `<p>${md(base)}</p>` : ""}
      ${list?.length ? `<ul>${list.map((x) => `<li><b>${md(x.name)}.</b> ${md(x.text)}</li>`).join("")}</ul>` : ""}</section>` : "");
    out.push(named(B.weak, st.Weaknesses, st.weaknesses, " is-weak"));
    out.push(named(B.loot, st["L&Y"], st.loot));
    if (st.gifts?.length) out.push(named(B.gifts, "", st.gifts));
    if (st.notes?.length) out.push(`<section class="bst-box is-notes"><h3>${h(B.notes)}</h3>${st.notes.map((x) => `<p>${md(x)}</p>`).join("")}</section>`);
    const foot = row("ST", st.ST) + row("Chamber", st.Chamber);
    if (foot) out.push(`<dl class="bst-grid bst-foot">${foot}</dl>`);
    for (const r of st.relics ?? []) {
      const rest = Object.entries(r).filter(([k]) => !["name", "page", "Category", "Rarity", "Description"].includes(k));
      out.push(`<aside class="bst-relic"><p class="bst-relic-kind">${h(B.relic)}${r.Category ? ` · ${md(r.Category)}` : ""}${r.Rarity ? ` · ${md(r.Rarity)}` : ""} · ${h(T("page")(r.page))}</p>
        <h4>${md(r.name)}</h4>${r.Description ? `<p>${md(r.Description)}</p>` : ""}
        ${rest.length ? `<dl class="bst-grid bst-wide">${rest.map(([k, v]) => row(k, v, L[k] ?? B[k] ?? k)).join("")}</dl>` : ""}</aside>`);
    }
    if (st.table?.length) {
      const rows = st.table.filter((x) => !/^\|\s*-/.test(x)).map((x) => x.split("|").slice(1, -1).map((c) => c.trim()));
      // Tablas de tirada («Beast | d% | Beast | d%»): una lista con el rango en un sello y el resultado al lado.
      const RANGE = /^\d{1,2}(?:\s*-\s*\d{1,2})?$/;
      const isRange = (c) => RANGE.test(c);
      const [hd, ...bd] = rows;
      const headIsData = hd.length >= 2 && isRange(hd[1]);
      const die = headIsData ? "d%" : hd.find((c) => /^d\d*%?$/i.test(c)) ?? "";
      const pairs = [];
      for (const r of headIsData ? rows : bd.filter((r) => r.join("|") !== hd.join("|"))) for (let i = 0; i + 1 < r.length; i += 2) if (r[i] && r[i + 1]) pairs.push([r[i], r[i + 1]]);
      const start = (x) => { const n = parseInt(x, 10); return n === 0 ? 100 : n; };
      if (pairs.length && pairs.every(([, rg]) => isRange(rg))) {
        pairs.sort((a, b) => start(a[1]) - start(b[1]));
        const label = headIsData ? "" : hd[0];
        out.push(`<section class="bst-rolltable"><header><span class="bst-rt-die">${h(die)}</span>${label ? `<span class="bst-rt-what">${md(label)}</span>` : ""}</header>
          <ol>${pairs.map(([name, rg]) => `<li><span class="bst-rt-range">${h(rg.replace(/\s*-\s*/, "–"))}</span><span class="bst-rt-name">${this.lookup(name)?.entry ? this.named(name) : md(name)}</span></li>`).join("")}</ol></section>`);
      } else {
        out.push(`<table class="bst-table"><thead><tr>${hd.map((c) => `<th>${md(c)}</th>`).join("")}</tr></thead><tbody>${bd.map((r) => `<tr>${r.map((c) => `<td>${md(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`);
      }
    }
    return out.join("");
  }

  /** Lo esencial de una criatura para su tarjeta: escalón de amenaza (1-7), dados de golpe, PV y CA por categoría
      (Tabla 1.3) y su primer ataque con dados. */
  beastSummary(st) {
    const TIER = /(Very Low|Low|Moderate|Very High|High|Legendary|Epic)/i;
    const al = /^\s*([A-Za-z]+)\s*\((.*)\)\s*$/.exec(st?.AL ?? "");
    const EN = ["low", "moderate", "high", "serious", "severe", "critical", "archfiend"];
    const step = al ? EN.indexOf(al[1].toLowerCase()) : -1;
    const parts = al ? al[2].split(/,\s*/) : [];
    const hpT = TIER.exec(parts.slice(1).join(" "))?.[1] ?? null;
    const acT = /\((Very Low|Low|Moderate|Very High|High|Legendary|Epic)(?: AC| DC)?\)/i.exec(st?.Armor ?? "")?.[1] ?? null;
    const a = (st?.attacks ?? []).find((x) => x.stats && /\d+d\d+/.test(x.stats));
    let atk = null;
    if (a) {
      const first = a.stats.split(/,\s*/)[0];
      const bonus = /area|cone|line|radius/i.test(first) ? null : TIER.exec(first)?.[1] ?? null;
      atk = { name: a.name, bonus, die: /\d+d\d+(?:\s*[+−-]\s*\d+(?!d))?/.exec(a.stats)?.[0] ?? null };
    }
    return { step, dice: parts[0] ?? null, hpT, acT, atk };
  }

  /** Las piedras de la tarjeta: CA, PV y ataque con su número grande; la palabra del libro debajo (no con «Solo números»). */
  beastStones(sm) {
    // Solo el número de la tabla (Giovani, 2026-12-07); la palabra del libro queda en el texto de la ficha.
    const B = T("beast"), word = () => "";
    const L = T("statLabels");
    const stone = (lab, big, small, cls = "", ic = "") => (big ? `<div class="bst-stone${cls}"><span class="bst-stone-lab">${ic ? `<svg class="bst-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${STONE_IC[ic]}"/></svg>` : ""}${h(lab)}</span><strong class="bst-stone-n">${h(big)}</strong>${small ? `<span class="bst-stone-sub">${h(small)}</span>` : ""}</div>` : "");
    return [
      stone(B.ac, sm.acT ? acNum(sm.acT) : "", word(sm.acT), " is-ac", "ac"),
      stone(L.HP ?? "HP", sm.hpT ? hpNum(sm.hpT) : sm.dice ? "—" : "", [word(sm.hpT), this.beastEs(sm.dice)].filter(Boolean).join(" · "), " is-hp", "hp"),
      sm.atk ? stone(B.bonus, sm.atk.bonus ? atkNum(sm.atk.bonus) : "—", word(sm.atk.bonus), " is-bonus", "bonus") : "",
      sm.atk?.die ? stone(this.beastEs(sm.atk.name), sm.atk.die, "", " is-die", "die") : "",
    ].join("");
  }

  /** Números sugeridos para una criatura que el libro deja sin números: una sugerencia fija, la de su amenaza
   *  (Giovani: siempre los mismos, no cambian con cada cámara). La escalera sale de lo típico de cada amenaza en el bestiario. */
  suggestedStats(e) {
    const sg = e?.stats?.suggest;
    if (!sg) return e?.stats;
    const step = sg.base;
    const R = SUGGEST_LADDER[step];
    const out = { ...e.stats, suggested: { step, base: sg.base } };
    out.AL = `${THREAT_EN[step]} (${R.hd}${sg.hd}, ${R.hp} HP)`;
    out.Armor = `${sg.armor} (${R.ac} AC)`;
    for (const k of ["S&T", "Role", "Speed", "Perception"]) if (sg[k]) out[k] = sg[k];
    out.attacks = (sg.attacks ?? []).map((a) => ({ name: a.name, type: a.type,
      stats: [R.atk, a.reach, a.plus === false ? a.die : `${a.die}+${R.plus}`].filter(Boolean).join(", ") + (R.ma > 1 && a.plus !== false ? `. Ma: ${R.ma}` : "") }));
    out.specials = sg.specials ?? [];
    return out;
  }

  /** La amenaza sugerida (el libro no la da): la calavera con un aro punteado, para que se lea como sugerencia. */
  threatFlex(name, step, base, small = false) {
    return `<div class="threat-flex${small ? " is-small" : ""}" title="${h(T("beast").suggestedTag)}">${this.threatSeal(step, small)}</div>`;
  }

  /** El sello de amenaza: el número romano del escalón (I-VII) y la escalera. */
  threatSeal(step, small = false) {
    if (step < 0) return "";
    const B = T("beast");
    return `<div class="bst-seal${small ? " is-small" : ""}" data-step="${step}" style="--t:${step}" title="${h(B.threatOf(step + 1))}">
      <span class="bst-seal-n">${skullBig(step)}</span>
      <span class="bst-skulls" aria-hidden="true">${ROMAN.map((_, i) => `<svg class="${i <= step ? "on" : ""}${i === step ? " at" : ""}" viewBox="0 0 24 24"><path fill-rule="evenodd" d="${SKULL}"/></svg>`).join("")}</span>
      <span class="bst-seal-name">${h(B.threat[step])}</span></div>`;
  }

  /** Lo que se tiró al aparecer (Hydras: cabezas y PV de cada una; fases de los Gigantes). */
  creationOf(name) {
    const d = this.d, t = this.t, B = T("beast");
    const n = String(name);
    if (/^hydras?$/i.test(n.trim())) {
      const heads = this.children().filter((c) => c.heads && d.typed[c.key] != null);
      if (!heads.length) return "";
      return `<ul class="bst-made">${heads.map((c) => { const v = c.formula.total(d.typed[c.key]); return `<li><span class="bst-made-who">Hydra ${c.heads}</span><strong>${v}</strong> ${h(B.heads)}<span class="bst-made-hp">${h(L_HP())} ${3 * v}d12</span></li>`; }).join("")}</ul>`;
    }
    const ph = this.children().find((c) => c.key === "inhabitant.phase" && d.typed[c.key] != null && n.startsWith(c.beast.split(" (")[0]));
    const phName = phaseName;
    if (ph) return `<ul class="bst-made"><li><span class="bst-made-who">${h(B.phase)}</span><strong>${h(phName(t.name(ph.table, d.typed[ph.key])))}</strong></li></ul>`;
    return "";
  }

  /** Un texto de la ficha de criatura en español (data/bestiary-es.json); en inglés, o si falta, el original. */
  beastEs(x) {
    if (lang() !== "es" || x == null) return x;
    return this.t.bestiaryEs?.[String(x).trim()] ?? x;
  }

  /** La rareza que pinta la ficha: la del objeto mágico; los componentes son legendarios; lo de metal especial, raro. */
  rarityOf(f) {
    if (!f) return null;
    const R = T("rarities");
    const mk = (slug) => ({ slug, label: R[slug] ?? slug });
    const e = f.entry;
    if (e?.stats?.Rarity) {
      const r = e.stats.Rarity.toLowerCase();
      return mk(r.includes("artifact") ? "artifact" : r.includes("legendary") ? "legendary" : r.includes("very") ? "very-rare" : r.includes("uncommon") ? "uncommon" : r.includes("rare") ? "rare" : "common");
    }
    if (e?.kind === "component") return mk("legendary");
    if (e?.type === "material" && e.kind === "special") return mk("rare");
    if ((f.weapon || f.armor) && f.material?.kind === "special") return mk("rare");
    return null;
  }

  /** La criatura del bestiario que nombra un texto de la cámara, por palabras enteras: «Hydras en la cámara» → Hydra. */
  beastIn(text) {
    const norm = (x) => ` ${String(x).toLowerCase().replace(/\([^)]*\)?/g, " ").replace(/[^a-z ]/g, " ").replace(/s\b/g, "").replace(/\s+/g, " ").trim()} `;
    const raw = typeof text === "string" ? text : E.loc(text);
    // Sólo cuando la criatura abre el texto y es una cuenta de ellas («Raiders it can hold» es un aforo, no enemigos).
    if (/\b(?:hold|capacity|caben|aforo|encounter|encuentro)\b/i.test(raw)) return null;
    const words = norm(raw);
    let best = null;
    for (const x of this.t.bestiary ?? []) {
      const k = norm(x.name);
      if (k.trim().length > 2 && words.startsWith(k) && (!best || k.length > norm(best.name).length)) best = x;
    }
    return best;
  }

  /** La página del bestiario de una criatura: «Ghouls» → Ghouls, «Rookie Hitmen» → Rookie Hitman, «Stone Golem)» → Stone Golem. */
  creaturePage(name, twinned = false) {
    const items = this.t.bestiary ?? [];
    const same = canon(name)?.link;
    if (same) { const x = items.find((y) => y.name === same); if (x) return x.page; }
    const norm = (x) => x.toLowerCase().replace(/\([^)]*\)?/g, " ").replace(/[^a-z ]/g, " ").replace(/\bmen\b|men\b/g, "man").replace(/s\b/g, "").replace(/\s+/g, " ").trim();
    // La ficha del libro se llama al revés: «Mazeknight (Rookie)», p. 343.
    const key = norm(name);
    if (!key) return null;
    if (key === "rookie mazeknight") { const r = items.find((x) => x.name === "Mazeknight (Rookie)"); if (r) return r.page; }
    const exact = items.find((x) => norm(x.name) === key);
    if (exact) return exact.page;
    let best = null;
    for (const x of items) {
      const k = norm(x.name);
      // Una sola palabra no basta para tomar un nombre más largo: «Water» no es «Water Elemental».
      if (k && (key.includes(k) || (k.includes(key) && key.includes(" "))) && (!best || k.length > norm(best.name).length)) best = x;
    }
    if (best) return best.page;
    // «Black Pawn», «Dark Stalker (Black Horse)»: la ficha se llama por su pieza de ajedrez, entre paréntesis.
    const paren = (x) => norm((/\(([^)]*)\)?/.exec(x) ?? [])[1] ?? "");
    const piece = paren(name) || key;
    const byPiece = items.find((x) => paren(x.name) && paren(x.name) === piece);
    if (byPiece) return byPiece.page;
    // «The Red Queen» comparte ficha con «The Red King».
    const twin = key.replace(/queen/, "king").replace(/\bking\b(?!.*queen)/, (m) => (key.includes("queen") ? m : "queen"));
    return twin !== key && !twinned ? this.creaturePage(twin, true) : null;
  }

  /** Unas hermanas del árbol, en el orden del motor. */
  nodes(list, kidsOf, page) {
    const base = (c) => { const m = REPEATED.exec(c.key); return m && c.table && !c.chance ? `${m[1]}.${m[2]}` : null; };
    const done = new Set();
    const rows = [];
    // Myconid Market: lo que vende cada Myconid va junto en su tarjeta, como los cadáveres.
    const vendors = new Map();
    for (const c of list) {
      const m = VENDOR.exec(c.key);
      if (!m) continue;
      if (!vendors.has(m[1])) vendors.set(m[1], []);
      vendors.get(m[1]).push(c);
    }
    let vendorCards = vendors.size && !this.flat ? this.vendorCards(vendors, kidsOf, page) : "";
    for (const c of list) {
      if (done.has(c.key)) continue;
      if (VENDOR.test(c.key) && !this.flat) { if (vendorCards) { rows.push(vendorCards); vendorCards = ""; } continue; }
      if (c.levels) {
        const cs = list.filter((x) => x.levels === c.levels);
        cs.forEach((x) => done.add(x.key));
        rows.push(this.levelRow(cs, page));
        continue;
      }
      if (c.metal) { done.add(c.key); rows.push(this.metalRow(c, kidsOf)); continue; }
      const b = base(c);
      const group = b ? list.filter((x) => base(x) === b) : [];
      if (group.length > 1) {
        group.forEach((x) => done.add(x.key));
        // Las ramas con el mismo resultado se apilan: «Common Metal Ore ×7», una línea compacta por dado.
        const stacks = new Map();
        group.forEach((x, i) => {
          if (!kidsOf(x.key).length || this.flatLeaf(x, kidsOf)) return;
          const name = this.withMetalOf(x, kidsOf);
          if (!stacks.has(name)) stacks.set(name, []);
          stacks.get(name).push([x, i + 1]);
        });
        const branches = [...stacks].map(([name, xs]) => (xs.length > 1 ? this.stack(name, xs, kidsOf, page)
          : `<div class="node branch" data-node="${h(xs[0][0].key)}">
            ${["times", "count"].includes(kidsOf(xs[0][0].key)[0]?.kind) ? "" : `<p class="branch-title"><span class="result-name">${h(esName(name))}</span></p>`}
            <div class="derived">${this.nodes(kidsOf(xs[0][0].key), kidsOf, page).join("")}</div></div>`)).join("");
        rows.push(this.diceRow(group, page, new Set([...stacks.values()].flat().map(([x]) => x.key)), kidsOf) + branches);
        continue;
      }
      const path = this.pathOf(c, kidsOf);
      if (c.table && ORE.has(c.table) && !this.mute) {
        const steps = path ?? [c], last = steps[steps.length - 1], v = this.d.typed[last.key];
        steps.forEach((x) => done.add(x.key));
        if (v != null && !isRedirect(this.t.name(last.table, v))) this.addOre(last, !!c.vein);
        rows.push(`<div class="ore-src" hidden>${this.quiet(() => (path ? this.pathRow(path, kidsOf, page) : this.nodes([c], kidsOf, page).join("")))}</div>`);
        continue;
      }
      if (path) { path.forEach((x) => done.add(x.key)); rows.push(this.pathRow(path, kidsOf, page)); continue; }
      done.add(c.key);
      const sub = kidsOf(c.key);
      if (sub.length === 1 && sub[0].metal) { rows.push(`<div class="node" data-node="${h(c.key)}">${this.derivedRow(c, page)}${this.metalRow(sub[0], kidsOf)}</div>`); continue; }
      // «Sale (>75%)» + «Incursores que llegan… 2»: una sola frase. La puerta queda escondida (con su casilla).
      const gated = c.key.replace(/\.chance$/, "");
      if (c.chance && gated !== c.key && sub.length === 1 && sub[0].key === gated && !sub[0].table) {
        (this.gateFor ??= new Map()).set(gated, c);
        rows.push(`<div class="node is-merged" data-node="${h(c.key)}"><div class="merge-src" hidden>${this.derivedRow(c, {})}</div>${this.nodes(sub, kidsOf, page).join("")}</div>`);
        continue;
      }
      // El segundo encuentro (Double Monster) y el habitante que atrae Torcher: sólo los enemigos, como tropa (Giovani, 2026-12-09).
      if (c.table === "D" && this.sectionOf(c) === "inhabitant" && this.d.typed[c.key] != null) {
        const solo = soloOf(this.t.name("D", this.d.typed[c.key])).map((x) => this.oneRow({ of: x }));
        rows.push(`<div class="node is-merged" data-node="${h(c.key)}"><div class="merge-src" hidden>${this.derivedRow(c, {})}</div>${solo.join("")}${this.nodes(sub, kidsOf, page).join("")}</div>`);
        continue;
      }
      // «Tabla 3.5, además de la tirada normal de Habitantes → 1d4+1 Mazeknights» + «3 Mazeknights»: sólo la tropa.
      if (c.table && this.sectionOf(c) === "inhabitant" && sub.length && sub.every((x) => x.key.startsWith(`${c.key}.count.`))
        && !(this.d.typed[c.key] != null && this.t.noteOf(c.table, this.d.typed[c.key]))) {
        rows.push(`<div class="node is-merged" data-node="${h(c.key)}"><div class="merge-src" hidden>${this.derivedRow(c, {})}</div>${this.nodes(sub, kidsOf, page).join("")}</div>`);
        continue;
      }
      // «Myconid 2 · baratija en venta → 4d6 units of bone» + «17 units of bone»: una frase, «Myconid 2 · baratija en venta: 17 units of bone».
      const own = new RegExp(`^${c.key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\.(?:count\\.)?\\d+$`);
      if (c.table && this.sectionOf(c) !== "inhabitant" && this.d.typed[c.key] != null && sub.length && sub.every((x) => own.test(x.key))
        && !this.t.noteOf(c.table, this.d.typed[c.key])) {
        sub.forEach((x) => (this.leadFor ??= new Map()).set(x.key, this.textLabel(this.chosenName(c))));
        rows.push(`<div class="node is-merged" data-node="${h(c.key)}"><div class="merge-src" hidden>${this.derivedRow(c, {})}</div>${this.nodes(sub, kidsOf, page).join("")}</div>`);
        continue;
      }
      if (sub.some((x) => CORPSE.test(x.key))) { rows.push(`<div class="node" data-node="${h(c.key)}">${this.derivedRow(c, page)}<div class="derived">${this.corpses(sub, kidsOf, page)}</div></div>`); continue; }
      rows.push(sub.length
        ? `<div class="node" data-node="${h(c.key)}">${this.derivedRow(c, page)}<div class="derived">${this.nodes(sub, kidsOf, page).join("")}</div></div>`
        : this.derivedRow(c, page));
    }
    return rows;
  }

  /** Una tirada de tabla que lleva a otra («Especial → Common Metal → Mineral → Flint»): los pasos, de madre a hija. */
  pathOf(c, kidsOf) {
    if (!c.table || c.metal || c.group === "ultimate") return null;
    const steps = [c];
    for (let s = c; ;) {
      const next = kidsOf(s.key).find((k) => k.key === `${s.key}.detail` && k.table && !k.metal);
      if (!next) break;
      steps.push(next); s = next;
    }
    const gated = this.children().some((x) => x.key === `${c.key}.chance`);
    return steps.length > 1 || gated ? steps : null;
  }

  /** El camino en una sola línea: cada tabla con su casilla y lo que salió, unidas por flechas.
   *  El nombre va una vez arriba (o ninguna, si ya lo dice la probabilidad de la que cuelga). */
  pathRow(steps, kidsOf, page) {
    const t = this.t, d = this.d, first = steps[0], last = steps[steps.length - 1];
    const gated = this.children().some((x) => x.key === `${first.key}.chance`);
    const tag = (c) => T("pathTag")[c.table] ?? `${T("table")} ${c.table}`;
    const parts = steps.map((c, i) => {
      const v = d.typed[c.key];
      const name = v != null ? t.name(c.table, v) : null;
      const redirect = name && i < steps.length - 1;
      const out = name == null ? "" : redirect ? `<span class="path-via">${h(noUnits(name))}</span>`
        : `<span class="result-name">${h(esName(name))}</span> <span class="page">${h(T("page")(t.page(c.table, v)))}</span>`;
      return `${i ? `<span class="path-arrow" aria-hidden="true">→</span>` : ""}<span class="path-step${name != null ? " is-done" : ""}${redirect ? " is-via" : ""}"${i ? ` data-node="${h(steps[i - 1].key)}"` : ""}>
        <span class="metal-tag">${h(tag(c))}</span>${this.input(c, "derived-input path-input", `aria-label="${h(tag(c))}"`)}${out}</span>`;
    }).join("");
    const lv = d.typed[last.key];
    const note = lv != null ? t.noteOf(last.table, lv) : null;
    const rest = [...steps.slice(0, -1).flatMap((c) => kidsOf(c.key).filter((k) => !steps.includes(k))), ...kidsOf(last.key)];
    const head = gated ? "" : `<p class="derived-label">${h(groupTitle(this.label(first)).replace(/\s·\s[\d.]+$/, ""))}${this.page(first.page, page)}</p>`;
    return `<div class="node path-node${this.isNew("path:" + first.key)}" data-node="${h(first.key)}">
      ${head}<div class="path-row">${parts}</div>
      ${note ? `<details class="roll-note"><summary>${h(T("note"))}</summary><p>${h(E.loc(note))}</p></details>` : ""}
      ${rest.length ? `<div class="derived" data-node="${h(last.key)}">${this.nodes(rest, kidsOf, page).join("")}</div>` : ""}
    </div>`;
  }

  /** Una pila de ramas iguales: el título con «×N», la tirada que comparten una vez, y cada dado en una línea
   *  con sus casillas una bajo otra. Debajo, el recuento de lo que salió. Llena del todo, se pliega al recuento. */
  stack(name, xs, kidsOf, page) {
    const first = kidsOf(xs[0][0].key)[0];
    const base = this.label(first);
    const tally = new Map();
    const state = { empty: 0 };
    const lines = xs.map(([x, n]) => {
      const leaves = [];
      const cells = this.chain(kidsOf(x.key), kidsOf, base, leaves, state);
      leaves.forEach((l) => { const { name: k, magic } = magicOf(l.name); tally.set(k, { ...l, name: k, magic, n: (tally.get(k)?.n ?? 0) + 1 }); });
      return `<div class="stack-line" data-node="${h(x.key)}"><span class="dice-n">${n}</span>${cells}</div>`;
    }).join("");
    const sum = [...tally.values()].map((l) => `<li>${this.lootItem(l.name, l.n, l.page ? ` <span class="page">${h(T("page")(l.page))}</span>` : "", "span", l.magic)}</li>`).join("");
    const key = xs[0][0].key;
    const title = `<span class="result-name">${h(esName(name))}</span> <span class="stack-count">×${xs.length}</span>`;
    const head = `<p class="stack-head${first.required ? " is-required" : " is-optional"}"><span class="derived-label">${h(base)}</span>${first.page ? ` <span class="page">${h(T("page")(first.page))}</span>` : ""}</p>`;
    // Llena se pliega, pero no mientras escribes en ella: espera a que salgas («8» de «80» no la cierra).
    if (!state.empty && sum && this.holdStack !== key) {
      return `<details class="node branch stack is-folded${this.isNew("fold:" + key)}" data-node="${h(key)}"${this.openStacks?.has(key) ? " open" : ""}>
        <summary><span class="branch-title">${title} <span class="stack-edit">${h(T("seeRolls"))}</span></span>
          <span class="stack-tally">${sum.replace(/<li>/g, "<span>").replace(/<\/li>/g, "</span>")}</span></summary>
        ${head}<div class="stack-lines">${lines}</div>
      </details>`;
    }
    return `<div class="node branch stack${this.isNew("stack:" + key)}" data-node="${h(key)}">
      <p class="branch-title">${title}</p>
      ${head}
      <div class="stack-lines">${lines}</div>
      ${sum ? `<ul class="stack-tally">${sum}</ul>` : ""}
    </div>`;
  }

  /** Las casillas de una rama, de madre a hija. Las hojas con resultado van a `leaves` para el recuento:
   *  «One-handed Axe (common metal)» y su «Copper» cuentan como «One-handed Axe (Copper)».
   *  Cada pieza (arma, armadura) es una celda de la rejilla, con su metal en la misma línea. */
  chain(list, kidsOf, base, leaves, state = { empty: 0 }, parent = null, parentPage = null) {
    const t = this.t, d = this.d;
    return list.map((c) => {
      const v = d.typed[c.key];
      if (v == null && !(d.locked && c.required)) state.empty++;
      const sub = kidsOf(c.key);
      const name = c.table && v != null ? t.name(c.table, v) : null;
      const metal = c.metal && parent && METAL_SLOT.test(parent);
      const joined = name && parent ? (metal ? withMetal(parent, name) : `${parent} · ${name}`) : name;
      const page = name ? (metal ? parentPage : t.page(c.table, v)) : parentPage;
      const nextParent = c.table ? joined : parent;
      const nextPage = c.table ? page : parentPage;
      if (c.metal) {
        if (!sub.length && name && !isRedirect(name)) leaves.push({ name: joined, page });
        return this.metalStep(c) + (sub.length ? this.chain(sub, kidsOf, base, leaves, state, nextParent, nextPage) : "");
      }
      // Un metal sin tirar todavía: el arma cuenta tal cual, con «(special metal)».
      if (!sub.length && name) leaves.push({ name: joined, page });
      const full = this.label(c);
      const own = full === base ? "" : full.startsWith(base + " · ") ? full.slice(base.length + 3) : full;
      // «Arma 3» → sólo «3»: el resto ya lo dice la línea.
      let tag = "";
      let m;
      if ((m = /^.*\S\s(\d+)$/.exec(own))) tag = `<span class="chain-n" title="${h(own)}">${m[1]}</span>`;
      else if (own) tag = `<span class="chain-label">${h(own)}</span>`;
      const needed = c.required && v == null;
      const cell = `<span class="chain-cell${c.required ? " is-required" : ""}${needed ? " is-needed" : ""}">
        ${tag}<span class="derived-die">${h(c.chance ? c.chance.label : c.formula.label)}</span>
        ${this.input(c, "derived-input chain-input", `aria-label="${h(full)}"`)}
        ${v != null ? `<span class="chain-answer">${this.answer(c)}</span>` : ""}</span>`;
      if (!sub.length) return `<div class="chain-item">${cell}</div>`;
      const inner = this.chain(sub, kidsOf, base, leaves, state, nextParent, nextPage);
      if (sub[0].metal) return `<div class="chain-item">${cell}<div class="metal-steps">${inner}</div></div>`;
      return `<div class="chain-group">${cell}<div class="chain-kids">${inner}</div></div>`;
    }).join("");
  }

  /** Un paso del metal: «Común 1d% [100] → Especial 1d% [10] Mournsteel». Las unidades no cuentan en un arma. */
  metalStep(c) {
    const v = this.d.typed[c.key];
    const name = c.table && v != null ? this.t.name(c.table, v) : null;
    const again = name && c.table === "4.3" && /^mineral$/i.test(name);
    const tag = T("metalTag")[c.table] ?? "";
    const out = name == null ? "" : again ? `<span class="metal-again">${h(T("metalAgain"))}</span>`
      : isRedirect(name) ? `<span class="metal-arrow" aria-hidden="true">→</span>`
      : `<span class="result-name">${h(noUnits(name))}</span>`;
    return `<span class="metal-step${name != null && !isRedirect(name) ? " is-done" : ""}">
      <span class="metal-tag">${h(tag)}</span>${this.input(c, "derived-input metal-input", `aria-label="${h(this.label(c))}"`)}${out}</span>`;
  }

  /** El nombre de una pieza con su metal ya tirado: «One-handed Axe (Gold)». */
  /** Una pieza que sólo lleva debajo la tirada de su metal (y la del metal de éste): va en la lista con el metal en el nombre. */
  onlyMetal(x, kidsOf) {
    if (x.metal || this.d.typed[x.key] == null) return false;
    let ks = kidsOf(x.key);
    if (!ks.length) return false;
    while (ks.length) {
      if (ks.length > 1 || !ks[0].metal) return false;
      ks = kidsOf(ks[0].key);
    }
    return true;
  }

  /** Un ítem de una lista de botín: su nombre (con ficha si la hay), la página y «×N» si se repite. */
  lootItem(name, n, pageHtml = "", tag = "li", magic = false) {
    return `<${tag} class="loot-item${magic ? " is-magic" : ""}"><span class="result-name">${this.named(name)}</span>${magic ? ` <span class="magic-tag">${h(T("magicTag"))}</span>` : ""}${pageHtml}${n > 1 ? ` <span class="stack-count">×${n}</span>` : ""}</${tag}>`;
  }

  /** Una pieza cuya rama es una sola cadena de tablas ya tiradas («Magical clothing → Cap», «Ring mail → Brass»,
   *  «Special Metal Ore → Sapient Metal»): cabe en la lista con un nombre. Sin cadena así, null. */
  flatLeaf(x, kidsOf) {
    const t = this.t, d = this.d;
    if (d.typed[x.key] == null || !x.table) return null;
    const steps = [x];
    let qty = null;
    for (let ks = kidsOf(x.key); ks.length; ks = kidsOf(ks[0].key)) {
      if (ks.length > 1 || d.typed[ks[0].key] == null) return null;
      // Una cantidad al final de la cadena («1d6 vials» → 3) va dentro del nombre.
      if (!ks[0].table) { if (!ks[0].formula || kidsOf(ks[0].key).length) return null; qty = ks[0].formula.total(d.typed[ks[0].key]); break; }
      steps.push(ks[0]);
    }
    const last = steps[steps.length - 1], lastName = t.name(last.table, d.typed[last.key]);
    if (isRedirect(lastName)) return null;
    if (ORE.has(last.table) && !last.metal) return { ore: last };
    const magic = steps.some((s) => MAGIC.test(t.name(s.table, d.typed[s.key])));
    const leaves = [];
    this.chain(steps.slice(1), kidsOf, "", leaves, { empty: 0 }, t.name(x.table, d.typed[x.key]), t.page(x.table, d.typed[x.key]));
    if (leaves.length !== 1) return null;
    // «Magical clothing · Cap (Fabric)» → «Cap (Fabric)» con su sello de mágico.
    let name = magic ? leaves[0].name.split(" · ").pop() : leaves[0].name;
    if (qty != null) name = /\(\s*\d*d\d+(?:[+-]\d+)?\s+([^)]*)\)/.test(name) ? name.replace(/\(\s*\d*d\d+(?:[+-]\d+)?\s+([^)]*)\)/, `(${qty} $1)`) : `${name} ×${qty}`;
    return { name, page: magic ? t.page(last.table, d.typed[last.key]) : leaves[0].page, magic };
  }

  /** Pinta sin apuntar metales a la lista (las tiradas escondidas que ya están en otro sitio). */
  quiet(fn) {
    this.mute = (this.mute ?? 0) + 1;
    try { return fn(); } finally { this.mute--; }
  }

  /** Un metal o mineral para la lista de la sección, con su rareza según lo raro que es en su tabla. */
  addOre(c, vein = false) {
    const v = this.d.typed[c.key], name = this.t.name(c.table, v);
    const tier = this.tierOf(c.table, name);
    (this.ores ??= []).push({ name, tier, page: this.t.page(c.table, v), special: c.table === "4.4", mineral: c.table === "4.5", vein });
  }

  /** ¿Sale de una tirada «Magical …» (Magical shield, Magical clothing…)? Mira la propia tirada y las de arriba. */
  magicPath(c) {
    const all = this.children(), d = this.d;
    for (let k = c.key; k; k = k.includes(".") ? k.slice(0, k.lastIndexOf(".")) : "") {
      const p = all.find((x) => x.key === k);
      if (p?.table && p.table !== "4.2" && d.typed[k] != null && MAGIC.test(this.t.name(p.table, d.typed[k]))) return true;
    }
    return false;
  }

  /** La rareza de un metal o mineral según lo raro que es en su tabla (el metal especial empieza en «rara»). */
  tierOf(table, name) {
    const rows = Object.values(this.t.source(table)?.results ?? {}).map((r) => r.result);
    const freq = rows.filter((r) => r === name).length, max = Math.max(...rows.map((r) => rows.filter((x) => x === r).length));
    const ratio = max ? freq / max : 1;
    const step = ratio >= 0.75 ? 0 : ratio >= 0.45 ? 1 : ratio >= 0.25 ? 2 : 4;
    return TIERS[Math.min(TIERS.length - 1, (table === "4.4" ? 2 : 0) + step)];
  }

  /** El Botín antes de entrar, sólo con lo que salió (Giovani, 2026-12-07): una lista sin las tiradas de en medio
   *  («2 Tabla C de Botín», «2 Foraging»), con la cantidad a la izquierda y cada cosa del color de su rareza. */
  lootFlat(der) {
    // Lo del Arma Definitiva ya tiene su tarjeta debajo: no se repite en la lista.
    const relics = new Set([...E.fixedExtras(der.rule).filter((e) => e.kind === "ultimate").map((e) => splitContext(E.loc(e.of))[0]),
      ...this.children().filter((c) => c.group === "ultimate").map((c) => splitContext(c.of)[0]),
      ...this.fixedLinesOf("loot", der, false).filter((e) => e.kind === "ultimate").map((e) => (typeof e.of === "string" ? e.of : E.loc(e.of)))].map((x) => fold(x)));
    const items = (this.manifest(der, ["loot"])[0]?.items ?? []).filter((it) => it.kind !== "relic" && it.kind !== "head" && !relics.has(fold(it.name)));
    if (!items.length) return "";
    const order = ["artifact", "legendary", "very-rare", "magic", "rare", "uncommon", "common"];
    const rows = items.map((it) => {
      // Botín único con lo que hace detrás («Count’s Blade (p. 122): …»): el nombre abre la ficha, el resto va debajo.
      const hm = HEAD.exec(it.name);
      if (hm && this.lookup(hm[1])) it = { ...it, name: hm[1], note: hm[2].replace(/^\s*(?:\(pp?\.[^)]*\))?\s*:\s*/, "") };
      const f = this.lookup(it.name);
      // Lo mágico sin rareza en el libro (Magical shield…) va en morado, sin inventarle una rareza.
      const slug = it.table && ORE.has(it.table) ? this.tierOf(it.table, it.name) : this.rarityOf(f)?.slug ?? (it.magic ? "magic" : "common");
      return { ...it, slug };
    }).reduce((acc, it) => {
      // «Supplies» de la Tabla C y «provisiones» de la cámara son lo mismo en la lista: una fila con la suma.
      const same = acc.find((x) => fold(esName(x.name)) === fold(esName(it.name)) && typeof x.qty !== "string" && typeof it.qty !== "string");
      if (same) same.qty = (same.qty ?? 1) + (it.qty ?? 1); else acc.push({ ...it });
      return acc;
    }, []).sort((a, b) => (a.kind === "sure") - (b.kind === "sure") || order.indexOf(a.slug) - order.indexOf(b.slug));
    const R = T("rarities"), K = T("lootKind");
    const kindOf = (it) => {
      if (it.kind === "sure") return K.dm;
      if (it.kind === "perkill") return K.perkill;
      if (it.table === "4.3") return K.common; if (it.table === "4.4") return K.special; if (it.table === "4.5") return K.mineral;
      if (it.magic) return K.magic;
      const f = this.lookup(it.name), e = f?.entry;
      if (f?.weapon) return K.weapon; if (f?.armor) return K.armor;
      if (e?.kind === "component") return K.component; if (e?.stats?.Rarity) return K.magic;
      if (e?.type === "material") return K.material;
      return ({ "4.6": K.clothing, "4.9": K.tool, "4.2": K.forage, "4.1": K.trinket, "4.7": K.armor, "4.8": K.weapon, C: K.resource })[it.table] ?? K.resource;
    };
    // Como la lista de metales y minerales: rombo del color de la rareza, nombre (×N), qué es y la rareza.
    return `<ul class="ore-list loot-flat">${rows.map((it) => {
      const n = typeof it.qty === "number" ? it.qty : null;
      return `<li class="ore rarity-${it.slug}${it.kind === "sure" ? " is-sure" : ""}${it.magic ? " is-magic" : ""}"><span class="ore-gem" aria-hidden="true"></span><span class="ore-name">${this.named(it.name, null, esName(it.name).replace(/^./, (c) => c.toUpperCase()))}${n > 1 ? ` <span class="stack-count">×${n}</span>` : ""}${it.magic && it.slug !== "magic" ? ` <span class="magic-tag">${h(T("magicTag"))}</span>` : ""}${it.note ? `<span class="ore-note">${h(it.note.charAt(0).toUpperCase() + it.note.slice(1))}</span>` : ""}</span><span class="ore-kind">${h(kindOf(it))}</span><span class="ore-tier">${it.qty === "DM" ? DM_BOX() : h(it.slug === "magic" ? T("magicTag") : R[it.slug] ?? it.slug)}</span></li>`;
    }).join("")}</ul>`;
  }

  /** La lista de metales y minerales: de la más épica a la más común, cada una con su color de rareza. */
  oreList() {
    const got = new Map();
    // Una veta (se extrae en la cámara) no se junta con el mismo metal suelto del botín.
    for (const o of this.ores ?? []) { const k = `${o.name}|${o.vein ? 1 : 0}`; got.set(k, { ...o, n: (got.get(k)?.n ?? 0) + 1 }); }
    if (!got.size) return "";
    const R = T("rarities");
    const items = [...got.values()].sort((a, b) => TIERS.indexOf(b.tier) - TIERS.indexOf(a.tier))
      .map((o) => `<li class="ore rarity-${o.tier}"><span class="ore-gem" aria-hidden="true"></span><span class="ore-name">${this.named(o.name)}${o.n > 1 ? ` <span class="stack-count">×${o.n}</span>` : ""}${o.vein ? ` <span class="vein-tag" title="${h(T("veinHint"))}">${h(T("veinTag"))}</span>` : ""}</span><span class="ore-kind">${h(T("oreKind")[o.special ? "special" : o.mineral ? "mineral" : "common"])}</span><span class="ore-tier">${h(R[o.tier])}</span></li>`).join("");
    return `<div class="ore-block"><p class="group-title ore-title">${h(T("oresTitle"))}</p><ul class="ore-list">${items}</ul></div>`;
  }

  /** Lo que sale de una tirada, en nombres: «17 units of bone», «Seide», «Two-handed Axe (steel)», «Adamantium (1d2 units)». */
  goods(c, kidsOf) {
    const d = this.d, t = this.t, v = d.typed[c.key];
    if (v == null) return [];
    const sub = kidsOf(c.key);
    if (!c.table) {
      if (c.chance) return c.chance.passes(v) && !sub.length ? [{ name: short(c.of) }] : sub.flatMap((x) => this.goods(x, kidsOf));
      if (!sub.length) {
        if (c.kind !== "count" && c.kind !== "extra") return [];
        const n = c.formula.total(v), what = noUnits(short(c.of));
        return [{ name: `${n} ${n === 1 ? what.replace(/^units\b/, "unit") : what}`, page: c.page }];
      }
      return sub.flatMap((x) => this.goods(x, kidsOf));
    }
    if (!sub.length) return isRedirect(t.name(c.table, v)) ? [] : [{ name: t.name(c.table, v), page: t.page(c.table, v) }];
    const leaves = [];
    this.quiet(() => this.chain([c], kidsOf, "", leaves, { empty: 0 }));
    if (leaves.length) return leaves.map((l) => ({ ...l, name: String(l.name).split(" · ").pop() }));
    return sub.flatMap((x) => this.goods(x, kidsOf));
  }

  /** Las tarjetas del Myconid Market: una por Myconid, con todo lo que vende (lo de la Tabla C y su baratija). */
  vendorCards(vendors, kidsOf, page) {
    const cards = [...vendors].map(([n, cs]) => {
      const got = new Map();
      cs.flatMap((c) => this.goods(c, kidsOf)).forEach((g) => {
        const { name, magic } = magicOf(g.name);
        got.set(name, { ...g, name, magic, n: (got.get(name)?.n ?? 0) + 1 });
      });
      const items = [...got.values()].map((g) => this.lootItem(g.name, g.n, g.page ? this.page(g.page, {}) : "", "li", g.magic)).join("");
      return `<li class="corpse-card is-vendor"><p class="corpse-title"><span class="corpse-n">${n}</span>Myconid</p><ul class="corpse-items">${items}</ul></li>`;
    }).join("");
    const all = [...vendors.values()].flat();
    // Las tiradas de cada Myconid siguen ahí, escondidas (cada casilla dentro de su madre).
    this.flat = true;
    // Antes de entrar solo se sabe cuántos Myconids hay: su mercancía se ve al empezar la cámara (Giovani, 2026-12-08).
    const list = this.d.locked ? `<ol class="corpse-cards vendor-cards">${cards}</ol>`
      : `<p class="vendor-wait"><span class="vendor-wait-n">${vendors.size}</span><span class="vendor-wait-t">${h(T("vendorsWait"))}</span></p>`;
    try { return `${list}<div class="corpse-rolls" hidden>${this.quiet(() => this.nodes(all, kidsOf, {}).join(""))}</div>`; }
    finally { this.flat = false; }
  }

  /** El equipo de cada cuerpo: una entrada por cadáver o Incursor con sus Supplies y lo que lleva (el metal ya en el nombre). */
  bodies(sub, kidsOf) {
    const d = this.d, own = sub.filter((x) => CORPSE.test(x.key));
    const byBody = new Map();
    for (const x of own) {
      const n = +/\.corpse(\d+)\./.exec(x.key)[1];
      if (!byBody.has(n)) byBody.set(n, { n, supplies: 0, items: new Map(), alive: !!x.alive, fighter: !!x.fighter });
      const g = byBody.get(n);
      if (x.key.endsWith(".supplies")) { const v = d.typed[x.key]; if (v != null) g.supplies += x.formula.total(v); continue; }
      const leaves = [];
      this.quiet(() => this.chain([x], kidsOf, "", leaves, { empty: 0 }));
      leaves.forEach((l) => {
        const { name, magic } = magicOf(l.name);
        g.items.set(name, { ...l, name, magic, n: (g.items.get(name)?.n ?? 0) + 1 });
      });
    }
    return [...byBody.values()];
  }

  /** En La sala, los cadáveres e Incursores sólo dicen cuántos son: su equipo se ve en Extraer, ya jugando. */
  corpses(sub, kidsOf, page) {
    const own = sub.filter((x) => CORPSE.test(x.key)), rest = sub.filter((x) => !CORPSE.test(x.key));
    return `<div class="corpse-rolls" hidden>${this.quiet(() => this.nodes(own, kidsOf, page).join(""))}</div>
      ${this.nodes(rest, kidsOf, page).join("")}`;
  }

  withMetalOf(x, kidsOf) {
    let name = this.t.name(x.table, this.d.typed[x.key]);
    for (let c = kidsOf(x.key).find((y) => y.metal); c; c = kidsOf(c.key).find((y) => y.metal)) {
      const v = this.d.typed[c.key];
      if (v != null) name = withMetal(name, this.t.name(c.table, v));
    }
    return name;
  }

  /** Fuera de las pilas: la pieza en su fila y debajo, en una sola línea, la cadena de su metal. */
  metalRow(first, kidsOf) {
    const steps = [];
    for (let c = first; c; c = kidsOf(c.key).find((x) => x.metal)) steps.push(this.metalStep(c));
    return `<div class="metal-row${this.isNew(first.key)}"><span class="metal-head">${h(T("metalWord"))}</span><span class="derived-die">1d%</span>${steps.join("")}</div>`;
  }

  /** La página sólo si cambia respecto a la línea de arriba. */
  page(p, page) {
    if (!p || p === page.last) return "";
    page.last = p;
    return ` <span class="page">${h(T("page")(p))}</span>`;
  }

  label(c) {
    if (c.kind === "window") return T("window");
    return short(c.of);
  }

  /** La fila como frase: sin el título de la tabla («Tabla 4.7, armaduras» → «armaduras»; «Tabla C» → «objetos de botín»). */
  textLabel(name) {
    const x = String(name).replace(/^(?:Table|Tabla)\s+[\w.]+,\s*/i, "");
    return /^(?:Table|Tabla)\s+C$/i.test(x) ? T("lootRolls") : x;
  }

  /** Lo que salió en una derivada, en corto. */
  answer(c) {
    const t = this.t, v = this.d.typed[c.key];
    if (v == null) return "";
    if (c.chance) return c.chance.passes(v) ? `<span class="derived-yes"><span class="yes-star" aria-hidden="true"></span>${h(T("found"))}</span>` : `<span class="derived-no">${h(T("missed"))}</span>`;
    if (c.table === "3.4") {
      const school = t.name("3.4", v);
      // Giovani, 2026-12-09: en el Sistema de Incursión solo la runa, sin la escuela del libro.
      if (store.get("bs.agnostic", false)) return `<span class="result-name">${h(T("runeOf")(SCHOOL_RUNE[school] ?? school))}</span>`;
      return `<span class="result-name">${h(T("schoolName")(school))}</span>`;
    }
    if (c.table === "3.3") return `<span class="result-name">${this.named(t.name("3.3", v))}</span>`;
    if (c.table) return `<span class="result-name">${h(c.metal ? noUnits(t.name(c.table, v)) : t.name(c.table, v))}</span>`;
    return "";
  }

  input(c, cls = "derived-input", aria = "") {
    const d = this.d;
    const raw = d.buffers[c.key] ?? (d.typed[c.key] != null ? String(d.typed[c.key]) : "");
    const bad = String(raw).trim() !== "" && d.typed[c.key] == null;
    const hidden = c.secret && d.mimicHidden;
    // Las derivadas las tira la web y quedan fijas: se ven como el dado ya tirado, no como casilla.
    // Sólo se ve el resultado: un número final (niveles, cuántos) o, en una tabla o probabilidad, nada aquí (el nombre o «Sale» va al lado).
    if (!c.extraction) {
      const v = d.typed[c.key];
      const tip = v != null ? `${c.chance ? c.chance.label : c.formula.label} → ${v}` : "";
      if (c.table || c.chance) return `<span id="${idOf(c.key)}" class="roll-tip" data-child="${h(c.key)}" title="${h(tip)}" hidden></span>`;
      const shown = v == null ? "—" : hidden ? "•" : cls.includes("dice-cell") ? v : c.formula.total(v);
      return `<span id="${idOf(c.key)}" class="${cls} derived-value is-fixed" data-child="${h(c.key)}" title="${h(tip)}" ${aria}>${h(shown)}</span>`;
    }
    return `<input id="${idOf(c.key)}" class="${cls}${bad ? " is-invalid" : ""}" data-child="${h(c.key)}" type="${hidden ? "password" : "text"}"
      inputmode="numeric" pattern="[0-9]*" autocomplete="off" value="${h(raw)}" placeholder="${h(c.formula.die)}"
      ${bad ? 'aria-invalid="true"' : ""} ${aria}>`;
  }

  derivedRow(c, page) {
    const t = this.t, d = this.d;
    if (c.kind === "inside") return `<p class="fixed-line">${h(c.of)}</p>`;
    if (this.isPunishment(c) && d.typed[c.key] != null) return this.archfiendRow(c);
    // Una tirada que muestra su tarjeta de regla especial («niveles»): aquí sólo queda la casilla, escondida.
    // `hides`: la regla ya dice esa tirada (Giovani, 2026-12-08: «la info de abajo ya se repitió»); se tira al jugar.
    const sp = E.derive(d.rolls, t).rule?.specials ?? [];
    if (sp.some((x) => [x.value ?? []].flat().some((v) => c.key === `chamber.extra.${v}` || c.key.endsWith(`.distinct.${v}`)))
      || sp.some((x) => [x.hides ?? []].flat().some((v) => c.key === `chamber.extra.${v}` || c.key.startsWith(`chamber.extra.${v}.`)))) return `<div class="derived-row is-ruled" hidden>${this.input(c)}</div>`;
    if (c.secret && d.mimicHidden) return "";
    const v = d.typed[c.key];
    // Una tirada extra que no trae a nadie («No additional Inhabitant», Tabla 3.5): no se enseña (Giovani, sala 55).
    if (c.table && v != null && NOTHING.test(t.name(c.table, v))) return `<div class="derived-row is-ruled" hidden>${this.input(c)}</div>`;
    // Si la Tabla 3.5 trae a una sola criatura («Zephyr»), es uno más de la tropa: «Zephyr 1», como en la Tabla D.
    // Lo que se tira al aparecer (bestia, cabezas, fase) va de subtítulo del habitante (troop), no en una fila aparte.
    if (c.creation && v != null) return `<div class="derived-row is-ruled" hidden>${this.input(c)}</div>`;
    if (c.table === "3.5" && v != null && !E.countsOf(t.entry("3.5", v).result).length) {
      return `<div class="derived-row is-ruled" hidden>${this.input(c)}</div>${this.oneRow({ of: t.name("3.5", v) }).replace('<div class="derived-row', `<div data-key="${h(c.key)}" class="derived-row`)}`;
    }
    const raw = d.buffers[c.key] ?? "";
    const bad = String(raw).trim() !== "" && v == null;
    const die = c.chance ? `<span class="chance-seal">${h(c.chance.label.replace(/<$/, ""))}</span>` : "";
    // Las tablas de las condiciones (3.2 nieblas, 3.3 Legendary Raiders, 3.4 escuelas) no llevan «Nota»:
    // la ficha de la condición ya explica cada resultado, y el Legendary Raider abre su ficha.
    const note = c.table && v != null && !COND_TABLES.has(c.table) ? t.noteOf(c.table, v) : null;
    const resultPage = c.table && v != null ? t.page(c.table, v) : null;
    const needed = c.required && v == null;
    const luck = c.chance && v != null ? (c.chance.passes(v) ? " is-found" : " is-missed") : "";
    const beast = this.sectionOf(c) === "inhabitant";
    const name = this.chosenName(c);
    const linked = (beast || c.pick) && !c.split;
    const ctx = c.name ? `<span class="row-context">${h(name)}</span>` : "";
    const pickFor = c.options && d.typed[c.choiceKey] == null ? this.pickRow(c.choiceKey, c.options, c.options.map((o) => T("optionLabel")(o)), T("mmChooses")) : "";
    // Cada pieza elegida al azar es un ítem: «Builder's Tool (Hammer)» con su ficha y rareza, las iguales juntas (×2).
    let tools = "";
    if (c.pick && v != null) {
      const got = new Map();
      for (let i = 1; i <= c.formula.total(v); i++) {
        const k = d.typed[`${c.key}.kind${i}`];
        const item = k ? `${name} (${c.pick[k - 1]})` : name;
        got.set(item, (got.get(item) ?? 0) + 1);
      }
      tools = `<ul class="row-items">${[...got].map(([item, n]) => {
        const r = this.rarityOf(this.lookup(item));
        return `<li class="row-item${r ? ` rarity-${r.slug}` : ""}"${r ? ` title="${h(r.label)}"` : ""}><span class="row-item-n">${n}</span><span class="row-item-name">${this.named(item)}</span></li>`;
      }).join("")}</ul>`;
    }
    const split = c.split && v != null ? this.splitRow(c) : "";
    const extra = pickFor || tools || split ? `<div class="row-extra">${pickFor}${tools}${split}</div>` : "";
    // En Habitantes, una fila que dice cuántos son (sin tabla ni probabilidad) va como lista de tropa.
    const count = beast && !c.table && !c.chance && v != null ? " is-count" : "";
    // Fuera de Habitantes, un número ya tirado se lee como frase: «15 provisiones», «2 Incursores que llegan…».
    // La probabilidad que lo dejó salir (si la hubo) va al final, en pequeño.
    const gate = this.gateFor?.get(c.key);
    const lead = this.leadFor?.get(c.key);
    // Una tabla con su resultado: «Oferta Myconid 3 · no adquirida: Seide».
    if (!beast && c.table && !c.chance && !c.metal && !c.pick && !c.split && !c.options && c.group !== "ultimate" && !c.extraction && v != null) {
      return `<div class="derived-row is-text is-table${this.isNew(c.key)}" data-key="${h(c.key)}">${this.input(c)}
        <p class="derived-text">${lead ? `<span class="text-lead">${h(lead)}:</span> ` : ""}<span class="text-what">${h(this.textLabel(c.name ?? name))}:</span> <span class="text-res">${this.answer(c)}</span>${this.page(resultPage, page)}</p>
        ${note ? `<details class="roll-note"><summary>${h(T("note"))}</summary><p>${h(E.loc(note))}</p></details>` : ""}
      </div>`;
    }
    // Una probabilidad sola («Una unidad de alcohol»): la frase y, al final, si sale o no.
    if (!beast && !c.table && c.chance && c.group !== "ultimate" && !c.extraction && v != null) {
      const ok = c.chance.passes(v);
      return `<div class="derived-row is-text ${ok ? "is-found" : "is-missed"}${this.isNew(c.key)}" data-key="${h(c.key)}">${this.input(c)}
        <p class="derived-text"><span class="text-what">${h(this.textLabel(c.name ?? name))}</span>${this.page(c.page, page)}
        <span class="text-luck">${ok ? `✦ ${h(T("found"))}` : h(T("missed"))}</span> <span class="chance-seal is-small">${h(c.chance.label.replace(/<$/, ""))}</span></p>
      </div>`;
    }
    if (!beast && !c.table && !c.chance && !c.pick && !c.split && !c.options && !c.extraction && v != null) {
      const seal = gate ? ` <span class="chance-seal is-small" title="${h(T("found"))}">${h(gate.chance.label.replace(/<$/, ""))}</span>` : "";
      return `<div class="derived-row is-text${c.required ? " is-required" : " is-optional"}${this.isNew(c.key)}" data-key="${h(c.key)}">
        <p class="derived-text">${lead ? `<span class="text-lead">${h(lead)}:</span> ` : ""}${this.input(c, "derived-input text-n")} <span class="text-what">${h(this.textLabel(c.name ?? name))}</span>${this.page(c.page, page)}${seal}</p>
        ${note ? `<details class="roll-note"><summary>${h(T("note"))}</summary><p>${h(E.loc(note))}</p></details>` : ""}
      </div>`;
    }
    // Ghoul Pack (42-45): son Ghouls, y se suman a los Ghouls de la tirada VI.
    const pack = condTroop(c.key, d.rolls.condition);
    const tr = (count && linked || pack) && !c.options ? this.troop(pack ?? c.name ?? (typeof c.beast === "string" ? c.beast : name), c.from === "inhabitant" && !c.name, condTroopSub(c.key)) : null;
    return `<div class="derived-row${count}${c.required ? " is-required" : " is-optional"}${needed ? " is-needed" : ""}${luck}${c.table ? "" : " is-inline"}${extra ? " has-extra" : ""}${this.isNew(c.key)}" data-key="${h(c.key)}"${tr?.rank != null ? ` data-rank="${tr.rank}"` : ""}>
      <span class="derived-label">${tr ? this.named(tr.link, null, tr.text) : linked ? this.named(!c.options && typeof c.beast === "string" ? c.beast : name, null, c.name ?? name) : `<label for="${idOf(c.key)}">${h(c.name ?? name)}</label>`}${beast ? this.page(tr?.page ?? this.creaturePage(c.of) ?? c.page, {}) : c.pick ? this.page(c.page, {}) : this.page(c.page, page)}${beast && c.from === "inhabitant" ? this.infectTag() : ""}${ctx}</span>
      <span class="derived-die">${die}</span>
      ${this.input(c)}
      <span class="derived-result">${this.answer(c)}${this.page(resultPage, page)}</span>
      ${note ? `<details class="roll-note"><summary>${h(T("note"))}</summary><p>${h(E.loc(note))}</p></details>` : ""}
      ${extra}
    </div>`;
  }

  /** Las repetidas: «+10 tiradas de la Tabla C» en una fila de casillas, con lo que salió debajo. */
  diceRow(items, page, branched = new Set(), kidsOf = null) {
    const t = this.t, d = this.d;
    const first = items[0];
    const title = short(groupTitle(first.of));
    // Los resultados iguales van juntos: «1 · 4 · 6 Water ×3».
    const same = new Map();
    items.forEach((c, i) => {
      const v = d.typed[c.key];
      if (v == null || branched.has(c.key)) return;
      const flat = kidsOf && kidsOf(c.key).length ? this.flatLeaf(c, kidsOf) : null;
      if (flat?.ore && !this.mute) { this.addOre(flat.ore); return; }
      const name = flat?.ore ? t.name(flat.ore.table, d.typed[flat.ore.key]) : flat ? flat.name : t.name(c.table, v);
      if (!same.has(name)) same.set(name, { ns: [], page: flat ? flat.page : t.page(c.table, v), magic: flat ? flat.magic : MAGIC.test(name) });
      same.get(name).ns.push(i + 1);
    });
    const results = [...same].map(([name, { ns, page: p, magic }]) => this.lootItem(name, ns.length, this.page(p, page), "li", magic)).join("");
    // Las tiradas que llevaron a cada pieza (su metal, la tabla mágica…) no se ven: ya van en el nombre. Siguen colgando de su pieza.
    const metals = kidsOf ? items.filter((c) => !branched.has(c.key) && kidsOf(c.key).length && this.flatLeaf(c, kidsOf)).map((c) => `<div class="node" data-node="${h(c.key)}" hidden>${this.quiet(() => this.nodes(kidsOf(c.key), kidsOf, {}).join(""))}</div>`).join("") : "";
    return `<div class="dice-row${items.some((c) => c.required) ? " is-required" : " is-optional"}${this.isNew(first.key)}" data-group="${h(first.key.replace(REPEATED, "$1"))}">
      ${results ? "" : `<p class="derived-label">${h(title)}${this.page(first.page, page)}</p>`}
      <div class="dice-cells">${items.map((c, i) => this.input(c, "dice-cell", `aria-label="${h(title)} ${i + 1}"`)).join("")}</div>
      ${results ? `<ul class="dice-results loot-list">${results}</ul>` : ""}${metals}
    </div>`;
  }

  /** El Castigo de la Decan House (Tabla 3.7): su emblema, el Archfiend, el pecado que castiga y el componente que guarda.
   *  El emblema es un hueco con el número del d12 hasta que haya iconos propios (data-archfiend los identificará). */
  archfiendRow(c) {
    const { v, full, arch, sin, comp, page, serpent, pending } = this.archOf(c);
    // Salió The Serpent Sun: antes de mostrar nada, la pregunta y Sí/No. Sin responder no se avanza.
    if (pending) {
      return `<div class="derived-row archfiend-row is-asking is-needed" data-key="${h(c.key)}">
      <div class="archfiend-card">
        <span class="archfiend-icon" aria-hidden="true"><span>?</span></span>
        <div class="archfiend-body">
          <p class="archfiend-kicker">${h(T("punishmentWord"))} <span class="page">${h(T("page")(page))}</span></p>
          <p class="archfiend-q">${h(T("firstKillQ"))}</p>
          <div class="archfiend-answers">
            <button type="button" class="archfiend-answer" data-action="first-kill" data-v="1" data-key="${h(c.key)}">${h(T("yesWord"))}</button>
            <button type="button" class="archfiend-answer" data-action="first-kill" data-v="0" data-key="${h(c.key)}">${h(T("noWord"))}</button>
          </div>
        </div>
      </div>
      <div hidden>${this.input(c)}</div>
    </div>`;
    }
    const slug = arch.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");
    return `<div class="derived-row archfiend-row${this.isNew(`${c.key}:${v}:${serpent ? 1 : 0}`)}" data-key="${h(c.key)}">
      <div class="archfiend-card">
        <span class="archfiend-icon" data-archfiend="${h(slug)}" aria-hidden="true"><span>${h(serpent ? "?" : ROMAN_ALL(v))}</span></span>
        <div class="archfiend-body">
          <div class="archfiend-top">
            <p class="archfiend-kicker">${h(T("punishmentWord"))} <span class="page">${h(T("page")(page))}</span></p>
            ${this.d.locked ? "" : `<button type="button" class="archfiend-reroll" data-action="arch-reroll" data-key="${h(c.key)}" title="${h(T("rerollPunishment"))}" aria-label="${h(T("rerollPunishment"))}"><span aria-hidden="true">↻</span> ${h(T("rerollShort"))}</button>`}
          </div>
          <p class="archfiend-name">${this.named(full, null, arch)}</p>
          <dl class="archfiend-facts"><dt>${h(T("sinWord"))}</dt><dd>${h(sin)}</dd>${comp ? `<dt>${h(T("component"))}</dt><dd class="archfiend-comp">${this.named(comp)}</dd>` : ""}</dl>
        </div>
      </div>
      <div hidden>${this.input(c)}</div>
    </div>`;
  }

  /** El Castigo de la Decan House (no el token del Myconid Market, que también usa la 3.7). */
  isPunishment(c) { return c.table === "3.7" && this.sectionOf(c) === "inhabitant"; }

  /** El Castigo que salió: el del d12, o The Serpent Sun si entró al sorteo y le tocó. */
  archOf(c) {
    const t = this.t, v = this.d.typed[c.key];
    if (this.d.typed[`${c.key}.serpent`] === 1) return { v, serpent: true, pending: this.d.typed[FIRST_KILL] == null, ...SERPENT };
    const full = t.name("3.7", v);
    const [, arch, sin] = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(full) ?? [null, full, ""];
    const comp = (/component:\s*([^.]+)\./i.exec(t.noteOf("3.7", v)?.en ?? "") ?? [])[1];
    return { v, serpent: false, full, arch, sin, comp, page: t.page("3.7", v) };
  }

  /** Los componentes del Arma Definitiva, juntos al final del Botín. */
  ultimateGroup(items, fixedLines) {
    const reasons = items.filter((c) => c.chance).map((c) => splitContext(c.of)[1]);
    const shared = reasons.length > 1 && reasons.every((x) => x && x === reasons[0]) ? reasons[0] : "";
    const missed = (c) => c.chance && this.d.typed[c.key] != null && !c.chance.passes(this.d.typed[c.key]);
    // Lo que sale es una reliquia: su tarjeta, sin porcentaje ni dado (quedan en el título, al pasar el ratón).
    const row = (c) => {
      const [name, ctx] = splitContext(c.of);
      const v = this.d.typed[c.key];
      const found = c.chance && v != null && c.chance.passes(v);
      const tip = c.chance && v != null ? ` title="${h(`${c.chance.label.replace(/<$/, "")} · d% ${v}`)}"` : "";
      return `<div class="derived-row is-inline ultimate-row${this.isNew(c.key)}${found ? this.isNew(`found:${c.key}`).replace("is-new", "is-revealed") + " is-found" : ""}"${tip}>
        <span class="derived-die"><span class="relic-gem" aria-hidden="true"></span></span>
        <span class="derived-label">${this.named(name)}${ctx && !shared ? `<span class="row-context">${h(ctx)}</span>` : ""}</span>
        ${this.input(c)}
        <span class="derived-result">${c.chance ? "" : this.answer(c)}</span>
      </div>`;
    };
    const miss = (c) => `<span class="ultimate-miss">${this.named(splitContext(c.of)[0])}${this.input(c)}</span>`;
    // «X.chance» es la tirada de si sale; «X», cuánto sale: va debajo de la suya.
    const gated = new Set(items.filter((c) => items.some((g) => g.key === `${c.key}.chance`)).map((c) => c.key));
    const heads = items.filter((c) => !gated.has(c.key));
    const amountOf = (c) => (c.key.endsWith(".chance") ? items.find((x) => `${x.key}.chance` === c.key) : null);
    const wrap = (c, inner) => { const a = amountOf(c); return a ? `<div class="node" data-node="${h(c.key)}">${inner}<div class="derived">${row(a)}</div></div>` : inner; };
    const cards = heads.filter((c) => !missed(c)).map((c) => wrap(c, row(c))).join("");
    const lost = heads.filter(missed).map((c) => (amountOf(c) ? `<span class="node" data-node="${h(c.key)}">${miss(c)}<span hidden>${this.input(amountOf(c))}</span></span>` : miss(c))).join("");
    // Los que están seguro (sin tirada): reliquias halladas también, con quién las guarda debajo.
    const sure = fixedLines.map((e) => {
      const of = typeof e.of === "string" ? e.of : E.loc(e.of);
      const [name, ctx] = e.ctx ? [of, e.ctx] : splitContext(of);
      return `<div class="derived-row is-inline ultimate-row is-found is-sure${this.isNew("dm:" + name)}" title="${h(T("sure"))}">
        <span class="derived-die"><span class="relic-gem" aria-hidden="true"></span></span>
        <span class="derived-label">${this.named(name)}${ctx ? `<span class="row-context">${h(ctx.charAt(0).toUpperCase() + ctx.slice(1))}</span>` : ""}</span>
      </div>`;
    }).join("");
    const all = sure + cards;
    const fixed = "";
    return `<div class="ultimate-group${all ? "" : " is-empty"}"><p class="group-title"><span class="relic-mark" aria-hidden="true"></span>${h(T("ultimate"))}${shared ? ` <span class="group-hint">${h(shared.charAt(0).toUpperCase() + shared.slice(1))}</span>` : ""}</p>${all ? `<div class="ultimate-cards">${all}</div>` : ""}${lost ? `<p class="ultimate-lost"><span class="ultimate-lost-label">${h(T("notFound"))}</span>${lost}</p>` : ""}${fixed}</div>`;
  }

  /** Dentro de la cámara: la barra de la ronda arriba y tres pestañas. «La sala» dice lo que hay,
   *  «Extraer» anota lo que se saca jugando, y «Terminar» cierra la partida y da el registro. */
  playing(der, sections, ids) {
    const d = this.d;
    const pending = this.extractable().length + E.live(d.rolls, der).filter((x) => !(x.key === WILD_KEY)).length;
    const groups = this.manifest(der, ids);
    // Lo que deja cada enemigo al morir no es botín de la sala (Giovani, 2026-12-08): va en su tarjeta del Bestiario y en su ficha.
    const drops = this.dropsOf(der, this.beastList(groups));
    // Ítems y Bestiario sólo si hay botín o criaturas. Las fichas con stats llegan después.
    const items = groups.filter((g) => g.id === "loot").flatMap((g) => g.items).filter((it) => it.kind !== "head" || !groups.find((g) => g.id === "loot").items.some((x) => x.kind !== "head"));
    const beasts = this.beastList(groups);
    const tabs = [["room", T("tabRoom"), ""], items.length && ["items", T("tabItems"), String(items.length)], beasts.length && ["beasts", T("tabBeasts"), String(beasts.length)],
      ["extract", T("tabExtract"), pending ? String(pending) : ""], ["end", T("tabEnd"), ""]].filter(Boolean);
    const tab = tabs.some(([k]) => k === d.tab) ? d.tab : "room";
    const body = tab === "extract" ? this.extractTab(der, items.filter((it) => it.qty === "DM")) : tab === "end" ? this.endTab(beasts)
      : tab === "items" ? this.listTab(items, "items") : tab === "beasts" ? this.beastTab(beasts, drops) : this.roomTab(der, sections, ids, groups);
    return `${this.roundBar(der)}
      <nav class="play-tabs" role="tablist" aria-label="${h(T("inChamber"))}">
        ${tabs.map(([k, label, badge]) => `<button type="button" role="tab" class="play-tab" data-action="tab" data-tab="${k}" aria-selected="${k === tab}" id="tab-${k}">${h(label)}${badge ? ` <span class="tab-badge">${h(badge)}</span>` : ""}</button>`).join("")}
      </nav>
      <section class="play-panel tab-${tab}${this.isNew("tab:" + tab)}" role="tabpanel" aria-labelledby="tab-${tab}">${body}</section>`;
  }

  /** La puerta: abierta, cerrada o sin cuenta, y en cuántas rondas cambia. */
  door(der) {
    const d = this.d, r = d.rolls;
    const trigger = E.entryTrigger(r.chamber);
    if (der.sealed) return { text: T("sealed"), state: "closed" };
    if (der.open) return { text: T("noCountdown"), state: "open" };
    if (E.BONFIRES.has(r.chamber) && d.typed[E.DOORS] != null) return d.typed[E.DOORS] === 1 ? { text: T("opened"), state: "open" } : { text: T("closed"), state: "closed" };
    if (der.timer != null && d.typed[E.WINDOW_KEY] != null) {
      const dr = E.door(d.round, der.timer, E.WINDOW.total(d.typed[E.WINDOW_KEY]));
      const open = dr.open && !(trigger && d.typed[E.ENTRY] !== 1);
      return { text: open ? T("doorOpen")(dr.rounds) : T("doorClosed")(dr.rounds), state: open ? "open" : "closed", left: dr.rounds };
    }
    return null;
  }

  /** La barra fija de la ronda: el número grande entre sus dos botones y, al lado, la puerta y el reloj. */
  roundBar(der) {
    const d = this.d, r = d.rolls;
    const trigger = E.entryTrigger(r.chamber);
    const manual = E.BONFIRES.has(r.chamber);
    const door = this.door(der);
    const meta = [der.timer != null && !der.sealed && !der.open ? T("rounds")(der.timer) : null, der.entries != null ? T("entriesN")(der.entries) : null].filter(Boolean);
    return `<div class="round-bar">
      <div class="round-counter">
        <button type="button" class="round-btn" data-action="round-" aria-label="${h(T("prevRound"))}" ${d.round <= 0 ? "disabled" : ""}>−</button>
        <p class="round-read"><span class="round-label">${h(T("round"))}</span><strong class="round-value${this.isNew("round:" + d.round)}" aria-live="polite">${d.round}</strong></p>
        <button type="button" class="round-btn is-next" data-action="round+" aria-label="${h(T("nextRound"))}">+</button>
      </div>
      <div class="round-info">
        ${door ? `<p class="door-status is-${door.state}" role="status"><span class="door-dot" aria-hidden="true"></span>${h(door.text)}</p>` : ""}
        ${meta.length ? `<p class="round-meta">${h(meta.join(" · "))}</p>` : ""}
        ${trigger ? `<label class="gate-check"><input type="checkbox" data-flag="${E.ENTRY}" ${d.typed[E.ENTRY] === 1 ? "checked" : ""}> ${h(trigger === "first-death" ? T("gateDeath") : T("gateFire"))}</label>` : ""}
        ${manual ? `<div class="bonfire-doors"><button type="button" data-action="doors-open">${h(T("open"))}</button><button type="button" data-action="doors-close">${h(T("close"))}</button></div>` : ""}
      </div>
    </div>`;
  }

  /** «La sala»: lo que hay, en fichas por tirada. Las tiradas completas quedan plegadas debajo. */
  roomTab(der, sections, ids, groups) {
    const d = this.d, r = d.rolls, t = this.t;
    const qty = (it) => (it.qty === "DM" ? DM_BOX() : it.qty != null ? `<span class="m-qty">${h(it.qty)}</span>` : "");
    const cards = groups.map((g) => `<div class="m-card m-${g.id}">
      <h3 class="m-title"><span class="roll-n">${ROMAN[ids.indexOf(g.id)] ?? ""}</span>${h(g.title)}</h3>
      <ul class="m-list">${g.items.map((it) => `<li class="m-item${it.kind ? ` is-${it.kind}` : ""}"><span class="m-name">${it.kind === "relic" ? `<span class="yes-star" aria-hidden="true"></span>` : ""}${this.named(it.name, it.beastId)}${it.page ? ` <span class="page">${h(T("page")(it.page))}</span>` : ""}${it.sub ? `<span class="m-sub">${h(it.sub)}</span>` : ""}${it.kind === "drop" ? `<span class="m-drop">${this.dropWhat(it)}</span>` : ""}</span>${it.kind === "drop" && it.qty != null ? `<span class="m-qty is-each" title="${h(T("perKillHint"))}">×${h(it.qty)}</span>` : qty(it)}</li>`).join("")}</ul>${g.id === "condition" ? this.condInPlay(der) : ""}
    </div>`).join("");
    return `${this.chamberRules(der)}${E.circle(r, t) ? `<p class="circle-note">${h(T("circle"))}</p>` : ""}
      ${r.condition >= 60 && r.condition <= 64 && !der.conditionExcluded ? this.torcherCards() : ""}
      <div class="manifest">${cards || `<p class="empty">${h(T("nothingHere"))}</p>`}</div>`;
  }

  /** «Ítems» o «Bestiario»: una ficha por cosa, con su página y cuántas hay. Aquí irán sus stats. */
  /** «Bestiario»: cada enemigo con su cantidad en grande y su cuenta de eliminados. Aquí irán sus stats. */
  beastTab(list, drops = []) {
    const kills = this.d.kills ?? {};
    return `<ul class="beast-grid">${list.map((it, i) => {
      const n = typeof it.qty === "number" ? it.qty : null;
      const k = kills[it.name] ?? 0;
      const cleared = n != null && k >= n;
      const e = this.lookup(it.name, it.beastId)?.entry;
      const sg = e?.stats?.suggest;
      const sm = e?.type === "creature" ? this.beastSummary(this.suggestedStats(e)) : null;
      const made = this.creationOf(it.name);
      const drop = drops.find((x) => x.name === it.name || x.who?.includes(it.name));
      return `<li class="beast${cleared ? " is-cleared" : ""}${sm ? "" : " is-plain"}" style="--i:${i}">
        ${sm ? (sg ? this.threatFlex(e.name, sm.step, sg.base, true) : this.threatSeal(sm.step, true)) : ""}
        <div class="beast-id">
          <p class="beast-name">${this.named(it.name, it.beastId)}${it.page ? ` <span class="page">${h(T("page")(it.page))}</span>` : ""}</p>
          ${sg ? `<p class="beast-kind">${h(this.beastEs(sg["S&T"]))} · <span class="beast-suggested">${h(T("beast").suggestedTag)}</span></p>`
            : e?.stats?.["S&T"] ? `<p class="beast-kind">${h(this.beastEs(e.stats["S&T"]))}</p>` : ""}
          ${e?.stats?.nostats && !sg ? `<p class="beast-kind">${e.family ? `${h(familyName(e.family, lang() === "es"))} · ` : ""}${h(T("beast").nostatsShort)}</p>` : ""}
          ${it.notes?.length ? `<p class="beast-note">${it.notes.map(h).join(" · ")}</p>` : ""}
          ${drop ? `<p class="beast-drop${drop.parts ? " is-parts" : ""}"${drop.text ? ` title="${h(drop.text)}"` : ""}><span class="beast-drop-lab">${h(T("beast").loot)}</span> ${this.dropWhat(drop)}</p>` : ""}
        </div>
        ${sm ? `<div class="beast-stones">${this.beastStones(sm)}</div>` : ""}
        ${made ? `<div class="beast-made">${made}</div>` : ""}
        <p class="beast-count">${n != null ? `<span class="beast-left${this.isNew(`left:${it.name}:${n - k}`)}">${Math.max(0, n - k)}</span><span class="beast-of">/ ${n}</span>` : DM_BOX()}</p>
        <p class="beast-pips" aria-hidden="true">${n != null && n <= 30 ? Array.from({ length: n }, (_, j) => `<span class="pip${j < k ? " is-dead" : ""}"></span>`).join("") : ""}</p>
        <div class="kill-counter">
          <button type="button" class="round-btn" data-action="kill-" data-name="${h(it.name)}" aria-label="−1" ${k <= 0 ? "disabled" : ""}>−</button>
          <p class="kill-read" title="${h(T("killed"))}"><strong class="kill-n">${k}</strong> <span class="kill-word">${h(T("killed"))}</span></p>
          <button type="button" class="round-btn is-next" data-action="kill+" data-name="${h(it.name)}" aria-label="+1" ${cleared ? "disabled" : ""}>+</button>
        </div>
      </li>`;
    }).join("")}</ul>`;
  }

  listTab(list, kind) {
    const qty = (it) => (it.qty === "DM" ? DM_BOX() : it.qty != null ? `<span class="m-qty">${h(it.qty)}</span>` : "");
    return `<ul class="entity-grid is-${kind}">${list.map((it, i) => {
      const r = it.kind === "drop" ? null : this.rarityOf(this.lookup(it.name));
      return `<li class="entity${it.kind ? ` is-${it.kind}` : ""}${r ? ` rarity-${r.slug}` : ""}" style="--i:${i}">
      <span class="entity-mark" aria-hidden="true"></span>${r ? `<span class="rarity-label">${h(r.label)}</span>` : ""}
      <p class="entity-name">${this.named(it.name, it.beastId)}</p>
      ${it.kind === "drop" ? `<p class="entity-kind">${h(T("lootKind").perkill)}</p><p class="entity-drop">${this.dropWhat(it)}</p>` : ""}
      ${it.page ? `<p class="page">${h(T("page")(it.page))}</p>` : ""}
      ${it.kind === "drop" ? (it.qty != null ? `<span class="m-qty is-each">×${h(it.qty)}</span>` : "") : qty(it)}
    </li>`;
    }).join("")}</ul>`;
  }

  /** Los enemigos de la cámara: los que trae la propia cámara juntos por criatura, y los de Habitantes y Mímicos. */
  beastList(groups) {
    // Los enemigos de la cámara van juntos por criatura: «Hydras» con «3 cerca de la entrada» debajo.
    const byBeast = new Map();
    for (const it of groups.filter((g) => g.id === "chamber").flatMap((g) => g.items).filter((x) => x.beast)) {
      const words = it.name.split(/\s+/);
      const head = words.slice(0, it.beast.words).join(" ");
      const rest = words.slice(it.beast.words).join(" ");
      const b = byBeast.get(it.beast.id);
      if (!b) byBeast.set(it.beast.id, { name: head, page: it.page, qty: it.qty, notes: [], beastId: it.beast.id });
      else b.notes.push(`${it.qty} ${rest}`);
    }
    return [...byBeast.values(),
      ...groups.filter((g) => g.id === "inhabitant" || g.id === "mimic").flatMap((g) => g.items).filter((it) => it.kind !== "head")];
  }

  /** Lo que deja cada enemigo al morir, una fila por enemigo: las piezas que fija la cámara («Por cada Skeleton derrotado»)
   *  o, si no, lo que dice su ficha del bestiario (L&Y, suya y de su familia). Los Incursores van aparte, en Extraer. */
  dropsOf(der, beasts) {
    const out = [], covered = new Set();
    if (this.d.rolls.chamber != null) {
      for (const e of E.fixedExtras(der.rule).filter((x) => x.perKill)) {
        const n = this.countOf(e.perKill, e.part);
        if (n === 0) continue;
        const who = [].concat(e.beast ?? []);
        who.forEach((b) => covered.add(b));
        out.push({ name: who[0] ?? E.loc(e.of), who, qty: n, kind: "drop", parts: e.items, optional: e.optional ?? [] });
      }
    }
    for (const b of beasts) {
      if (covered.has(b.name) || out.some((x) => x.name === b.name)) continue;
      const e = this.lookup(b.name, b.beastId)?.entry;
      if (e?.type !== "creature" || /raider/i.test(`${e.family ?? ""} ${e.name}`)) continue;
      const fam = e.family && e.family !== e.name && !e.stats?.lootOwn ? this.lookup(e.family)?.entry : null;
      const texts = [e.stats?.["L&Y"], fam?.stats?.["L&Y"]].filter((x) => x && !/^none\.?$/i.test(String(x).trim()));
      if (!texts.length) continue;
      out.push({ name: b.name, beastId: b.beastId, qty: typeof b.qty === "number" ? b.qty : null, kind: "drop", text: [...new Set(texts)].map((x) => this.beastEs(x)).join(" ") });
    }
    return out;
  }

  /** Una fila de «lo que deja»: el enemigo (abre su ficha), cuántos hay y, debajo, lo que deja cada uno. */
  dropWhat(it) {
    const opt = (x) => it.optional?.includes(x);
    const parts = it.parts && [...it.parts.filter((x) => !opt(x)), ...it.parts.filter(opt)];
    return parts ? parts.map((x) => `<span class="drop-part${opt(x) ? " is-optional" : ""}">${this.named(x)}${opt(x) ? ` <i class="drop-opt">${h(T("ifTaken"))}</i>` : ""}</span>`).join("") : h(it.text);
  }

  /** Lo que hay en la cámara, por tirada: el resultado y, debajo, cada cosa que salió con su cantidad.
   *  Sólo las hojas del árbol (lo que de verdad hay), y lo igual junto: «Iron ×5». */
  manifest(der, ids) {
    const d = this.d, t = this.t, r = d.rolls, typed = d.typed;
    // El equipo de cadáveres e Incursores no es botín de la sala: se ve y se saca en Extraer.
    // Lo que ya dice una regla de «Lo que sabe el Máster» (su número o su probabilidad) no se repite aquí.
    const sp = der.rule?.specials ?? [];
    const ruled = (c) => sp.some((x) => [x.value ?? []].flat().some((v) => c.key === `chamber.extra.${v}` || c.key.endsWith(`.distinct.${v}`))
      || [x.hides ?? []].flat().some((v) => c.key === `chamber.extra.${v}` || c.key.startsWith(`chamber.extra.${v}.`)));
    const kids = this.children().filter((c) => !c.extraction && !(c.secret && d.mimicHidden) && !CORPSE.test(c.key) && !ruled(c));
    const keys = Object.keys(typed);
    const out = [];
    for (const id of ids) {
      if (id === "timer" || id === "entries") continue;
      const skip = r.chamber != null && E.skipped(id, r, t);
      // Una tirada anulada o sin tirar sigue contando si la cámara le añade algo (el Castigo de la Decan House).
      const added = kids.some((c) => this.sectionOf(c) === id && c.kind !== "inside" && typed[c.key] != null);
      if ((skip || r[id] == null) && !added) continue;
      const items = [];
      const add = (it) => {
        const same = items.find((x) => x.name === it.name && x.page === it.page && x.kind === it.kind && (x.qty == null || typeof x.qty === "number") && (it.qty == null || typeof it.qty === "number"));
        if (same && it.stack) { same.qty = (same.qty ?? 1) + (it.qty ?? 1); return; }
        items.push(it);
      };
      // El resultado de la tirada, si dice algo por sí mismo.
      if (id === "condition" && !der.conditionExcluded) {
        const c = der.rule?.fixedCondition ?? r.condition;
        if (!/^no condition$/i.test(t.name("B", c))) {
          const by = / by ([^()]+)$/.exec(t.name("B", c))?.[1];
          items.push({ name: by ? t.name("B", c).replace(/\s+by\s+[^()]+$/, "") : t.name("B", c), page: t.page("B", c), kind: "head", sub: by ? T("byAuthor")(by) : null });
        }
      }
      if (id === "mimic") {
        if (d.mimicHidden) continue;
        if (E.mimicKind(r.mimic) === "none") continue;
      }
      for (const e of this.fixedLinesOf(id, der, skip)) {
        const name = (e.name ?? (e.kind === "ultimate" && typeof e.of !== "string" ? splitContext(E.loc(e.of))[0] : typeof e.of === "string" ? e.of : E.loc(e.of))).replace(/^./, (m) => m.toUpperCase());
        // Lo que deja cada enemigo va en una fila por enemigo (dropsOf), no pieza por pieza.
        if (e.perKill) continue;
        if (e.kind === "one" && e.arrives) items.push({ name: troopLabel(name), page: this.creaturePage(e.of), qty: e.arrives.die, kind: "sure" });
        else if (e.kind === "one") items.push({ name, page: this.creaturePage(e.of) ?? e.page, qty: e.n ?? 1, stack: true });
        else if (e.kind === "dm" || ["loot", "exclusiveLoot", "ultimate"].includes(e.kind) && !NOT_AMOUNTS.test(name)) items.push({ name, page: e.page, qty: "DM", kind: "sure" });
        else items.push({ name });
      }
      const lootDm = id === "loot" && !kids.some((c) => c.from === "loot") && !NOT_AMOUNTS.test(t.name("C", r.loot));
      if (lootDm) items.push({ name: t.name("C", r.loot), page: t.page("C", r.loot), qty: "DM", kind: "sure" });
      for (const c of kids.filter((x) => this.sectionOf(x) === id && x.kind !== "inside")) {
        const v = typed[c.key];
        if (v == null) continue;
        // Las tiradas al aparecer (cabezas, fase, qué bestia) van en la tarjeta del enemigo, no como enemigo aparte.
        if (c.creation) continue;
        // Una hoja: nada con valor cuelga de ella (la puerta «X.chance» de «X» no cuenta como hija).
        const hasKids = keys.some((k) => k !== c.key && k.startsWith(c.key + ".") && !k.endsWith(".chance") && kids.some((x) => x.key === k));
        // El segundo encuentro / el habitante de Torcher: los que vienen sin dado («Black Pawn») cuentan como 1.
        if (c.table === "D" && id === "inhabitant") { soloOf(t.name("D", v)).forEach((x) => add({ name: x, page: this.creaturePage(x), qty: 1, stack: true })); continue; }
        if (hasKids) continue;
        if (c.chance) {
          const amount = c.key.endsWith(".chance") && kids.some((x) => x.key === c.key.replace(/\.chance$/, ""));
          if (c.chance.passes(v) && !amount) items.push({ name: (c.group === "ultimate" ? splitContext(c.of)[0] : short(c.of)), kind: c.group === "ultimate" ? "relic" : "found" });
          continue;
        }
        if (c.table) {
          // La escuela anulada como se lee en el sistema (runa en Incursión, escuela en D&D/Pathfinder).
          if (c.table === "3.4") {
            const school = t.name("3.4", v);
            items.push({ name: store.get("bs.agnostic", false) ? T("runeOf")(SCHOOL_RUNE[school] ?? school) : T("schoolName")(school), page: t.page("3.4", v) });
            continue;
          }
          if (c.metal) {
            // La hoja es el metal: cuenta como el arma con su metal, con la página del arma.
            let k = c.key;
            while (k.endsWith(".detail") && kids.find((x) => x.key === k)?.metal) k = k.slice(0, -7);
            const g = kids.find((x) => x.key === k);
            if (g && typed[k] != null) { add({ name: withMetal(t.name(g.table, typed[k]), t.name(c.table, v)), page: t.page(g.table, typed[k]), stack: true, magic: this.magicPath(g) }); continue; }
          }
          const name = c.table === "3.7" && this.isPunishment(c) ? this.archOf(c).full : t.name(c.table, v);
          // Un Castigo (Tabla 3.7) es una criatura: cuenta como 1, no «DM».
          if (!NOT_AMOUNTS.test(name) && !NOTHING.test(name)) add({ name, page: t.page(c.table, v), stack: true, table: c.table, magic: this.magicPath(c), ...(c.table === "3.7" || c.table === "3.5" ? { qty: 1 } : {}) });
          continue;
        }
        const relic = c.group === "ultimate";
        const pack = condTroop(c.key, r.condition);
        const label = relic ? splitContext(c.of)[0] : c.levels ? c.beast ?? c.base : pack ?? this.chosenName(c);
        // Undead: Skeletons, Giant Skeletons y Vampires, cada uno con su ficha en el Bestiario.
        if (c.split) {
          const sp = this.splitOf(c), S = c.split;
          [[S.main, sp.main - sp.giant], [S.giant, sp.giant], [S.extra, sp.extra]].filter(([, q]) => q > 0)
            .forEach(([name, q]) => add({ name, page: this.creaturePage(name), qty: q, stack: true }));
          continue;
        }
        // Builder's Tools: una por pieza, con el tipo que eligió el Máster («Builder's Tool (Pick)»).
        if (c.pick) {
          for (let i = 1; i <= c.formula.total(v); i++) {
            const k = typed[`${c.key}.kind${i}`];
            add({ name: k ? `${label} (${c.pick[k - 1]})` : label, page: c.page, qty: 1, stack: true });
          }
          continue;
        }
        // Habitantes con nombre y lugar («Hydras» en la cámara / cerca de la entrada): una sola criatura con su ficha,
        // la suma de todos y, debajo, cuántos hay en cada lugar.
        if (id === "inhabitant" && c.name && c.beast && c.name !== label) {
          const q = c.formula.total(v);
          if (!(q > 0)) continue;
          const where = `${q} ${label.charAt(0).toLowerCase()}${label.slice(1)}`;
          const prev = items.find((x) => x.name === c.name && x.notes);
          if (prev) { prev.qty += q; prev.notes.push(where); }
          else items.push({ name: c.name, beastId: c.beast, page: c.page ?? this.creaturePage(c.name), qty: q, notes: [where] });
          continue;
        }
        // Enemigos que trae la propia cámara («Hydras en la cámara»): van también al Bestiario con su ficha.
        const beast = id === "chamber" ? this.beastIn(c.of) : null;
        // «1d8+1 Beasts»: la Tabla 5.1 dice cuál («9 Giant Elk»).
        const which = id === "inhabitant" && /^beasts?$/i.test(String(label).trim()) && typed["inhabitant.beast"] != null ? t.name("5.1", typed["inhabitant.beast"]) : null;
        const psub = condTroopSub(c.key);
        add({ name: which ?? (psub ? `${label} (${psub})` : label), ...(psub ? { fixedName: true } : {}), page: which ? this.creaturePage(which) ?? t.page("5.1", typed["inhabitant.beast"]) : pack ? this.creaturePage(pack) ?? c.page : id === "inhabitant" ? this.creaturePage(c.of) ?? c.page : beast?.page ?? null, qty: c.formula.total(v), kind: relic ? "relic" : null, stack: !!c.levels,
          beast: beast ? { id: beast.name, words: beast.name.trim().split(/\s+/).length } : null });
      }
      if (!items.length && id === "inhabitant" && typed["inhabitant.beast"] != null) {
        const which = t.name("5.1", typed["inhabitant.beast"]);
        items.push({ name: which, page: this.creaturePage(which) ?? t.page("5.1", typed["inhabitant.beast"]), qty: 1 });
      }
      if (!items.length && (id === "loot" || id === "inhabitant") && r[id] != null) {
        const tb = id === "loot" ? "C" : "D";
        items.push({ name: t.name(tb, r[id]), page: t.page(tb, r[id]), kind: "head" });
      }
      // Habitantes siempre en singular, con la cantidad (Giovani, 2026-12-09).
      if (id === "inhabitant") for (const it of items) {
        if (!it.fixedName) it.name = it.kind === "head" ? sameName(it.name) : troopLabel(it.name);
      }
      // El mismo habitante de dos tiradas (la VI y la Tabla 3.5 de la cámara) va en una fila, con la cantidad sumada.
      if (id === "inhabitant") for (let i = items.length - 1; i > 0; i--) {
        const it = items[i], prev = items.slice(0, i).find((x) => x.name === it.name && typeof x.qty === "number" && !x.beastId && !x.notes);
        if (prev && typeof it.qty === "number" && !it.beastId && !it.notes) { prev.qty += it.qty; items.splice(i, 1); }
      }
      if (items.length) out.push({ id, title: T(`roll_${id}`), items: id === "inhabitant" ? byBook(items, (it) => it.name) : items });
    }
    return out;
  }

  /** Las vetas que faltan por sacar: su cantidad se tira sólo cuando la extracción sale bien, ya dentro. */
  extractable() { return this.children().filter((c) => c.extraction && this.d.typed[c.key] == null); }

  /** «Extraer»: las vetas iguales juntas en una fila («Extraer Flint ×3» con sus casillas), lo que puede pasar jugando,
   *  y debajo lo ya anotado, ronda a ronda. */
  extractTab(der, dm = []) {
    const d = this.d;
    // Lo que va a criterio del Máster (agua abundante, Forest…): se anotan las unidades que se sacan, tantas veces como haga falta.
    const dmRows = dm.map((it) => {
      const key = `dm.${it.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
      const raw = d.liveBuffers[key]?.total ?? "";
      const bad = String(raw).trim() !== "" && !(/^\d+$/.test(String(raw).trim()) && +raw > 0);
      return `<div class="live-row extract-row is-dm">
        <p class="live-label"><span class="live-name">${h(T("extract")(esName(it.name)))}</span>${it.page ? ` <span class="page">${h(T("page")(it.page))}</span>` : ""}</p>
        <div class="live-inputs"><input id="${idOf(key)}-x" class="dice-cell${bad ? " is-invalid" : ""}" data-live="${h(key)}" data-part="total" data-name="${h(it.name)}" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" value="${h(raw)}" placeholder="${h(T("units"))}" aria-label="${h(T("units"))}"><button type="button" class="record-btn" data-action="extract-dm" data-sign="1" data-key="${h(key)}" data-name="${h(it.name)}">+ ${h(T("record"))}</button></div>
      </div>`;
    }).join("");
    // Lo que deja cada enemigo derrotado: se anota de golpe por los que ya cayeron en el Bestiario.
    const perKill = E.fixedExtras(der.rule).filter((e) => e.perKill).map((e) => {
      const key = `perkill.${e.perKill}`;
      const killed = [].concat(e.beast).reduce((a, b) => a + ((d.kills ?? {})[b] ?? 0), 0);
      const done = d.live.filter((x) => x.key === key).reduce((a, x) => a + (x.n ?? 0), 0);
      const left = Math.max(0, killed - done);
      const who = [].concat(e.beast)[0], opt = e.optional ?? [], must = e.items.filter((x) => !opt.includes(x));
      // Lo opcional (el Ataúd) se anota aparte, solo si se lo llevan.
      const optBtns = opt.map((x) => {
        const k = `${key}.opt.${x}`;
        const l = Math.max(0, killed - d.live.filter((y) => y.key === k).reduce((a, y) => a + (y.n ?? 0), 0));
        return `<button type="button" class="record-btn is-optional" data-action="perkill" data-key="${h(k)}" data-n="${l}" data-items="${h(x)}" data-who="${h(who)}" ${l ? "" : "disabled"}>+ ${h(esName(x))}${l ? ` ×${l}` : ""}</button>`;
      }).join("");
      return `<div class="live-row extract-row perkill-extract">
        <p class="live-label"><span class="live-name">${h(E.loc(e.of))}</span> <span class="perkill-list">${h(must.map(esName).join(" · "))}${opt.length ? ` <i class="drop-opt">· ${h(opt.map(esName).join(" · "))} ${h(T("ifTaken"))}</i>` : ""}</span></p>
        <div class="live-inputs"><span class="perkill-state">${h(T("perKillState")(killed, left))}</span><button type="button" class="record-btn" data-action="perkill" data-key="${h(key)}" data-n="${left}" data-items="${h(must.join("|"))}" data-who="${h(who)}" ${left ? "" : "disabled"}>+ ${h(T("record"))}${left ? ` ×${left}` : ""}</button>${optBtns}</div>
      </div>`;
    }).join("");
    const groups = new Map();
    for (const c of this.extractable()) {
      const k = `${c.of}|${c.page}|${c.formula.label}`;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(c);
    }
    const rows = [...groups.values()].map((cs) => {
      const c = cs[0];
      const cells = cs.map((x, i) => {
        const raw = d.liveBuffers[x.key]?.total ?? "";
        const n = E.typedValue(raw, x.formula.die);
        const bad = String(raw).trim() !== "" && (n == null || n < x.formula.min || n > x.formula.max);
        return `<input id="${idOf(x.key)}-x" class="dice-cell${bad ? " is-invalid" : ""}" data-live="${h(x.key)}" data-part="total" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" value="${h(raw)}" placeholder="${h(x.formula.label)}" aria-label="${h(T("extract")(x.of))} ${i + 1}">`;
      }).join("");
      return `<div class="live-row extract-row">
        <p class="live-label"><span class="live-name">${h(T("extract")(esName(c.of)))}</span>${cs.length > 1 ? ` <span class="stack-count">×${cs.length}</span>` : ""}${c.page ? ` <span class="page">${h(T("page")(c.page))}</span>` : ""}</p>
        <div class="live-inputs">${cells}<button type="button" class="record-btn" data-action="extract" data-keys="${h(cs.map((x) => x.key).join(","))}">${h(T("record"))}</button></div>
      </div>`;
    }).join("");
    const live = E.live(d.rolls, der).filter((x) => !(x.key === WILD_KEY)).map((x) => this.liveRow(x)).join("");
    const bodies = this.bodyCards();
    // Lo que llevan: el total de cada cosa sacada, y «Quitar» por si la pierden (equipo perdido, robo…).
    const have = this.inventory();
    const bag = [...have].filter(([, n]) => n > 0).map(([name, n]) => {
      const key = `lose.${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
      const raw = d.liveBuffers[key]?.total ?? "";
      return `<div class="live-row bag-row">
        <p class="live-label"><span class="live-name">${h(esName(name))}</span> <span class="m-qty">${n}</span></p>
        <div class="live-inputs"><input id="${idOf(key)}-x" class="dice-cell" data-live="${h(key)}" data-part="total" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" value="${h(raw)}" placeholder="${h(T("units"))}" aria-label="${h(T("removeWhat")(name))}"><button type="button" class="record-btn is-minus" data-action="lose" data-key="${h(key)}" data-name="${h(name)}">− ${h(T("remove"))}</button></div>
      </div>`;
    }).join("");
    const carried = bag ? `<h3 class="tab-sub">${h(T("carried"))}</h3><div class="live-list">${bag}</div>` : "";
    const events = d.live.length ? `<h3 class="tab-sub">${h(T("recorded"))}</h3><ol class="events">${d.live.map((e, i) => `<li class="${this.isNew(`ev:${i}:${e.text}`).trim()}"><button type="button" class="icon-btn event-undo" data-action="undo-live" data-i="${i}" aria-label="${h(T("undo"))}" title="${h(T("undo"))}">${ICON.close}</button><span class="event-round">${h(T("roundShort"))}${e.round}</span> <span class="event-text">${h(e.text)}</span>${e.page ? ` <span class="page">${h(T("page")(e.page))}</span>` : ""}${e.note ? `<details class="roll-note"><summary>${h(T("note"))}</summary><p>${h(E.loc(e.note))}</p></details>` : ""}</li>`).reverse().join("")}</ol>` : "";
    return `${perKill || dmRows || rows || live ? `<div class="live-list">${perKill}${dmRows}${rows}${live}</div>` : bodies ? "" : `<p class="empty">${h(T("nothingToExtract"))}</p>`}${bodies}${carried}${events}`;
  }

  /** Extraer: cada cadáver o Incursor con su equipo. Se toca lo que se llevan y queda anotado (se deshace abajo).
   *  Los Incursores que pelean sólo dejan su equipo cuando caen: salen tantas tarjetas como muertos en el Bestiario. */
  bodyCards() {
    const d = this.d;
    const all = this.children().filter((c) => !c.extraction);
    const kidsOf = this.treeOf(all);
    const taken = new Set(d.live.filter((e) => e.body).map((e) => e.key));
    return all.filter((c) => d.typed[c.key] != null && !CORPSE.test(c.key) && kidsOf(c.key).some((x) => CORPSE.test(x.key))).map((c) => {
      const list = this.bodies(kidsOf(c.key), kidsOf);
      if (!list.length) return "";
      const fighter = list[0].fighter;
      const who = this.chosenName(c);
      const name = who.charAt(0).toUpperCase() + who.slice(1);
      const killed = fighter ? Math.min(list.length, (d.kills ?? {})[name] ?? (d.kills ?? {})[who] ?? 0) : list.length;
      const shown = list.slice(0, killed);
      const cards = shown.map((b) => {
        const goods = [...(b.supplies ? [{ name: T("supplies"), n: b.supplies, units: b.supplies }] : []), ...b.items.values()];
        const items = goods.map((g) => {
          const key = `body.${c.key}.${b.n}.${g.name}`;
          const got = taken.has(key);
          return `<li><button type="button" class="take${got ? " is-taken" : ""}" data-action="take" data-key="${h(key)}" data-name="${h(g.name)}" data-n="${g.units ?? g.n ?? 1}" data-who="${h(`${T(b.alive ? "raiderWord" : "corpseWord")} ${b.n}`)}" aria-pressed="${got}" ${got ? "disabled" : ""}>
            <span class="take-box" aria-hidden="true"></span><span class="take-name${g.magic ? " is-magic" : ""}">${h(esName(g.name))}</span>${(g.units ?? g.n) > 1 ? ` <span class="stack-count">×${g.units ?? g.n}</span>` : ""}</button></li>`;
        }).join("");
        return `<li class="corpse-card${b.alive ? " is-alive" : ""}"><p class="corpse-title"><span class="corpse-n">${b.n}</span>${h(T(b.alive ? "raiderWord" : "corpseWord"))}</p><ul class="take-list">${items}</ul></li>`;
      }).join("");
      const waiting = fighter && killed < list.length ? `<p class="bodies-wait">${h(T("bodiesWait")(list.length - killed))}</p>` : "";
      return `<div class="bodies"><h3 class="tab-sub">${h(name)} <span class="m-qty">${list.length}</span></h3><p class="bodies-q">${h(T("whatTaken"))}</p>${cards ? `<ol class="corpse-cards">${cards}</ol>` : ""}${waiting}</div>`;
    }).join("");
  }

  liveRow(item) {
    const e = item.extra;
    const b = this.d.liveBuffers[item.key] ?? {};
    const chance = E.Chance.of(e.chance ?? "");
    const f = E.formulaOf(e.die ?? "");
    const id = idOf(item.key);
    const label = E.loc(e.of).replace(/^Tabla [\d.]+,\s*|^Table [\d.]+,\s*/, "");
    return `<div class="live-row">
      <p class="live-label"><span class="live-name">${h(label.charAt(0).toUpperCase() + label.slice(1))}</span>${item.page ? ` <span class="page">${h(T("page")(item.page))}</span>` : ""}</p>
      <div class="live-inputs">
        ${chance ? `<input id="${id}-c" class="dice-cell" data-live="${h(item.key)}" data-part="chance" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" value="${h(b.chance ?? "")}" placeholder="${h(chance.label)}" aria-label="${h(chance.label)}">` : ""}
        ${f ? `<input id="${id}-d" class="dice-cell" data-live="${h(item.key)}" data-part="total" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" value="${h(b.total ?? "")}" placeholder="${h(f.label)}" aria-label="${h(f.label)}">` : ""}
        <button type="button" class="record-btn" data-action="live" data-key="${h(item.key)}">${h(T("record"))}</button>
      </div>
    </div>`;
  }

  /** «Terminar»: cómo acabó, las muertes y las notas, y guardarlo en el registro. */
  endTab(beasts = []) {
    const d = this.d;
    const kills = d.kills ?? {};
    const killed = Object.values(kills).reduce((a, n) => a + n, 0);
    const total = beasts.every((b) => typeof b.qty === "number") ? beasts.reduce((a, b) => a + b.qty, 0) : null;
    const outcome = d.outcome ?? Object.keys(T("outcomes"))[0];
    return `<form class="close-form" data-form="close">
      <fieldset class="outcomes"><legend class="tab-sub">${h(T("outcome"))}</legend>
        ${Object.entries(T("outcomes")).map(([k, v]) => `<label class="outcome"><input type="radio" name="outcome" data-field="outcome" value="${k}" ${k === outcome ? "checked" : ""}><span>${h(v)}</span></label>`).join("")}
      </fieldset>
      <div class="end-stats">
        <div class="deaths-counter">
          <span class="round-label">${h(T("deaths"))}</span>
          <button type="button" class="round-btn" data-action="deaths-" aria-label="−1" ${d.deaths <= 0 ? "disabled" : ""}>−</button>
          <strong class="round-value">${d.deaths}</strong>
          <button type="button" class="round-btn" data-action="deaths+" aria-label="+1">+</button>
        </div>
        <p class="end-rounds"><span class="round-label">${h(T("roundsPlayed"))}</span><strong>${d.round}</strong></p>
        ${beasts.length ? `<p class="end-rounds end-kills"><span class="round-label">${h(T("enemiesKilled"))}</span><strong>${killed}</strong>${total != null ? `<span class="beast-of">/ ${total}</span>` : ""}</p>` : ""}
      </div>
      <label class="tab-sub" for="close-notes">${h(T("notes"))}</label>
      <textarea id="close-notes" name="notes" data-field="notes" rows="4" placeholder="${h(T("notesHint"))}">${h(d.notes ?? "")}</textarea>
      <div class="chamber-actions">
        <button type="submit" class="primary">${h(T("save"))}</button>
        ${askButton(this.asking, "discard", T("discard"), T("confirmDiscard"), T("yes"), T("cancel"))}
      </div>
    </form>`;
  }

  /** Cuánto llevan de cada cosa extraída: lo anotado menos lo quitado. */
  inventory() {
    const have = new Map();
    for (const e of this.d.live) {
      if (e.material && e.units) have.set(e.material, (have.get(e.material) ?? 0) + e.units);
      for (const [m, n] of Object.entries(e.bag ?? {})) have.set(m, (have.get(m) ?? 0) + n);
    }
    return have;
  }

  recordExtract(key) {
    const c = this.children().find((x) => x.key === key);
    if (!c) return;
    const n = E.typedValue(this.d.liveBuffers[key]?.total, c.formula.die);
    if (n == null || n < c.formula.min || n > c.formula.max) return;
    this.d.typed[key] = n;
    this.d.live.push({ key, round: this.d.round, label: T("extract")(c.of), material: c.of, units: c.formula.total(n), text: `${T("extract")(c.of)} → ${c.formula.total(n)}` });
    delete this.d.liveBuffers[key];
  }

  // ---------------------------------------------------------------- eventos

  bind(root, rerender) {
    this.rerender = rerender;
    this.ensureDb(rerender);
    root.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && this.popFor) { this.popFor = null; rerender(); } });
    root.addEventListener("input", (ev) => {
      const el = ev.target;
      if (el.dataset.field && el.type !== "radio") { this.d[el.dataset.field] = el.value; this.save(); return; }
      if (el.dataset.roll) {
        this.holdRolls = true; this.setRoll(el.dataset.roll, el.value); rerender();
        // Con la última de las siete escrita (y la pregunta de los Ghouls contestada), la columna se pliega sola.
        this.scheduleFold(rerender);
      }
      else if (el.dataset.child) {
        const st = el.closest(".stack:not(.is-folded)");
        if (st) this.holdStack = st.dataset.node;
        this.setChild(el.dataset.child, el.value); rerender();
      }
      else if (el.dataset.live) {
        (this.d.liveBuffers[el.dataset.live] ??= {})[el.dataset.part] = el.value;
        this.save();
      }
    });
    root.addEventListener("focusout", (ev) => {
      // Al salir de la columna de las siete (no al repintar, que también suelta el foco un instante) se pliega.
      if (this.holdRolls && ev.target.closest?.(".chamber-side") && !ev.relatedTarget?.closest?.(".chamber-side")) {
        const to = ev.relatedTarget;
        setTimeout(() => {
          if (!this.holdRolls || root.querySelector(".chamber-side")?.contains(document.activeElement)) return;
          this.holdRolls = false;
          // A un botón no: su clic ya repinta.
          if (!to || !to.matches("button")) rerender();
        }, 0);
      }
      if (!this.holdStack) return;
      const node = root.querySelector(`[data-node="${CSS.escape(this.holdStack)}"]`);
      if (node && ev.relatedTarget && node.contains(ev.relatedTarget)) return;
      this.holdStack = null;
      // A un botón no: su clic ya repinta, y repintar antes se tragaría el clic.
      if (!ev.relatedTarget || ev.relatedTarget.matches("input, textarea")) setTimeout(rerender, 0);
    });
    root.addEventListener("change", (ev) => {
      const el = ev.target;
      if (el.dataset.field && el.type === "radio") { this.d[el.dataset.field] = el.value; this.save(); }
      else if (el.dataset.choice) { this.setChoice(el.dataset.choice, +el.value); if (el.dataset.choice === E.BLACK_SPOT) this.scheduleFold(rerender); rerender(); }
      else if (el.dataset.flag) {
        if (el.checked) this.d.typed[el.dataset.flag] = 1; else delete this.d.typed[el.dataset.flag];
        this.save(); rerender();
      } else if (el.dataset.action === "mimics") {
        this.mimics = el.checked;
        store.set("bs.mimics", this.mimics);
        rerender();
      }
    });
    root.addEventListener("click", (ev) => {
      const el = ev.target.closest("button[data-action]");
      if (!el) return;
      const a = el.dataset.action;
      if (a === "rolls-show" || a === "rolls-hide") { this.showRolls = a === "rolls-show"; rerender(); return; }
      if (a === "mimics-on" || a === "mimics-off") {
        this.mimics = a === "mimics-on";
        store.set("bs.mimics", this.mimics);
        rerender();
        root.querySelector(this.mimics ? "[data-roll=mimic]" : "[data-roll=inhabitant]")?.focus();
        return;
      }
      if (a === "mimic-toggle") this.d.mimicHidden = !this.d.mimicHidden;
      else if (a === "enter") { if (!this.enter(root)) return; window.scrollTo({ top: 0 }); }
      else if (a === "new" || a === "discard") { this.asking = a; rerender(); return; }
      else if (a === "new-yes" || a === "discard-yes") { this.asking = null; this.reset(); }
      else if (a === "ask-cancel") { this.asking = null; rerender(); return; }
      else if (a === "round+") this.d.round += 1;
      else if (a === "round-") this.d.round = Math.max(0, this.d.round - 1);
      else if (a === "deaths+") this.d.deaths += 1;
      else if (a === "deaths-") this.d.deaths = Math.max(0, this.d.deaths - 1);
      else if (a === "doors-open") this.d.typed[E.DOORS] = 1;
      else if (a === "doors-close") this.d.typed[E.DOORS] = 0;
      else if (a === "live") this.recordLive(el.dataset.key);
      else if (a === "live-roll") this.liveRoll(el.dataset.key);
      else if (a === "poly-roll") this.polyRoll();
      else if (a === "legend-piece") { this.d.typed[LEGEND_PIECE] = +el.dataset.n; this.d.typed[E.LEGENDARY_MODE] = 2; this.drop("condition.fx.0"); this.save(); }
      else if (a === "first-kill" || a === "arch-reroll") {
        // Responder (o cambiar) la pregunta, o volver a tirar: el Castigo se sortea otra vez.
        const k = el.dataset.key;
        if (a === "first-kill") {
          // «Sí»: se queda The Serpent Sun. «No»: se queda el Castigo del d12 que ya estaba tirado.
          this.d.typed[FIRST_KILL] = +el.dataset.v;
          if (+el.dataset.v === 0) delete this.d.typed[`${k}.serpent`];
        } else {
          for (const x of Object.keys(this.d.typed)) if (x === k || x.startsWith(k + ".")) delete this.d.typed[x];
          delete this.d.typed[FIRST_KILL];
          delete this.d.buffers[k];
          this.d.noAuto = (this.d.noAuto ?? []).filter((x) => x !== k);
          this.autoRoll();
        }
      }
      else if (a === "extract") el.dataset.keys.split(",").forEach((k) => this.recordExtract(k));
      else if (a === "tab") this.d.tab = el.dataset.tab;
      else if (a === "info") { this.popFor = { name: el.dataset.name, beast: el.dataset.beast ?? null }; this.popReturn = el.id || null; rerender(); root.querySelector(".pop-close")?.focus(); return; }
      else if (a === "pop-close") { this.popFor = null; rerender(); return; }
      else if (a === "undo-live") {
        // Deshacer una línea anotada: si era una veta, vuelve a quedar por extraer.
        const [e] = this.d.live.splice(+el.dataset.i, 1);
        if (e && this.children().some((c) => c.key === e.key && c.extraction)) delete this.d.typed[e.key];
      }
      else if (a === "kill+" || a === "kill-") {
        const k = (this.d.kills ??= {}), n = el.dataset.name;
        k[n] = Math.max(0, (k[n] ?? 0) + (a === "kill+" ? 1 : -1));
      }
      else if (a === "step") {
        const k = el.dataset.key, n = (this.d.typed[k] ?? 0) + +el.dataset.d;
        this.d.typed[k] = Math.max(0, Math.min(+el.dataset.max, n));
      }
      else if (a === "perkill") {
        const n = +el.dataset.n, items = el.dataset.items.split("|");
        if (!n) return;
        this.d.live.push({ key: el.dataset.key, round: this.d.round, n, bag: Object.fromEntries(items.map((x) => [x, n])), text: `${el.dataset.who} ×${n} → ${items.map(esName).join(", ")}` });
      }
      else if (a === "take") {
        // Se llevan una cosa de un cuerpo: va a lo que cargan y al registro.
        if (this.d.live.some((e) => e.key === el.dataset.key)) return;
        const n = +el.dataset.n || 1;
        this.d.live.push({ key: el.dataset.key, body: true, round: this.d.round, bag: { [el.dataset.name]: n }, text: `${el.dataset.who} → ${el.dataset.name}${n > 1 ? ` ×${n}` : ""}` });
      }
      else if (a === "extract-dm") {
        const k = el.dataset.key, raw = String(this.d.liveBuffers[k]?.total ?? "").trim();
        if (!/^\d+$/.test(raw) || +raw <= 0) return;
        this.d.live.push({ key: k, round: this.d.round, material: el.dataset.name, units: +raw, text: `${T("extract")(el.dataset.name)} → ${raw}` });
        delete this.d.liveBuffers[k];
      }
      else if (a === "lose") {
        // Quitar: perdieron parte de lo sacado. Nunca baja de cero.
        const k = el.dataset.key, name = el.dataset.name, raw = String(this.d.liveBuffers[k]?.total ?? "").trim();
        if (!/^\d+$/.test(raw) || +raw <= 0) return;
        const units = Math.min(+raw, this.inventory().get(name) ?? 0);
        if (!units) return;
        this.d.live.push({ key: k, round: this.d.round, material: name, units: -units, text: `${T("removeWhat")(name)} → ${units}` });
        delete this.d.liveBuffers[k];
      }
      else return;
      this.save();
      rerender();
    });
    root.addEventListener("toggle", (ev) => {
      if (ev.target.classList?.contains("chamber-summary")) this.openRolls = ev.target.open;
      if (ev.target.classList?.contains("is-folded")) {
        this.openStacks ??= new Set();
        if (ev.target.open) this.openStacks.add(ev.target.dataset.node); else this.openStacks.delete(ev.target.dataset.node);
      }
    }, true);
    root.addEventListener("submit", (ev) => {
      if (ev.target.dataset.form !== "close") return;
      ev.preventDefault();
      const f = new FormData(ev.target);
      this.close({ outcome: f.get("outcome"), notes: f.get("notes") });
      rerender();
      window.scrollTo({ top: 0 });
    });
  }
}
