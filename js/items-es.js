// Nombres de ítems en español, solo para mostrarlos (Giovani, 2026-12-07: «En general traducir los items»).
// Los datos siguen en inglés: la ficha, el buscador y data-name usan el nombre del libro.
// No se traducen los nombres propios del libro: materiales especiales (Seide, Mithral, Darkwood…), objetos
// mágicos únicos, facciones, criaturas y lugares.

// Pieza sin material: «Breastplate (iron)» → «Peto» + «(hierro)».
const BASE = {
  // Armas (Tabla 4.8)
  "Brawl Weapon": "Arma de pelea", "Butcher's Knife": "Cuchillo de carnicero", Club: "Garrote", Crossbow: "Ballesta", Flail: "Mangual",
  Knife: "Cuchillo", Longbow: "Arco largo", "One-handed Axe": "Hacha a una mano", "One-handed Blade": "Hoja a una mano",
  "One-handed Hammer": "Martillo a una mano", "One-handed Mace": "Maza a una mano", Pick: "Pico", Polearm: "Arma de asta",
  Quarterstaff: "Bastón", "Short Bow": "Arco corto", "Short bow": "Arco corto", Sling: "Honda", Spear: "Lanza", "Spiked Chain": "Cadena con púas",
  Thrown: "Arma arrojadiza", "Two-handed Axe": "Hacha a dos manos", "Two-handed Blade": "Hoja a dos manos", "Two-handed Hammer": "Martillo a dos manos",
  "Two-handed Mace": "Maza a dos manos", Whip: "Látigo",
  // Armaduras (Tabla 4.7)
  Breastplate: "Peto", "Chain mail": "Cota de malla", "Chain shirt": "Camisote de malla", "Half plate": "Media armadura", Helmet: "Yelmo",
  "Hide Armor": "Armadura de pieles", "Leather Armor": "Armadura de cuero", "Padded Armor": "Armadura acolchada", Plate: "Armadura de placas",
  "Ring mail": "Cota de anillas", Ringmail: "Cota de anillas", "Scale mail": "Cota de escamas", Shield: "Escudo", Splint: "Armadura de bandas",
  "Studded leather": "Cuero tachonado", "Wooden armor": "Armadura de madera",
  // Ropa (Tabla 4.6)
  Backpack: "Mochila", Bedroll: "Saco de dormir", Blanket: "Manta", Boots: "Botas", Cap: "Gorra", Coat: "Abrigo", Doublet: "Jubón", Dress: "Vestido",
  Gloves: "Guantes", Hat: "Sombrero", Jacket: "Chaqueta", Pants: "Pantalones", Pouch: "Bolsa", Robe: "Túnica", Robes: "Ropajes", Rope: "Cuerda",
  Ropes: "Cuerdas", Sack: "Saco", Scarf: "Bufanda", Shirt: "Camisa", Shoes: "Zapatos", Skirt: "Falda", Tent: "Tienda de campaña", Trousers: "Calzones",
  Waterskin: "Odre",
  // Equipo y herramientas (Tabla 4.9)
  Bell: "Campana", Bottle: "Botella", Bucket: "Cubo", Chain: "Cadena", Chest: "Cofre", "Climber's kit": "Equipo de escalada", Crowbar: "Palanca",
  Hammer: "Martillo", Jug: "Jarra", Ladder: "Escalera", "Lumber's axe": "Hacha de leñador", Manacles: "Grilletes", "Miner's pick": "Pico de minero",
  Mirror: "Espejo", "Mess kit": "Menaje de campaña", Pot: "Olla", Saw: "Sierra", Shovel: "Pala", Tankard: "Jarra de cerveza", "Book in blank": "Libro en blanco",
  "Torch": "Antorcha", Candles: "Velas",
  // Cantidades entre paréntesis que son el objeto en sí
  Acid: "Ácido", "Alchemist's Fire": "Fuego de alquimista", Antitoxin: "Antitoxina", "Basic poison": "Veneno básico", Beer: "Cerveza", Ink: "Tinta",
  Liquor: "Licor", Oil: "Aceite", Paper: "Papel", Parchment: "Pergamino", Perfume: "Perfume", "Pure alcohol": "Alcohol puro", Soap: "Jabón",
  Supplies: "Provisiones", Gemstones: "Gemas", Granite: "Granito", Marble: "Mármol", Halite: "Halita", Flint: "Pedernal", Carbon: "Carbono",
  Cereal: "Cereal", Fruits: "Frutas", Mushrooms: "Setas", Vegetables: "Verduras", "Blue Flower": "Flor azul", "Everglowing Mushroom": "Seta eterna",
  "Fresh Corpses": "Cadáveres frescos", "Old Corpses": "Cadáveres viejos", "A jar of seeds": "Un tarro de semillas",
  "Random pieces of armor": "Piezas de armadura al azar", "Random pieces of clothing": "Prendas al azar", "Random tools": "Herramientas al azar",
  "Rusty but useful weapons": "Armas oxidadas pero útiles", Armors: "Armaduras", Clothing: "Ropa", Foraging: "Forrajeo", "Gear and Tools": "Equipo y herramientas",
  Weapons: "Armas",
};

// Material o contenido entre paréntesis.
const MAT = {
  bone: "hueso", chitin: "quitina", "bone or chitin": "hueso o quitina", iron: "hierro", steel: "acero", wood: "madera", flint: "pedernal",
  leather: "cuero", fabric: "tela", silk: "seda", fur: "piel", feathers: "plumas", "angel's feathers": "plumas de ángel", clay: "arcilla",
  lead: "plomo", pewter: "peltre", tin: "estaño", paper: "papel", "animal fat": "grasa animal", "common metal": "metal común", "special metal": "metal especial",
  "iron+bone": "hierro y hueso", "steel+bone": "acero y hueso", "wood+special metal": "madera y metal especial", "inertial granite": "Inertial Granite",
  "sapient wood": "Sapient Wood", copper: "cobre", zinc: "zinc", brass: "latón", bronze: "bronce", electrum: "electro", gold: "oro", silver: "plata",
  "coal or graphite": "carbón o grafito", jug: "jarra",
};
// Lo que va con la cantidad: «(1d4 vials)», «(2d10 sheets)».
const UNIT = { units: "uds.", unit: "ud.", vials: "viales", flasks: "frascos", barrels: "barriles", bottles: "botellas", sheets: "hojas", pieces: "piezas" };

// Metales y materiales comunes sueltos (Tablas 4.3 y 4.5, Tabla C).
const ONE = {
  // Lo que deja cada enemigo en Deep Tombs y Tombs (data/table-a.json, perKill).
  Coffin: "Ataúd", "Granite coffin": "Ataúd de granito", "Coffin (black marble or granite)": "Ataúd (mármol negro o granito)", "Light armor": "Armadura ligera", "Steel hammer or axe": "Martillo o hacha de acero", Weapon: "Arma",
  Brass: "Latón", Bronze: "Bronce", Copper: "Cobre", Electrum: "Electro", Gold: "Oro", Iron: "Hierro", Lead: "Plomo", Pewter: "Peltre", Silver: "Plata",
  Steel: "Acero", Tin: "Estaño", Zinc: "Zinc", Bone: "Hueso", Chitin: "Quitina", Leather: "Cuero", Wood: "Madera", Chalk: "Tiza", "Flint stone": "Piedra de pedernal",
  Water: "Agua", Alcohol: "Alcohol", "Dry Wood": "Leña seca", Forest: "Bosque", "Textile Plant": "Planta textil", "Magical Infection": "Infección mágica",
  Supplies: "Provisiones", Seeds: "Semillas", "Common Metal": "Metal común", "Common Metal Ore": "Mena de metal común", "Mineral Ore": "Mena de mineral",
  "Special Metal": "Metal especial", "Special Metal Ore": "Mena de metal especial", Mineral: "Mineral", "Magic Item": "Objeto mágico",
  "Magical Tool": "Herramienta mágica", "Magical Weapon": "Arma mágica", "Magical clothing": "Ropa mágica", "Magical heavy armor": "Armadura pesada mágica",
  "Magical helmet": "Yelmo mágico", "Magical light armor": "Armadura ligera mágica", "Magical medium armor": "Armadura media mágica",
  "Magical shield": "Escudo mágico", "Masterwork Tool": "Herramienta de maestro", "One Builder's Tools": "Una Builder's Tool",
  "Magical Herbs": "Hierbas mágicas", "Parlarama set": "Juego de Parlarama", "Medicinal herbs": "Hierbas medicinales", "Poisonous herbs": "Hierbas venenosas", "Tea herbs": "Hierbas de té",
  Nuts: "Frutos secos", Spices: "Especias", "Myconid Soap": "Jabón de Myconid", "Cheese of Elks from the Maze": "Queso de alce del Laberinto",
  "Fangs and claws of unknown beasts": "Colmillos y garras de bestias desconocidas",
  // Herramientas y kits
  Abacus: "Ábaco", "Alchemist's supplies": "Útiles de alquimista", "Arcane focus": "Foco arcano", "Block and Tackle": "Polea y aparejo",
  "Brewer's supplies": "Útiles de cervecero", "Calligrapher's supplies": "Útiles de calígrafo", "Carpenter's tools": "Herramientas de carpintero",
  "Cartographer's tools": "Herramientas de cartógrafo", "Cobbler's tools": "Herramientas de zapatero", "Cook's utensils": "Utensilios de cocina",
  "Dice set": "Juego de dados", "Disguise kit": "Útiles de disfraz", "Druidic focus": "Foco druídico", "Forgery kit": "Útiles de falsificación",
  "Glassblower's tools": "Herramientas de soplador de vidrio", "Herbalism kit": "Útiles de herborista", "Holy symbol": "Símbolo sagrado",
  "Hunting trap": "Trampa de caza", "Jeweler's tools": "Herramientas de joyero", Lamp: "Lámpara", Lantern: "Linterna",
  "Leatherworker's tools": "Herramientas de peletero", "Magnifying glass": "Lupa", "Mason's tools": "Herramientas de albañil",
  "Merchant's scale": "Balanza de mercader", "Painter's supplies": "Útiles de pintor", "Percussion musical instrument": "Instrumento de percusión",
  "Playing cards set": "Baraja", "Poisoner's kit": "Útiles de envenenador", "Potter's tools": "Herramientas de alfarero", "Smith's tools": "Herramientas de herrero",
  Spellbook: "Libro de conjuros", "String musical instrument": "Instrumento de cuerda", "Thieves' tools": "Herramientas de ladrón",
  "Tinker's tools": "Herramientas de hojalatero", "Weaver's tools": "Herramientas de tejedor", "Wind musical instrument": "Instrumento de viento",
  "Woodcarver's tools": "Herramientas de tallista", "Several units of candles": "Varias velas", "Several units of pink paint": "Varias unidades de pintura rosa",
  "Several units of the incense the Black King employs to meditate": "Varias unidades del incienso con que medita el Black King",
  // Tabla 4.1 (baratijas)
  "A slave Raider Zombie": "Un Incursor zombi esclavo", "A slave Vampire bard": "Un bardo Vampire esclavo", "A slave living Raider": "Un Incursor vivo esclavo",
  "A token from one the Archfiend": "Una prenda de un Archidemonio", "A Black King's faction small badge": "Una insignia de la facción del Black King",
  "A Cuzgulda": "Una Cuzgulda", "A Heavy Key to somewhere in the Maze": "Una llave pesada de algún lugar del Laberinto",
  "A Maze Teddy Bear or any other toy": "Un osito del Laberinto u otro juguete",
  "A Parlarama set depicting the Red Queen and the Black King": "Un juego de Parlarama con la Red Queen y el Black King",
  "A Red Queen's faction small badge": "Una insignia de la facción de la Red Queen", "A Sapient Metal splinter": "Una astilla de Sapient Metal",
  "A bag full of Raider's teeth": "Una bolsa llena de dientes de Incursor", "A bestiary of the Maze": "Un bestiario del Laberinto",
  "A bone chest with 2d10 gems": "Un cofre de hueso con 2d10 gemas", "A book containing the rules of a Bonfire": "Un libro con las reglas de una Hoguera",
  "A bottled ghost": "Un fantasma embotellado", "A broad variety of material components for spells": "Gran variedad de componentes materiales para conjuros",
  "A broad variety of spices, the best in the Maze": "Gran variedad de especias, las mejores del Laberinto", "A broken truth mirror": "Un espejo de la verdad roto",
  "A cap with louse": "Una gorra con piojos", "A collection of songs made by bards in the Maze": "Una colección de canciones de bardos del Laberinto",
  "A cursed pillow and a nice set of bedsheets": "Una almohada maldita y un buen juego de sábanas", "A diary in an unknown language": "Un diario en un idioma desconocido",
  "A fine suit to attend a Masquerade": "Un traje fino para ir a una Mascarada", "A holy symbol of an unknown God": "Un símbolo sagrado de un dios desconocido",
  "A living, jailed Maze small cat": "Un gatito del Laberinto, vivo y enjaulado", "A lucky charm": "Un amuleto de la suerte", "A magical brush": "Un pincel mágico",
  "A magical portable toilet": "Un retrete portátil mágico", "A mechanical artificial orichalcum familiar": "Un familiar mecánico artificial de orichalcum",
  "A mummified Raider": "Un Incursor momificado", "A mysterious invisible book": "Un misterioso libro invisible", "A pair of Magical crutches": "Un par de muletas mágicas",
  "A pair of cursed unmatched stinking socks": "Un par de calcetines malditos, desparejados y apestosos",
  "A petrified, living, Raider Mazeborn child with an arrow in their chest.": "Un niño Mazeborn de Incursores, petrificado y vivo, con una flecha en el pecho.",
  "A phylactery emitting a dark force": "Una filacteria que emite una fuerza oscura", "A purple, magical hat that belonged to an Archmage": "Un sombrero morado y mágico que fue de un Archimago",
  "A receipt of a deposit in Fierna's Emporium by an unknown Raider": "Un recibo de un depósito en Fierna's Emporium de un Incursor desconocido",
  "A reliquary with the ashes of Bonfire Leader": "Un relicario con las cenizas de un Líder de Hoguera",
  "A rusted, magical, very old, but functional cauldron": "Un caldero oxidado, mágico, muy viejo pero funcional", "A set of cold iron cutlery": "Una cubertería de hierro frío",
  "A set of porcelain dishes": "Una vajilla de porcelana", "A strange, magical compass": "Una brújula extraña y mágica",
  "An Axebeak chick that can be trained as a mount": "Un polluelo de Axebeak que se puede adiestrar como montura", "An animated magical Bed with ego": "Una cama mágica animada y con ego",
  "An invitation to the Red Masquerade": "Una invitación a la Red Masquerade", "An old music box": "Una vieja caja de música",
  "Book in blank (paper)": "Libro en blanco (papel)", "Oil (Jug)": "Aceite (jarra)",
};

// Frases de cantidad: «1d6 units of soil» → «1d6 uds. de tierra».
const STUFF = {
  "the finest Maze alcohol": "el mejor alcohol del Laberinto", "very bad alcohol": "alcohol muy malo", "sugar or honey": "azúcar o miel", "Maze Tea": "té del Laberinto",
  "Fiend Blood": "sangre de demonio", "Primordial Soil": "Primordial Soil", bone: "hueso", darkwood: "Darkwood", "fresh humanoid meat": "carne humanoide fresca",
  perfume: "perfume", soil: "tierra", water: "agua", wood: "madera", "cereals grown by Myconids": "cereal cultivado por Myconids",
  "fruit grown by Myconids": "fruta cultivada por Myconids", "medicinal herbs grown by Myconids": "hierbas medicinales cultivadas por Myconids",
  "beast meat": "carne de bestia",
};
const COUNTED = {
  "goats for cattle": "cabras para ganado", "Angel Feathers": "Angel's Feathers", "Blue Flowers": "flores azules", "Butler's Beans": "Butler Beans",
  "Fruit of Wonder": "Fruits of Wonder", "Torch (bone)": "antorchas (hueso)", "Torch (wood)": "antorchas (madera)", "bows plus 3d10 arrows": "arcos y 3d10 flechas",
  "functional musical instruments": "instrumentos musicales que funcionan", "Candles (animal fat)": "velas (grasa animal)",
  "books and maps with unintelligible scribblings": "libros y mapas con garabatos ininteligibles", "gold coins": "monedas de oro",
  "functional musical instrument": "instrumento musical que funciona",
};

const DICE = String.raw`\d*d\d+(?:[+-]\d+)?|\d+`;
const cap = (s) => s.replace(/^./, (c) => c.toUpperCase());

/** El nombre en español para mostrar, o el mismo si no lo conoce. */
export function itemEs(name) {
  if (!name) return name;
  const raw = String(name).trim();
  const lead = /^\*+/.exec(raw)?.[0] ?? "", tail = /[†]+$/.exec(raw)?.[0] ?? "";
  const s = raw.slice(lead.length, raw.length - tail.length).trim();
  const out = tr(s);
  return out == null ? name : lead + out + tail;
}

function tr(s) {
  if (ONE[s]) return ONE[s];
  // «12 units of fresh humanoid meat», «1d6 units of soil»
  let m = new RegExp(String.raw`^(${DICE}) units? of (.+)$`, "i").exec(s);
  if (m) { const w = STUFF[m[2]] ?? tr(cap(m[2]))?.toLowerCase(); return w ? `${m[1]} ${m[1] === "1" ? "ud." : "uds."} de ${w}` : null; }
  m = new RegExp(String.raw`^(${DICE}) (.+)$`).exec(s);
  if (m && m[1] === "1" && COUNTED[m[2].replace(/s$/, "")]) return `1 ${COUNTED[m[2].replace(/s$/, "")]}`;
  if (m && COUNTED[m[2]]) return `${m[1]} ${COUNTED[m[2]]}`;
  if (m && COUNTED[m[2] + "s"]) return `${m[1]} ${COUNTED[m[2] + "s"]}`;
  // «Base (material)» o «Base (1d4 vials)», con un paréntesis extra al final si lo hay
  m = /^(.*?)\s*\(([^()]*)\)\s*(\([^()]*\))?\s*$/.exec(s);
  if (m) {
    const q = new RegExp(String.raw`^(${DICE})(?:\s+(\w+))?$`).exec(m[2].trim());
    // Un nombre propio con cantidad («Mithral (1d6 units)»): el nombre queda, la unidad se traduce.
    const base = BASE[m[1]] ?? ONE[m[1]] ?? (q && q[2] && !m[3] ? m[1] : null);
    if (base == null) return null;
    let inner;
    if (q) inner = q[2] ? `${q[1]} ${UNIT[q[2].toLowerCase()] ?? q[2]}` : q[1];
    else inner = MAT[m[2].toLowerCase()] ?? m[2];
    const extra = m[3] ? ` ${m[3].replace(/\(([^()]*)\)/, (_, x) => `(${MAT[x.toLowerCase()] ?? x})`)}` : "";
    return `${base} (${inner})${extra}`;
  }
  return BASE[s] ?? null;
}
