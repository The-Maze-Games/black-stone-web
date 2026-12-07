// El Sistema de Incursión (manual Agnostic V4, M. A. Bastarrachea): runas, habilidades, salvaciones y sendas.
// Giovani (2026-12-07): «usa las habilidades y runas del sistema de incursión para las bestias e ítems mágicos».
// El libro (cap. 5) escribe conjuros y competencias de D&D/Pathfinder; aquí se leen en las palabras del manual.
// Las asignaciones son lectura nuestra del manual (las escuelas no traen lista de conjuros).

/** Escuelas de runas (manual, p. III) en español; [~X]: el místico que no puede usarla. */
export const RUNES = {
  alteracion: "Alteración", castigo: "Castigo", clarividencia: "Clarividencia", comando: "Comando", conexion: "Conexión",
  cosmos: "Cosmos", deteccion: "Detección", disipacion: "Disipación", elementos: "Elementos", tiempo: "Tiempo-Espacio",
  formas: "Formas", ilusion: "Ilusión", mejora: "Mejora", mente: "Mente", muerte: "Muerte", ocultacion: "Ocultación",
  prohibicion: "Prohibición", proteccion: "Protección", vida: "Vida",
};
const RUNES_EN = {
  alteracion: "Alteration", castigo: "Punishment", clarividencia: "Clairvoyance", comando: "Command", conexion: "Connection",
  cosmos: "Cosmos", deteccion: "Detection", disipacion: "Dispelling", elementos: "Elements", tiempo: "Time-Space",
  formas: "Forms", ilusion: "Illusion", mejora: "Enhancement", mente: "Mind", muerte: "Death", ocultacion: "Concealment",
  prohibicion: "Forbiddance", proteccion: "Protection", vida: "Life",
};
export const runeName = (k, lang) => (lang === "es" ? RUNES[k] : RUNES_EN[k]) ?? k;

// Conjuro del libro (como lo escribe, a veces pegado: «dimensionaldoor») → escuela.
const SPELL_RUNE = [
  [/dispel|enchantment ?breaking|antimagic/, "disipacion"],
  [/charm|dominat|suggest|calming ?emotions|raging|confus|dazing|sleep|holding|stunning|command(?!ing undead)/, "comando"],
  [/thought|telepath|mind ?read/, "mente"],
  [/scry|clairvoy|divination|arcane ?eye|locating|dreaming|vision/, "clarividencia"],
  [/detect|identif|true ?seeing/, "deteccion"],
  [/flame|fire|scorch|lightning|daylight|light|prismatic|wind|water ?controll|sunburst|ray/, "elementos"],
  [/imag|illus|mirag|ventriloq|blur|disguis/, "ilusion"],
  [/invisib|darkness|silenc/, "ocultacion"],
  [/dimension|teleport|slow/, "tiempo"],
  [/hasting|aiding|bless|enhanc/, "mejora"],
  [/cur(e|ing)|restor|regenerat|resurrect|heal/, "vida"],
  [/globe|forcewall|force ?wall|freedom|protect/, "proteccion"],
  [/blasphem|unholy|desecrat|curse|bestow|pain|exhaust|sicken/, "castigo"],
  [/undead|soul ?trap|death|vampiric/, "muerte"],
  [/polymorph|shape|altering|transmut/, "alteracion"],
  [/messag|tongues|sending/, "conexion"],
  [/terrain|plant|weather|control ?water/, "cosmos"],
];
const RANK = [[/epic|legendary|wish/, 6], [/high-level|higher/, 5], [/mid-level|medium(?:-level)?/, 3], [/low-level/, 1]];

/** Las escuelas que nombra un texto de conjuros («At will: _dispelling_, _charming_ … (Hard DC)»). */
export function runesOf(text) {
  const t = String(text ?? "");
  const spells = [...t.matchAll(/_([^_]+)_/g)].map((m) => m[1]).join(", ").toLowerCase() || "";
  if (!spells) return [];
  const out = new Map();
  for (const part of spells.split(/,|\band\b|\bor\b|:/)) {
    const s = part.replace(/^\s*(?:at will|\d\/chamber)\s*/i, "").trim();
    if (!s) continue;
    const hit = SPELL_RUNE.find(([rx]) => rx.test(s));
    if (!hit) continue;
    // El escalón del texto que lo precede («high-level _teleporting_»).
    const at = t.toLowerCase().indexOf(s);
    const before = at > 0 ? t.toLowerCase().slice(Math.max(0, at - 30), at) : "";
    const rank = RANK.find(([rx]) => rx.test(before))?.[1] ?? null;
    const prev = out.get(hit[1]);
    out.set(hit[1], Math.max(prev ?? 0, rank ?? 0) || null);
  }
  return [...out].map(([key, rank]) => ({ key, rank }));
}

/** Competencias del libro → habilidades del manual (p. III). */
const SKILL = [
  [/acrobat|agility|stealth|escape/, ["Agilidad", "Agility"]], [/athlet|swim|climb/, ["Atletismo", "Athletics"]],
  [/sleight|disable|lockpick/, ["Destreza", "Dexterity"]], [/arcan|use magic|spellcraft/, ["Ocultismo", "Occultism"]],
  [/craft|artistry|profession/, ["Artesanía", "Craft"]], [/investig|appraise/, ["Investigación", "Investigation"]],
  [/monster|creature/, ["Taxonomía", "Taxonomy"]], [/histor|knowledge|streetwise|linguist|local/, ["Cultura", "Culture"]],
  [/religion/, ["Fervor", "Fervor"]], [/nature|insight|sense motive/, ["Sabiduría", "Wisdom"]],
  [/survival/, ["Supervivencia", "Survival"]], [/medicine|heal/, ["Medicina", "Medicine"]], [/percept/, ["Percepción", "Perception"]],
  [/decept|bluff|disguise/, ["Engaño", "Deception"]], [/diplom|persua|intimid/, ["Persuasión", "Persuasion"]],
  [/perform/, ["Espectáculo", "Performance"]], [/warfare|martial lore|barter/, ["Táctica", "Tactics"]],
  [/combat maneuver|all weapons/, ["Reyerta", "Brawl"]],
];
/** Las habilidades de «X is proficient with athletics, craft…». */
export function skillsOf(texts, lang) {
  const out = new Set();
  for (const t of texts) {
    for (const m of String(t ?? "").matchAll(/proficient (?:with|in) ([^.]*)/gi)) {
      for (const w of m[1].split(/,|\band\b/)) {
        const hit = SKILL.find(([rx]) => rx.test(w.toLowerCase()));
        if (hit) out.add(hit[1][lang === "es" ? 0 : 1]);
      }
    }
  }
  return [...out];
}

/** Salvaciones del libro → las cuatro del manual: Aguante, Reflejos, Compostura, Voluntad. */
const SAVE = { stamina: ["Aguante", "Endurance"], agile: ["Reflejos", "Reflexes"], agility: ["Reflejos", "Reflexes"],
  mental: ["Voluntad", "Will"], spiritual: ["Voluntad", "Will"], cunning: ["Compostura", "Composure"] };
export const savesOf = (s, lang) => [...new Set(String(s ?? "").split(/,\s*/).map((x) => SAVE[x.trim().toLowerCase()]?.[lang === "es" ? 0 : 1]).filter(Boolean))];

/** Rol del libro (Brute, Mystic, Scoundrel) → Senda del manual. */
const SENDA = { brute: ["Bruto", "Brute"], mystic: ["Místico", "Mystic"], scoundrel: ["Sabandija", "Scoundrel"] };
export const sendasOf = (role, lang) => String(role ?? "").split(/,\s*/).map((x) => SENDA[x.trim().toLowerCase().replace(/\.$/, "")]?.[lang === "es" ? 0 : 1]).filter(Boolean);

/** «It is considered a high-level cleric (Lv.10)» → clase, nivel y senda. */
const CLASS = [
  [/fighter|warrior/, ["Guerrero", "Fighter", "brute"]], [/barbarian/, ["Bárbaro", "Barbarian", "brute"]],
  [/ranger/, ["Explorador", "Ranger", "scoundrel"]], [/rogue/, ["Pícaro", "Rogue", "scoundrel"]],
  [/bard/, ["Bardo", "Bard", "poet"]], [/sorcerer/, ["Hechicero", "Sorcerer", "poet"]],
  [/wizard|mage/, ["Mago", "Wizard", "mage"]], [/cleric|druid|divine|witch|warlock/, ["Clérigo", "Cleric", "shaman"]],
];
const CLASS_FIX = { druid: ["Druida", "Druid"], witch: ["Brujo", "Warlock"], warlock: ["Brujo", "Warlock"] };
const MYSTIC = { mage: ["Místico · mago", "Mystic · mage"], shaman: ["Místico · chamán", "Mystic · shaman"], poet: ["Místico · poeta", "Mystic · poet"],
  brute: ["Bruto", "Brute"], scoundrel: ["Sabandija", "Scoundrel"] };
export function classOf(texts, lang) {
  for (const t of texts) {
    const m = /(?:considered(?: as)?|consider [^.]*? as|\bis) (?:a |an )?([^.()]*?)\s*\(Lv\.\s*(\d+)\)/i.exec(String(t ?? ""));
    if (!m) continue;
    const words = m[1].toLowerCase();
    const hit = CLASS.find(([rx]) => rx.test(words));
    if (!hit) continue;
    const fix = Object.entries(CLASS_FIX).find(([k]) => words.includes(k))?.[1];
    const i = lang === "es" ? 0 : 1;
    return { name: (fix ?? hit[1])[i], level: +m[2], senda: MYSTIC[hit[1][2]][i] };
  }
  return null;
}

/** Ítems mágicos y componentes → escuelas de runas, por lo que hacen (lectura nuestra de sus efectos). */
export const ITEM_RUNES = {
  "Black Armor": ["vida", "proteccion"], "Book of Roots": ["alteracion"], "Builder's Tool": ["disipacion"], "Butler Beans": ["vida"],
  Cuzgulda: ["elementos"], "Fresh Air Potion": ["proteccion"], "Fruits of Wonder": ["alteracion", "mejora"],
  "Hearth Cord": ["conexion", "tiempo"], "Inquisitor's Censer": ["prohibicion", "castigo"], "Mazeknight Armor": ["proteccion"],
  "Oktar's Mask": ["deteccion", "ocultacion"], "Nymph Staff": ["cosmos", "vida"], "Whisper Bottle": ["muerte"],
  "Archfiend Armor": ["proteccion", "mejora"], "Angel's Feathers": ["prohibicion"], Aether: ["mejora"],
  "Smoke of Blue Flower": ["mejora"], "Infernal Fire": ["elementos", "muerte"], "Dragon's Fire": ["elementos"],
  "Raw Magic": ["elementos", "disipacion"], "Astral Matter": ["alteracion", "prohibicion"], "Primordial Soil": ["vida", "cosmos"],
  Dipolarite: ["proteccion", "alteracion"], Ichor: ["proteccion"], "Night's Water": ["vida"], "Tears of the Gods": ["tiempo"],
  "Sapient Metal": ["alteracion"], "Infinite Fire": ["elementos"], "The Impassible Clay": ["alteracion"],
  "The Incessant Liquid": ["vida"], "The Obdurate Breath": ["proteccion"], "The Pearls of Truth": ["deteccion"],
  "The Amulet of Fire": ["elementos"], "The Count's Blade": ["muerte"], "The Endless Scroll": ["conexion"],
};
