// El orden de los habitantes, como en el libro (Giovani, 2026-12-09: «me basaría fuertemente en el del libro»).
// Cada grupo es una categoría del Capítulo 5 (pp. 253-417), en el orden de sus páginas, y sus miembros van en el orden del libro.
// Sirve para tres cosas en toda la app: el nombre con que se lee cada habitante (y su subtítulo), la ficha que abre
// y el orden de la lista de tropa (preparación, La sala y Bestiario). El modo de prueba toma de aquí sus categorías.
//
// Cada miembro: name (como se lee), sub (subtítulo, opcional), link (el nombre de su ficha en data/bestiary.json, o de la
// Tabla 3.3) y rx (qué nombres de las tablas son él; se prueba con el nombre en minúsculas, sin dados ni marcas).
const m = (name, rx, link = name, sub = null) => ({ name, rx, link, sub });

export const GROUPS = [
  { id: "azata", es: "Azatas", en: "Azatas", members: [
    m("Azata", /^azatas?$/),
    m("Lyrakien", /^lyrakiens?\b/, "Lyrakien", "Azata"), m("Bralani", /^bralanis?\b/, "Bralani", "Azata"),
    // La Tabla D dice «Ghaelee»; la ficha es Ghaele (p. 261).
    m("Ghaele", /^ghaelee?s?\b/, "Ghaele", "Azata"), m("Lillend", /^lillends?\b/, "Lillend", "Azata")] },
  { id: "builders", es: "Builders", en: "Builders", members: [m("Builder", /^(?:awake )?builders?\b/, "Builders")] },
  { id: "butlers", es: "Butlers", en: "Butlers", members: [m("Butler", /^butlers?$/, "Butlers")] },
  { id: "beasts", es: "Bestias", en: "Beasts", members: [
    m("Giant Ape", /^giant apes?$/), m("Bear", /^bears?$/), m("Boar", /^boars?$/), m("Giant Boar", /^giant boars?$/),
    m("Giant Centipede", /^giant centipedes?$/), m("Deer", /^deers?$/), m("Diatryma or Axe Beak", /^diatryma|axe beak/),
    m("Giant, Venomous, Constrictor Snake", /snake/), m("Crocodile", /^crocodiles?$/), m("Giant Crocodile", /^giant crocodiles?$/),
    m("Elk", /^elks?$/), m("Giant Elk", /^giant elks?$/), m("Giant Goat", /^giant goats?$/), m("Lion", /^lions?$/),
    m("Raptor", /^raptors?$/), m("Rhinoceros", /^rhinoceros$/), m("Saber-toothed Tiger", /saber-toothed/),
    m("Giant Scorpion", /^giant scorpions?$/), m("Giant Spider", /^giant spiders?$/), m("Tyrannosaurus", /^tyrannosaurus/), m("Dire Wolf", /^dire wol(?:f|ves)$/)] },
  { id: "elemental", es: "Elementales", en: "Elementals", members: [
    m("Air Elemental", /^air elementals?$/), m("Earth Elemental", /^earth elementals?$/), m("Fire Elemental", /^fire elementals?$/), m("Water Elemental", /^water elementals?$/)] },
  { id: "gargoyle", es: "Gárgolas", en: "Gargoyles", members: [m("Gray Gargoyle", /^gr[ae]y gargoyles?$/), m("Black Stone Gargoyle", /^black stone gargoyles?$/)] },
  { id: "golem", es: "Golems", en: "Golems", members: [m("Clay Golem", /^clay golems?$/), m("Iron Golem", /^iron golems?$/), m("Stone Golem", /^stone golems?$/)] },
  { id: "hydra", es: "Hydras", en: "Hydras", members: [m("Hydra", /^hydras?$/)] },
  { id: "imp", es: "Imp", en: "Imp", members: [m("Imp", /^(?:maze )?imps?$/, "Imp")] },
  { id: "inquisitor", es: "Inquisitor", en: "Inquisitor", members: [m("Inquisitor", /^inquisitors?\b/, "Inquisitor")] },
  { id: "mimics", es: "Mimics", en: "Mimics", members: [m("Common Mimic", /^common mimics?\b/, "Common Mimic"), m("Maze Mimic", /^maze mimics?$/)] },
  { id: "mirrorfolk", es: "Mirrorfolk", en: "Mirrorfolk", members: [m("Mirrorfolk", /^mirrorfolk$/)] },
  { id: "mikites", es: "Mikites", en: "Mikites", members: [m("Mikite", /^mikites?$/, "Mikites"), m("Fungal Spawn", /^fungal spawns?$/)] },
  // Myconid arriba, y de ahí Sprout, Merchant y Raider (Giovani).
  { id: "myconid", es: "Myconids", en: "Myconids", members: [
    m("Myconid", /^myconids?$/), m("Myconid Sprout", /^myconid sprouts?$/), m("Myconid Merchant", /^myconid merchants?$/), m("Myconid Raider", /^myconid raiders?\b/)] },
  { id: "nothic", es: "Nothic", en: "Nothic", members: [m("Nothic", /^nothics?$/)] },
  { id: "ooze", es: "Ooze", en: "Oozes", members: [m("Common Ooze", /^(?:common|maze) oozes?$/, "Common Ooze"), m("Spirit Ooze", /^spirit(?:ual)? oozes?$/, "Spirit Ooze")] },
  // Raiders (Giovani): Rookie → Rookie Raider, Raider → Common Raider, Merchant → Merchant Raider, Mazeborn.
  { id: "raiders", es: "Raiders", en: "Raiders", members: [
    m("Rookie Raider", /^rookie(?: raiders?)?$/, "Rookie"), m("Common Raider", /^(?:common )?raiders?$/, "Common Raider"),
    m("Merchant Raider", /^merchant(?: raiders?)?$/, "Merchant"), m("Mazeborn", /^mazeborns?$/)] },
  // Veteran Raider es su propia categoría (Giovani): Brute, Mystic, Scoundrel, Whisperer (Evil Whisperer es el mismo) y Bonfire Leader.
  { id: "veteran", es: "Veteran Raiders", en: "Veteran Raiders", members: [
    m("Veteran Raider", /^veteran raiders?$/),
    m("Brute Veteran", /^veteran raiders? \(rook\)|^brute veteran/, "Brute Veteran (Bonfire Rook)", "Bonfire Rook"),
    m("Mystic Veteran", /^veteran raiders? \(bishop\)|^mystic veteran/, "Mystic Veteran (Bonfire Bishop)", "Bonfire Bishop"),
    m("Scoundrel Veteran", /^veteran raiders? \(horse\)|^scoundrel veteran|^bonfire horse/, "Bonfire Horse", "Bonfire Horse"),
    m("Whisperer", /^(?:evil )?whisperers?$/, "Whisperer"),
    m("Bonfire Leader", /^bonfire (?:leader|king or queen)s?\b/, "Bonfire King or Queen", "Bonfire King or Queen")] },
  // Los Legendary Raiders (Tabla 3.3, Capítulo 1) en orden alfabético, con «Legendary Raider» de subtítulo.
  { id: "legend", es: "Legendary Raiders", en: "Legendary Raiders", members: ["Bonebreaker", "Bookburner", "Braids the Smith", "Epick Henpc", "Gliblis",
    "Jim Foulweather", "Nutcrusher", "Pawndissolver", "Petra Moor", "Pike Jumper", "Ser Failures", "Spell-Eater"]
    .map((n) => m(n, new RegExp(`^${n.toLowerCase().replace(/[-]/g, "\\-")}$`), n, "Legendary Raider")) },
  { id: "rezzt", es: "Rezzt Drims", en: "Rezzt Drims", members: [m("Rezzt Drims, Lord of Dreams", /lord of dreams/)] },
  // Los no muertos en el orden del libro; los esqueletos de la Deep Tomb (p. 96) van tras los Skeletons (Giovani).
  { id: "undead", es: "No muertos", en: "Undead", members: [
    m("Zombie", /^zombies?$/, "Zombies"), m("Skeleton", /^skeletons?$/, "Skeletons"), m("Dwarven Skeleton", /^dwarven skeletons?$/, "Dwarven Skeletons"),
    m("Giant Skeleton", /^giant skeletons?$/, "Giant Skeletons"), m("Angel Skeleton", /^angel skeletons?$/, "Angel Skeletons"),
    m("Ghost", /^ghosts?$/), m("Ghoul", /^ghouls?$/, "Ghouls"), m("Ghast", /^ghasts?$/), m("Vampire", /^vampires?$/, "Vampires")] },
  // Las piezas (Giovani): Rookie, Common, el siguiente, Pawn, Horse, Bishop, Rook, rey o reina con estadísticas y los que sólo tienen descripción.
  { id: "black", es: "Oktar's Hitmen y piezas negras", en: "Oktar's Hitmen and black pieces", members: [
    m("Rookie Hitmen", /^rookie hitm[ae]n$/, "Rookie Hitman"), m("Common Hitmen", /^(?:common )?hitm[ae]n$/, "Common Hitmen"),
    m("Master Hitmen", /^master hitm[ae]n\b|^black pawn$/, "Master Hitmen (Black Pawn)", "Black Pawn"),
    m("Dark Hunter", /^dark (?:stalker|hunter)\b/, "Dark Hunter (Black Horse)", "Black Horse"),
    m("Greater Mirrorfolk", /^(?:major|greater) mirrorfolk\b|^black bishop: greater mirrorfolk$/, "Black Bishop: Greater Mirrorfolk", "Black Bishop"),
    m("Moon Giant", /^moon giants?\b/, "Moon Giant (Black Rook)", "Black Rook"),
    m("The Black Queen", /^the black queen$/, "The Black Queen", "Stonegaze"), m("The Black King", /^the black king$/)] },
  { id: "red", es: "Mazeknights y piezas rojas", en: "Mazeknights and red pieces", members: [
    m("Rookie Mazeknight", /^rookie mazeknights?$|^mazeknight \(rookie\)$/, "Mazeknight (Rookie)"), m("Common Mazeknight", /^(?:common )?mazeknights?$/, "Common Mazeknight"),
    m("White Mazeknight", /^white mazeknights?$/), m("Mazeknight Captain", /^mazeknight captains?\b|^red pawn$/, "Mazeknight Captain (Red Pawn)", "Red Pawn"),
    m("Succubus", /^succubus\b/, "Incubus/succubus (Red Horse)", "Red Horse"), m("Incubus", /^incubus\b/, "Incubus/succubus (Red Horse)", "Red Horse"),
    m("Contract Devil", /^contract devils?\b|^red bishop$/, "Red Bishop", "Red Bishop"),
    m("Sun Giant", /^sun giants?\b/, "Sun Giant (Red Rook)", "Red Rook"),
    m("The Red King", /^the red king$/, "The Red King", "The Bloodknight"), m("The Red Queen", /^the red queen$/)] },
  // Los Doce Castigos en el orden del libro; The Serpent Sun al final (p. 412).
  { id: "punish", es: "Los Doce Castigos", en: "The Twelve Punishments", members: [
    ["The Ram: Crius, Archfiend of Anger", /^the ram\b|anger/], ["The Bull: Iapet, Archfiend of Sadness", /^the bull\b|sadness/],
    ["The Twins: Theie and Dioe, Archfiend of Malice", /^the twins\b|malice/], ["The Crustacean: Coes, Demon of Cupidity", /^the (?:crustacean|crab)\b|cupidity|greed/],
    ["The Lion: Hyper, Archfiend of Fraud", /^the lion\b|fraud/], ["The Maiden: Rhe, Archfiend of Deception", /^the maiden\b|deception/],
    ["The Fate: Them, Archfiend of Injustice", /^the fate\b|injustice/], ["The Scorpion: Achean, Demon of Resentment", /^the scorpio\b|resentment/],
    ["The Master: Cron, Archfiend of Temerity", /^the (?:master|centaur)\b|temerity/], ["The Goat: Mnemon, Archfiend of Ignorance", /^the goat\b|ignorance/],
    ["The Beauty: Phoeb, Archfiend of Luxury", /^the beauty\b|luxury|lust/], ["The Fish: Thet, Archfiend of Fickleness", /^the fish|fickleness/],
    ["The Serpent Sun, Archfiend of Imbalance", /serpent sun|imbalance/]].map(([n, rx]) => m(n, rx)) },
  { id: "zephyr", es: "The Ten Zephyr", en: "The Ten Zephyr", members: [m("The Ten Zephyr", /zephyr/, "The Ten Zephyr")] },
  // Los personajes de las salas que no están en el capítulo de habitantes (Giovani: aquí va Vaugrelokht).
  { id: "rooms", es: "personajes de las salas", en: "chamber characters", rooms: true, members: [
    { ...m("Vaugrelokht", /^vaugrelok/, "Vaugrelokht", "Vaugrelokth's Garden"), page: 116 },
    { ...m("Old Don", /^old don$/, "Old Don", "Old Don's Bonfire"), page: 127 },
    { ...m("Ash", /^ash\b/, "Ash, Keeper of The Oasis", "Keeper of The Oasis · The Sandbox"), page: 125 },
    { ...m("The Last Prisoner", /last prisoner/, "The Last Prisoner", "The Infinite Library"), page: 144 },
    { ...m("Zombie Raider", /^zombie raiders?$/, "Zombie Raiders", "Mazeknight Outpost"), page: 101 },
    { ...m("Silken-cloak Fiend", /silken-cloak/, "Silken-cloak Fiends", "The Hellmouth"), page: 121 },
    { ...m("Hall Warden", /hall wardens?/, "Hall Wardens", "The Hall of the Vanquished"), page: 135 }] },
];

const ALL = GROUPS.flatMap((g, gi) => g.members.map((x, i) => ({ ...x, group: g.id, rank: gi * 100 + i })));

/** El nombre limpio para buscarlo: sin dados, marcas (ª † *) ni mayúsculas. «1d6+1 Rookie Hitmen» → «rookie hitmen». */
const clean = (raw) => String(raw ?? "").replace(/[ª†*]/g, "").replace(/^\s*\d+(?:d\d+)?(?:\s*[+-]\s*\d+(?:d\d+)?)*\s+/i, "").replace(/\s+/g, " ").trim().toLowerCase();

/** El miembro de un nombre de las tablas, o null. Prueba el nombre entero y, si no, sin su paréntesis. */
export function canon(raw) {
  const s = clean(raw);
  if (!s) return null;
  return ALL.find((x) => x.rx.test(s)) ?? ALL.find((x) => x.rx.test(s.replace(/\s*\([^()]*\)\s*$/, ""))) ?? null;
}

/** El lugar en el orden del libro (null si no está en la lista). */
export const rankOf = (raw) => canon(raw)?.rank ?? null;

/** Ordena en su sitio: lo que tiene lugar en el libro se reparte, en ese orden, en los huecos que ocupaba; lo demás no se mueve. */
export function byBook(list, keyOf, rank = rankOf) {
  const at = list.map((x, i) => [i, rank(keyOf(x))]).filter(([, r]) => r != null);
  const sorted = at.map(([i, r]) => [list[i], r]).sort((a, b) => a[1] - b[1]).map(([x]) => x);
  const out = [...list];
  at.forEach(([i], k) => { out[i] = sorted[k]; });
  return out;
}
