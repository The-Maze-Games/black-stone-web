// Números de los sistemas (pp. 22-25). Script clásico a propósito: lo usan la app (util.js lo importa) y las
// páginas de revisión (/review/, con <script src>). Deja todo en globalThis.BSNums.
(() => {
const KEY = "bs.system";
/**
 * Sección «Agnosticism» del libro (pp. 22-25): el libro escribe dificultades, bonos, distancias y amenazas con
 * palabras; la web pone al lado el número del sistema elegido en la cabecera: D&D 5e, Pathfinder (PFR 1e) o
 * Agnostic, que usa los números de Pathfinder (manual Agnostic V4: «la Dificultad estándar es 15», remite a pp. 22-25).
 * Tabla 1.1 CD · 1.2 bonos · 1.3 amenazas (ataque, PV, CA, resistencia) · 1.4 distancias · velocidad (p. 25).
 * Epic no está en la Tabla 1.1: va entre Legendary y Nearly Impossible como en la 1.3 (28 en 5e, 35 en PFR; Giovani).
 * Low/Moderate/High DC (cap. 5) se leen como Easy/Average/Hard.
 */
const SYSTEMS = ["5e", "pf", "agnostic"];
let SYS = (() => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (v) return v; return JSON.parse(localStorage.getItem("bs.agnostic") ?? "false") ? "agnostic" : "pf"; } catch { return "pf"; } })();
const getSystem = () => SYS;
const setSystem = (s) => { SYS = SYSTEMS.includes(s) ? s : "pf"; };
const is5e = () => SYS === "5e";
const es = () => (typeof document !== "undefined" && document.documentElement.lang === "es");
const DC_5E = { "very easy": 5, "easy": 10, "average": 12, "hard": 18, "very hard": 20, "legendary": 25, "epic": 28, "nearly impossible": "30+" };
const DC_PFR = { "very easy": 5, "easy": 10, "average": 15, "hard": 20, "very hard": 25, "legendary": 30, "epic": 35, "nearly impossible": "40+" };
const DC_ALIAS = { "medium": "average", "low": "easy", "moderate": "average", "high": "hard",
  "muy fácil": "very easy", "baja": "easy", "moderada": "average", "alta": "hard", "fácil": "easy", "media": "average", "difícil": "hard", "muy difícil": "very hard", "legendaria": "legendary", "épica": "epic", "casi imposible": "nearly impossible" };
const dcKey = (g) => { const k = String(g ?? "").toLowerCase(); return DC_ALIAS[k] ?? k; };
const dcNum = (grade) => (is5e() ? DC_5E : DC_PFR)[dcKey(grade)] ?? null;
/** Orden de la CD para los rombos (1 muy fácil … 8 casi imposible). */
const dcStep = (grade) => Object.keys(DC_PFR).indexOf(dcKey(grade)) + 1;
// Tabla 1.3 por categoría: muy baja, baja, moderada, alta, muy alta, legendaria, épica.
const TIERS = ["very low", "low", "moderate", "high", "very high", "legendary", "epic"];
const THREAT = {
  // El libro escribe «+1-» (muy bajo: +1 o menos) y «+30+» (épico: +30 o más); aquí ≤+1 y ≥+30 (Giovani, 2026-12-08: «+1 or less»; el ± es solo de la Tabla 1.2).
  atk: { "5e": ["≤+1", "+2", "+4", "+6", "+8", "+12", "+14"], pf: ["≤+1", "+4", "+6", "+10", "+16", "+24", "≥+30"] },
  hp: ["≤20", "≤40", "≤60", "≤100", "≤150", "≤200", "300+"],
  ac: { "5e": ["<10", "10", "12", "14", "15", "18", "20+"], pf: ["<10", "10", "15", "20", "25", "30", "35+"] },
  res: ["1", "5", "10", "15", "20", "25", "25+"],
};
const tier = (g) => TIERS.indexOf(String(g ?? "").toLowerCase().replace(/^medium$/, "moderate"));
const col = (o) => o[is5e() ? "5e" : "pf"];
/** Bono de ataque de la Tabla 1.3 («Low» → +4 en PFR). */
const atkNum = (g) => (tier(g) >= 0 ? col(THREAT.atk)[tier(g)] : null);
/** Distancia de la Tabla 1.4 («distant» → «>100 ft»). */
const distNum = (g) => DIST[String(g ?? "").toLowerCase()] ?? null;
/** CA y PV de la Tabla 1.3 por categoría («High» → 20 en PFR, «≤100»). */
const acNum = (g) => (tier(g) >= 0 ? col(THREAT.ac)[tier(g)] : null);
const hpNum = (g) => (tier(g) >= 0 ? THREAT.hp[tier(g)] : null);
/** Resistencia de la Tabla 1.3: número en PFR; en 5e la resistencia es «mitad de daño» (mágica: ventaja). */
const RES_ES = { "very low": "muy baja", low: "baja", moderate: "moderada", medium: "moderada", high: "alta", "very high": "muy alta", legendary: "legendaria", epic: "épica" };
const withRes = (s) => String(s ?? "").replace(/\((very low|low|moderate|medium|high|very high|legendary|epic)\)/gi, (m, g) => {
  const w = es() ? RES_ES[g.toLowerCase()] : g;
  return is5e() ? `(${w})` : `(${say(`${w} `, "")}${THREAT.res[tier(g)]})`;
});
const BONUS = { minor: 1, small: 2, medium: 4, big: 6, major: 8, severe: 10 };
const BONUS_ES = { menor: "minor", "pequeño": "small", "pequeña": "small", medio: "medium", mediano: "medium", grande: "big", gran: "big", mayor: "major", severo: "severe" };
const DIST_ES = { "muy cercano": "very close", "cercano": "close", "medio": "medium", "muy largo": "very long", "largo": "long", "lejano": "distant" };
const DIST = { "very close": "5 ft", "close": "10 ft", "shallow": "10 ft", "medium": "30 ft", "long": "50 ft", "wide": "50 ft",
  "very long": "100 ft", "very wide": "100 ft", "very deep": "100 ft", "distant": ">100 ft" };
const SPEED = { "very slow": "<10 ft", "slow": "10–20 ft", "medium": "20–35 ft", "normal": "20–35 ft", "quick": "40–60 ft", "swift": "70–120 ft", "fast": ">120 ft",
  "muy lenta": "<10 ft", "lenta": "10–20 ft", "media": "20–35 ft", "rápida": "40–60 ft", "veloz": "70–120 ft", "muy veloz": ">120 ft" };
/** Velocidades del cap. 5: «Quick, (Fly, Swift)» → «Quick 40–60 ft, (Fly, Swift 70–120 ft)». */
const withSpeed = (s) => String(s ?? "").replace(/(?<![\wáéíóú])(Very Slow|Slow|Medium|Normal|Quick|Swift|Fast|Muy lenta|Lenta|Media|R[aá]pida|Muy veloz|Veloz)(?![\wáéíóú])(?! ?[<>\d])/gi, (m, g) => say(`${m} ${SPEED[g.toLowerCase().replace("rapida", "rápida")]}`, SPEED[g.toLowerCase().replace("rapida", "rápida")]));
const G_EN = "Very Easy|Easy|Average|Medium|Very Hard|Hard|Legendary|Nearly Impossible|Low|Moderate|High|Epic";
const G_ES = "Muy f[aá]cil|F[aá]cil|Media|Muy dif[ií]cil|Dif[ií]cil|Legendaria|[EÉ]pica|Casi imposible|Baja|Moderada|Alta";
const T_EN = "Very Low|Low|Moderate|Very High|High|Legendary|Epic";
const PV_ES = { "muy bajos": 0, "bajos": 1, "moderados": 2, "altos": 3, "muy altos": 4, "legendarios": 5, "épicos": 6 };
const CA_ES = { "muy baja": 0, "baja": 1, "moderada": 2, "alta": 3, "muy alta": 4, "legendaria": 5, "épica": 6 };
const DIST_EN = "very close|close|shallow|medium|long|wide|very long|very wide|very deep|distant";
const DIST_ES_RX = "muy cercan[oa]|cercan[oa]|medi[oa]|muy larg[oa]|larg[oa]|lejan[oa]";
const distOf = (g) => DIST[g.toLowerCase()] ?? DIST[DIST_ES[g.toLowerCase().replace(/a$/, "o")]];
/** «Solo número» (Giovani, 2026-12-07: «a parte del valor quisiera también el número, o solo el número»):
    la palabra del libro se quita y queda el número; «both» deja los dos. */
// 2026-12-07 Giovani: «Siempre son números»: sin botón, siempre solo el número («both» queda para las pruebas).
let MODE = "only";
const getNumMode = () => MODE;
const setNumMode = (m) => { MODE = m === "both" ? "both" : "only"; };
const only = () => MODE === "only";
/** Lo que se escribe: con palabra (`both`) o sin ella (`bare`). */
const say = (both, bare) => (only() ? bare : both);
const NUM_RX = [
  // Tabla 1.1 · «Hard DC» → «Hard DC 20» (solo número: «DC 20»)
  [new RegExp(`\\b(${G_EN}) DC\\b(?! ?\\d)`, "gi"), (m, g) => say(`${m} ${dcNum(g)}`, `DC ${dcNum(g)}`)],
  // «DC Very Hard» → «DC Very Hard 25»
  [new RegExp(`\\bDC (${G_EN})\\b(?! ?\\d)`, "gi"), (m, g) => say(`${m} ${dcNum(g)}`, `DC ${dcNum(g)}`)],
  // «Stamina save negates (Very Hard)» → «(Very Hard DC 25)»; solo tras una salvación, para no tocar «magic (legendary)»
  [new RegExp(`(\\b(?:saves?|saving throws?|negates|halves) )\\((${G_EN})\\)`, "gi"), (m, pre, g) => `${pre}(${say(`${g} DC`, "DC")} ${dcNum(g)})`],
  // «(Very Easy plus the total amount of damage received)» → «(Very Easy DC 5 plus …)»
  [/\((Very Easy|Easy|Average|Hard|Very Hard) plus\b/gi, (m, g) => `(${say(`${g} DC`, "DC")} ${dcNum(g)} plus`],
  // «the DC is Hard» → «the DC is Hard (20)»
  [new RegExp(`\\bDC is (${G_EN})\\b(?! ?\\(?\\d)`, "gi"), (m, g) => say(`${m} (${dcNum(g)})`, `DC is ${dcNum(g)}`)],
  // «Hard SC» (errata del libro) → «Hard SC 20»
  [new RegExp(`\\b(${G_EN}) SC\\b(?! ?\\d)`, "gi"), (m, g) => say(`${m} ${dcNum(g)}`, `DC ${dcNum(g)}`)],
  // «a Hard Mental save», «Very Hard arcana/linguistics check» → «Hard (DC 20) Mental save»
  [new RegExp(`\\b(${G_EN})\\b(?! \\(DC)(?= (?:[A-Za-z/]+ )?(?:saves?|saving throws?|checks?)\\b)`, "gi"), (m, g) => say(`${m} (DC ${dcNum(g)})`, `DC ${dcNum(g)}`)],
  // «(Average DC 15, Easy if you know…)» → «…, Easy 10 if…»
  [new RegExp(`(\\d, )(${G_EN})(?= if\\b)`, "gi"), (m, pre, g) => `${pre}${say(`${g} `, "")}${dcNum(g)}`],
  // «salvación Mental Difícil», «prueba Muy Difícil de…» → «… Difícil 20» (solo número: «… CD 20»)
  [new RegExp(`\\b((?:salvaci[oó]n|prueba)(?: (?!Muy |Casi )[A-Za-zÁÉÍÓÚáéíóú]+)? )(${G_ES}|${G_EN})\\b(?! ?\\d)`, "gi"), (m, pre, g) => say(`${m} ${dcNum(g)}`, `${pre}CD ${dcNum(g)}`)],
  // «CD Difícil» → «CD Difícil 20»
  [new RegExp(`\\bCD (${G_ES})\\b(?! ?\\d)`, "gi"), (m, g) => say(`${m} ${dcNum(g)}`, `CD ${dcNum(g)}`)],
  // «(CD Media 15, Fácil si sabes…)»
  [new RegExp(`(\\d, )(${G_ES})(?= si\\b)`, "gi"), (m, pre, g) => `${pre}${say(`${g} `, "")}${dcNum(g)}`],
  // Tabla 1.3 · «Low HP» → «Low HP ≤40», «(Moderate AC)» → «Moderate AC 15»
  [new RegExp(`\\b(${T_EN}) HP\\b(?! ?[≤<\\d])`, "g"), (m, g) => say(`${m} ${THREAT.hp[tier(g)]}`, `HP ${THREAT.hp[tier(g)]}`)],
  [new RegExp(`\\b(${T_EN}) AC\\b(?! ?[≤<\\d])`, "g"), (m, g) => say(`${m} ${col(THREAT.ac)[tier(g)]}`, `AC ${col(THREAT.ac)[tier(g)]}`)],
  // «PV muy altos» → «PV muy altos ≤150», «CA moderada» → «CA moderada 15»
  [/\bPV (muy bajos|bajos|moderados|altos|muy altos|legendarios|épicos)\b(?! ?[≤<\d])/gi, (m, g) => say(`${m} ${THREAT.hp[PV_ES[g.toLowerCase()]]}`, `PV ${THREAT.hp[PV_ES[g.toLowerCase()]]}`)],
  [/\bCA (muy baja|baja|moderada|alta|muy alta|legendaria|épica)\b(?! ?[≤<\d])/gi, (m, g) => say(`${m} ${col(THREAT.ac)[CA_ES[g.toLowerCase()]]}`, `CA ${col(THREAT.ac)[CA_ES[g.toLowerCase()]]}`)],
  // Tabla 1.2 · «a medium bonus» → «a medium bonus (+4)», «big penalty» → «(−6)»
  [/\b(minor|small|medium|big|major|severe) (bonus(?:es)?|penalty|penalties)\b(?! \()/gi, (m, g, w) => { const n = `${/^p/i.test(w) ? "−" : "+"}${BONUS[g.toLowerCase()]}`; return say(`${m} (${n})`, `${n} ${w}`); }],
  // «bonificador menor», «penalizador pequeño», «gran penalización» → «(+1)», «(−2)», «(−6)»
  [/\b(bonificador|penalizador|penalización|bono)(es)? (menor|pequeño|medio|mediano|grande|mayor|severo)\b(?! \()/gi, (m, w, pl, g) => { const n = `${/^p/i.test(w) ? "−" : "+"}${BONUS[BONUS_ES[g.toLowerCase()]]}`; return say(`${m} (${n})`, `${w}${pl ?? ""} ${n}`); }],
  [/\b(gran|pequeño|pequeña) (bonificador|penalizador|penalización|bono)\b(?! \()/gi, (m, g, w) => { const n = `${/^p/i.test(w) ? "−" : "+"}${BONUS[BONUS_ES[g.toLowerCase()]]}`; return say(`${m} (${n})`, `${w} ${n}`); }],
  // «an edge on» → 5e: ventaja; PFR: bono severo +10 (p. 23)
  [/\b(an edge)(?= (?:on|in|to|with|against)\b)(?! \()/gi, (m) => (is5e() ? say(`${m} (${es() ? "ventaja" : "advantage"})`, "advantage") : say(`${m} (+10)`, "+10"))],
  [/\b(una ventaja)(?= (?:en|para|contra|a|al)\b)(?! \()/gi, (m) => (is5e() ? m : say(`${m} (+10)`, "+10"))],
  // Tabla 1.4 · «medium radius», «Very long cone» → «medium (30 ft) radius»
  [new RegExp(`\\b(${DIST_EN})(?= (?:cone|radius|line|area|range|distance)\\b)`, "gi"), (m, g) => say(`${m} (${distOf(g)})`, distOf(g))],
  // «ranged (distant)», «a distancia (lejana)» → «(distant >100 ft)»
  [new RegExp(`\\b(ranged|reach|a distancia|alcance) \\((${DIST_EN}|${DIST_ES_RX})\\)`, "gi"), (m, w, g) => `${w} (${say(`${g} `, "")}${distOf(g)})`],
  // «distancia media», «radio medio» → «(30 ft)»
  [new RegExp(`\\b(distancia|radio|cono|área|alcance|línea) (${DIST_ES_RX})\\b(?! \\()`, "gi"), (m, w, g) => say(`${m} (${distOf(g)})`, `${w} ${distOf(g)}`)],
];
/** Pone el número del sistema elegido junto a cada categoría escrita con palabras (ver arriba). */
const withNums = (s) => NUM_RX.reduce((t, [rx, f]) => t.replace(rx, f), String(s ?? ""));


globalThis.BSNums = { SYSTEMS, KEY, getSystem, setSystem, getNumMode, setNumMode, acNum, hpNum, distNum, dcNum, dcStep, atkNum, withRes, withSpeed, withNums };
})();
