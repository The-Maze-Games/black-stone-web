/* Ficha de criatura, versión 2 (Giovani, 2026-12-07): primero en /review/habitantes, luego en la app.
   - Hereda lo de su especie (Lyrakien es Azata: inmunidades, resistencias, debilidades y habilidades de Azata).
   - Se lee en el orden de la partida: quién es → números → cómo ataca → qué aguanta → qué sabe hacer → qué pasa al derrotarla.
   - Runas: nivel 1 por defecto; solo se dice el nivel si es mayor.
   Usa los datos y ayudas de la app (data/bestiary.json, traducciones, números del sistema), así se lleva tal cual a la app. */
import { APPEAR } from "./chamber.js";
import { T, lang } from "./i18n.js";
import { acNum, atkNum, distNum, getSystem, h, hpNum, withRes, withSpeed } from "./util.js";
import { classOf, runeName, runesOf, savesOf, sendasOf, skillsOf } from "./incursion.js";

const W = {
  es: {
    family: "Especie", fromFamily: (f) => `Por ser ${f}`, inherited: (f) => `de ${f}`, numbers: "En combate", ac: "CA", hp: "PV",
    speed: "Velocidad", saves: "Salvaciones", senses: "Sentidos", attacks: "Cómo ataca", defenses: "Qué aguanta", immune: "Inmune a",
    resist: "Resiste", vulner: "Vulnerable a", weak: "Puntos débiles", abilities: "Qué sabe hacer", skills: "Competente en",
    defeat: "Al derrotarla", loot: "Deja", title: "Título que se gana", happens: "Qué pasa", where: "Dónde aparece",
    wanderer: "Errante: puede salir en cualquier cámara", bonus: "Bono", reach: "Alcance", area: "Área", cone: "Cono", line: "Línea",
    radius: "Radio", ranged: "A distancia", perTurn: "Por turno", runes: "Runas", runeLv: (n) => `nivel ${n}`, notes: "Notas del libro",
    members: "Criaturas de esta especie", shared: "Lo que comparten todas", nostats: "El libro no da sus números: quedan a criterio del Máster.", suggestH: "Números sugeridos", suggestTxt: (b) => `El libro no da sus números. Estos son una sugerencia para el Máster: salen de lo típico de cada amenaza en el bestiario y cambian al moverla con ‹ › junto a la calavera. Sugerida: ${b}.`, suggestReset: (b) => `Volver a ${b}`,
    relic: "Reliquia", table: "Tabla", lv: "Nv.", none: "Nada especial", dies: "dados de golpe", senda: "Senda", innate: "sin componentes", more: "Seguir leyendo", orig: "Texto original del libro (inglés)", asIn: (n) => `Así lo dice la ficha de ${n}`,
  },
  en: {
    family: "Species", fromFamily: (f) => `As a ${f}`, inherited: (f) => `from ${f}`, numbers: "In combat", ac: "AC", hp: "HP",
    speed: "Speed", saves: "Saves", senses: "Senses", attacks: "How it attacks", defenses: "What it withstands", immune: "Immune to",
    resist: "Resists", vulner: "Vulnerable to", weak: "Weak spots", abilities: "What it can do", skills: "Proficient in",
    defeat: "When defeated", loot: "Leaves", title: "Title earned", happens: "What happens", where: "Where it appears",
    wanderer: "Wanderer: can appear in any chamber", bonus: "Bonus", reach: "Reach", area: "Area", cone: "Cone", line: "Line",
    radius: "Radius", ranged: "Ranged", perTurn: "Per turn", runes: "Runes", runeLv: (n) => `rank ${n}`, notes: "Book notes",
    members: "Creatures of this species", shared: "What they all share", nostats: "The book gives no numbers: they are up to the Maze Master.", suggestH: "Suggested numbers", suggestTxt: (b) => `The book gives no numbers. These are a suggestion for the Maze Master: they follow what is typical for each threat in the bestiary and change when you move it with ‹ › next to the skull. Suggested: ${b}.`, suggestReset: (b) => `Back to ${b}`,
    relic: "Relic", table: "Table", lv: "Lv.", none: "Nothing special", dies: "hit dice", senda: "Path", innate: "no components", more: "Keep reading", orig: "Original book text", asIn: (n) => `As the ${n} card says`,
  },
};
const w = () => W[lang()] ?? W.es;

// Iconos de línea (24×24), del mismo trazo que el resto de la app.
const IC = {
  ac: "M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5Z",
  hp: "M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11Z",
  speed: "M4 18h7l-2 3h-3ZM13 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4ZM9 9l4-1 3 3 3 1-.6 2-3.6-1.2L13 11l-1 3 3 2v5h-2v-4l-3-2-1 3H4v-2h3.5L9 9Z",
  eye: "M12 5C6 5 2 12 2 12s4 7 10 7 10-7 10-7-4-7-10-7Zm0 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm0-2a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
  shield: "M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5Zm0 4 4 1.5V11c0 3-1.7 5.6-4 6.6-2.3-1-4-3.6-4-6.6V7.5Z",
  crack: "M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5Zm1 3-3 5 3 2-2 6 5-7-3-2 2-4Z",
  rune: "M12 2 20 7v10l-8 5-8-5V7Zm0 4-1 5H8l4 7 1-5h3Z",
  grave: "M7 21V9a5 5 0 0 1 10 0v12Zm4-13v3H9v2h2v4h2v-4h2v-2h-2V8Z",
  crown: "M3 8l4 4 5-7 5 7 4-4-2 11H5Z",
  sack: "M9 3h6l-2 3c4 1 7 5 7 9 0 4-3 6-8 6s-8-2-8-6c0-4 3-8 7-9Z",
  map: "M9 4 3 6v14l6-2 6 2 6-2V4l-6 2Zm0 2 6 2v10l-6-2Z",
  sigil: "M12 2l3 7h7l-5.5 4.5 2 7.5L12 16.5 5.5 21l2-7.5L2 9h7Z",
};
const icon = (k, cls = "f-ic") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k]}"/></svg>`;

const DEFEAT_RX = /\b(defeat|kill|killing|killed|slay|slain|dies|die|death|dead|destroy|destroyed)\b/i;
const splitList = (s) => String(s ?? "").replace(/\.$/, "").split(/,\s*(?![^()]*\))|\s+(?:and|y|e)\s+(?![^()]*\))/).map((x) => x.trim()).filter(Boolean);
const cap = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);

/** La cadena de especies: Veteran Raider → Raiders. */
function chainOf(view, st) {
  const out = [];
  let fam = st.family, guard = 0;
  while (fam && guard++ < 4) {
    const f = view.lookup(fam, fam)?.entry;
    if (!f) break;
    out.push(f);
    fam = f.family;
  }
  return out;
}

/** «silent imag-» + nota «_ing_ spells. (Average DC).»: el libro parte la palabra entre columnas. */
const MENDED = new Map(); // texto unido → [cola, nota] originales (las traducciones son de las piezas)
function mendSpecials(st) {
  const sps = (st.specials ?? []).map((x) => ({ ...x, sub: [...(x.sub ?? [])] }));
  const notes = [...(st.notes ?? [])];
  const last = sps.at(-1);
  if (last && notes.length) {
    const tail = last.sub.length ? last.sub.at(-1) : last.text;
    if (/-_?$/.test(tail ?? "") && /^_?[a-z]/.test(notes[0])) {
      const note = notes.shift();
      const joined = (tail.replace(/-(_?)$/, "") + note.replace(/^_/, "")).replace(/_(\s)/, "$1");
      MENDED.set(joined, [tail, note]);
      if (last.sub.length) last.sub[last.sub.length - 1] = joined; else last.text = joined;
    }
  }
  return { sps, notes };
}

/** La ficha de una criatura (HTML). `view` es la ChamberView de la app (datos, traducciones, sello de amenaza).
    opts.desc / opts.desc_es: párrafos de la descripción (en /review/, los del libro; en la app, el resumen propio).
    opts.link(nombre, html, clase): cómo enlazar a otra criatura (en la app abre su ficha; en /review/, un ancla). */
const FAMILY_ES = { Beasts: "Bestia", Raiders: "Incursor", "Veteran Raider": "Incursor veterano", Undead: "No muerto", Mimics: "Mímico", Elemental: "Elemental", Gargoyle: "Gárgola", Golem: "Gólem", Ooze: "Cieno", Myconid: "Micónido", Azata: "Azata", Mazeknights: "Caballero del Laberinto", "The Twelve Punishments": "Los Doce Castigos", "Oktar's Hitmen": "Sicarios de Oktar", "Contract Devil": "Diablo de contrato" };
/** Nombre de una familia de criaturas en el idioma de la página. */
export const familyName = (name, es) => (es ? FAMILY_ES[name] ?? name : name);

export function fichaHtml(view, name, opts = {}) {
  const go = opts.link ?? ((n, inner, cls = "") => `<button type="button" class="f-go ${cls}" data-action="info" data-name="${h(n)}" data-beast="${h(n)}">${inner}</button>`);
  const f = view.lookup(name, name);
  const e = f?.entry;
  if (!e) return "";
  // Sin números en el libro (Giant/Angel Skeletons): los sugeridos para la amenaza que puso el Máster (o la sugerida).
  const st = { ...(view.suggestedStats?.(e) ?? e.stats ?? {}), family: e.family };
  const L = w(), B = T("beast"), es = lang() === "es", agn = getSystem() === "agnostic";
  const tr = (x) => (MENDED.has(x) && lang() === "es" ? MENDED.get(x).map((y) => view.beastEs(y)).join(" ") : view.beastEs(x));
  // «[5e: …] [PFR: …]»: solo la del sistema elegido (Agnostic usa los números de Pathfinder), en letra chica.
  const sysTag = getSystem() === "5e" ? "5e" : "PFR";
  const md = (x) => h(String(tr(x) ?? "")).replace(/_([^_]+)_/g, "<em>$1</em>").replace(/_/g, "")
    .replace(/\s*\[(5e|PFR):\s*([^\]]*)\]/g, (m, sys, body) => (sys === sysTag ? ` <span class="f-sys"><b>${sys === "PFR" ? "Pathfinder" : "D&amp;D 5e"}</b> ${body}</span>` : ""));
  const chain = chainOf(view, st);
  const fname = (fe) => (es ? FAMILY_ES[fe.name] ?? fe.name : fe.name);
  const famTag = (fe) => `<span class="f-from" title="${h(L.inherited(fname(fe)))}">${icon("sigil", "f-from-ic")}${h(fname(fe))}</span>`;
  // «As per the ability of the Crocodile», «as the Adhesive ability of a common mimic», «same innate spells as a Ghaele»:
  // la ficha copia aquí lo que dice la otra criatura, para no depender de que esa salga en la sala (Giovani, 2026-12-07).
  const refOf = (x) => {
    const t = String(x?.text ?? "");
    const m = /as the ([\w' ]+?) ability of an? ([\w' ]+?)[.,]/i.exec(t)
      ?? /(?:as per the (?:ability of the )?|same innate spells as an? )([A-Z][\w' ]+?)(?:'s)?(?: ability| abilities|\.|\s*\(|$)/i.exec(t);
    if (!m) return null;
    const [who, what] = m.length === 3 && /ability of/i.test(m[0]) ? [m[2], m[1]] : [m[1], /innate spells/i.test(m[0]) ? "Innate Magic" : x.name];
    if (!what) return null;
    // «Hitman» encuentra «Common Hitmen»; «Mikite», «Mikites».
    const stem = (n) => n.toLowerCase().replace(/\s*\(.*\)$/, "").replace(/^the /, "").replace(/men\b/g, "man").replace(/s\b/g, "");
    const key = stem(who);
    const all = (view.db?.creatures ?? []).filter((c) => c.name !== e.name);
    const cands = [...all.filter((c) => stem(c.name) === key), ...all.filter((c) => stem(c.name).includes(key)), ...all.filter((c) => c.name.toLowerCase().includes(key))];
    for (const want of [what, who]) for (const c of cands) {
      const s2 = c.stats ?? {};
      for (const list of [s2.specials, s2.attacks, s2.weaknesses]) {
        const it = (list ?? []).find((y) => y.name && y.name.toLowerCase() === String(want).toLowerCase() && !/as per|same innate/i.test(y.text ?? ""));
        if (it) return { c, it };
      }
    }
    return null;
  };
  const refBox = (x) => {
    const r = refOf(x);
    if (!r) return "";
    return `<div class="f-ref"><p class="f-ref-h">${h(L.asIn(r.c.name))} (<span class="page">${h(T("page")(r.c.page))}</span>):</p>
      ${r.it.text ? `<p>${md(r.it.text)}</p>` : ""}${r.it.stats ? `<p class="f-ref-stats">${md(r.it.stats)}</p>` : ""}
      ${r.it.sub?.length ? `<ul class="f-ab-sub">${r.it.sub.map((y) => `<li><span>${md(y)}</span>${runeLine(y)}</li>`).join("")}</ul>` : runeLine(r.it.text ?? "")}</div>`;
  };
  const isGroup = e.stats && !e.family && (view.db?.creatures ?? []).some((c) => c.family === e.name);
  // Un campo: el propio, o el de su especie (marcado).
  const pick = (k) => { if (st[k]) return { v: st[k], from: null }; const fe = chain.find((x) => x.stats?.[k]); return fe ? { v: fe.stats[k], from: fe } : null; };

  // ---------------------------------------------------------------- cabecera
  const sm = view.beastSummary(st);
  // Los Doce Castigos no traen escalón en su ficha: son Archidemonios (amenaza 7 de 7).
  // Sin números en el libro (Giant/Angel Skeletons): la amenaza la pone el Máster y se puede mover (Giovani, 2026-12-08).
  const step = sm.step >= 0 ? sm.step : chain.some((x) => x.name === "The Twelve Punishments") ? 6 : -1;
  const { sps, notes } = mendSpecials(st);
  const allText = [...sps.flatMap((x) => [x.text, ...(x.sub ?? [])]), ...notes];
  const cls = classOf(allText, lang());
  const role = pick("Role");
  const sendas = role ? sendasOf(role.v, lang()) : [];
  const sizeType = pick("S&T");
  const head = `<header class="f-head">
      ${st.suggested && view.threatFlex ? view.threatFlex(e.name, step, st.suggested.base) : step >= 0 ? view.threatSeal(step) : `<div class="f-seal-none">${icon(isGroup ? "sigil" : "grave")}</div>`}
      <div class="f-id">
        <p class="f-kicker">${h(isGroup ? L.family : T("kind").creature ?? "")} · <span class="page">${h(T("page")(e.page))}</span></p>
        <h2 class="f-name">${h(e.name)}</h2>
        ${sizeType ? `<p class="f-type">${md(sizeType.v)}${sizeType.from ? ` ${famTag(sizeType.from)}` : ""}</p>` : ""}
        <p class="f-badges">
          ${chain.map((fe) => go(fe.name, `${icon("sigil", "f-badge-ic")}${h(fname(fe))}`, "f-badge is-family")).join("")}
          ${cls ? `<span class="f-badge is-class"><b>${h(L.lv)} ${cls.level}</b> ${h(cls.name)}</span>` : ""}
          ${(agn ? sendas : role ? splitList(tr(role.v)) : []).map((s) => `<span class="f-badge is-role">${h(s)}</span>`).join("")}
        </p>
      </div>
    </header>`;

  // ---------------------------------------------------------------- números
  const armor = pick("Armor"), speed = pick("Speed"), saves = pick("Savings"), perc = pick("Perception");
  const speedTxt = speed ? withSpeed(tr(speed.v)) : "";
  const spMain = speedTxt.split(/\s*\(/)[0], spRest = (/\((.*)\)\s*$/.exec(speedTxt)?.[1] ?? "").replace(/^,\s*/, "");
  const saveList = saves ? (agn ? savesOf(saves.v, lang()) : splitList(tr(saves.v))) : [];
  const stone = (k, lab, big, sub, from) => (big ? `<div class="f-stone is-${k}">${icon(k)}<span class="f-stone-lab">${h(lab)}</span><strong>${big}</strong>${sub ? `<small>${sub}</small>` : ""}${from ? famTag(from) : ""}</div>` : "");
  const numbers = step >= 0 || armor || speed ? `<section class="f-numbers" aria-label="${h(L.numbers)}">
      ${stone("ac", L.ac, sm.acT ? h(acNum(sm.acT)) : "", armor ? md((tr(armor.v) !== armor.v ? String(tr(armor.v)) : String(tr(String(armor.v).replace(/\s*\([^)]*\)\s*$/, "")))).replace(/\s*\((?:CA|AC)?[^)]*\)\s*$/i, "")) : "", armor?.from)}
      ${stone("hp", L.hp, sm.hpT ? h(hpNum(sm.hpT)) : "", sm.dice ? `${md(sm.dice)} ${h(L.dies)}` : "", null)}
      ${stone("speed", L.speed, h(spMain), spRest ? h(spRest) : "", speed?.from)}
      ${saveList.length ? `<div class="f-stone is-saves">${icon("shield")}<span class="f-stone-lab">${h(L.saves)}</span><p class="f-saves">${saveList.map((s) => `<span>${h(s)}</span>`).join("")}</p>${saves.from ? famTag(saves.from) : ""}</div>` : ""}
    </section>` : "";
  const senses = perc ? `<p class="f-senses">${icon("eye")}<span class="f-senses-lab">${h(L.senses)}</span>${splitList(tr(perc.v)).map((s) => `<span class="f-chip">${h(cap(s))}</span>`).join("")}${perc.from ? famTag(perc.from) : ""}</p>` : "";

  // ---------------------------------------------------------------- ataques (con lo que su especie explica de ellos)
  const famAtks = chain.flatMap((fe) => (fe.stats?.attacks ?? []).filter((a) => a.name).map((a) => ({ ...a, from: fe })));
  const own = (st.attacks ?? []).map((a) => {
    const fa = famAtks.find((x) => x.name === a.name);
    return fa && !a.text && fa.text ? { ...a, text: fa.text, from: fa.from } : a;
  });
  // Las de la especie que valen para todas (Golem «Magic weapon», Myconid «Spore Cloud»); las de Bestias son «algunas tienen», van solo si la tiene.
  // Con números sugeridos, sus ataques ya están completos: no se le suman los de su especie (la Hoja del Skeleton común).
  const extra = st.suggested ? [] : famAtks.filter((x) => !own.some((a) => a.name === x.name) && !(x.from.stats?.attacks ?? []).some((y) => !y.name && /several/i.test(y.text ?? "")));
  const attack = (a) => {
    if (!a.stats) return `<li class="f-atk is-rule"><p class="f-atk-name">${md(a.name)}${a.type ? ` <em>${md(a.type)}</em>` : ""}${a.from ? famTag(a.from) : ""}</p>${a.text ? `<p class="f-atk-note">${md(a.text)}</p>` : ""}${refBox(a)}</li>`;
    let s2 = a.stats, ma = "";
    const mm = /[.,]?\s*Ma\s*:\s*(\w+)\s*$/i.exec(s2);
    if (mm) { ma = { two: "2", three: "3", four: "4" }[mm[1].toLowerCase()] ?? mm[1]; s2 = s2.slice(0, mm.index); }
    const parts = s2.split(/,\s*/).filter(Boolean);
    const isArea = /area|cone|line|radius/i.test(parts[0] ?? "");
    const bonus = isArea ? "" : parts.shift();
    const at = parts.findIndex((y) => /\d+d\d+|^\d+$/.test(y.trim()));
    let die = "", tail = "";
    if (at >= 0) {
      const dm = /\d+d\d+(?:\s*[+−-]\s*\d+(?!d))?|^\d+$/.exec(parts[at].trim());
      die = dm[0]; tail = parts[at].trim().replace(dm[0], "").replace(/^[\s.,;]+/, "");
      parts.splice(at, 1);
    }
    const where = parts.join(", ");
    const dw = /\b(very close|close|shallow|medium|very long|long|wide|distant)\b/i.exec(where)?.[1];
    const shape = isArea ? (/cone/i.test(where) ? L.cone : /line/i.test(where) ? L.line : /radius/i.test(where) ? L.radius : L.area) : /ranged/i.test(where) ? L.ranged : L.reach;
    const reach = dw && distNum(dw) ? distNum(dw) : tr(where);
    const cells = [[L.bonus, atkNum(bonus) ?? (bonus ? tr(bonus) : "")], [shape, where ? reach : ""], [L.perTurn, ma ? `×${ma}` : ""]].filter(([, v]) => v);
    const note = [tr(tail), tr(a.text)].filter(Boolean).join(". ");
    return `<li class="f-atk${isArea ? " is-area" : ""}">
      <div class="f-atk-top"><p class="f-atk-name">${md(a.name)}${a.type ? ` <em>${md(a.type)}</em>` : ""}${a.from ? famTag(a.from) : ""}</p>${die ? `<strong class="f-die">${h(die)}</strong>` : ""}</div>
      ${cells.length ? `<dl class="f-atk-cells">${cells.map(([k, v]) => `<div><dt>${h(k)}</dt><dd>${md(v)}</dd></div>`).join("")}</dl>` : ""}
      ${note ? `<p class="f-atk-note">${md(note)}</p>` : ""}${refBox(a)}</li>`;
  };
  const attacks = own.length || extra.length ? `<section class="f-sec f-attacks"><h3 class="f-h">${h(L.attacks)}</h3><ul class="f-atks">${[...own, ...extra].map(attack).join("")}</ul></section>` : "";

  // ---------------------------------------------------------------- defensas (propias + de su especie)
  const defRow = (k, lab, cls) => {
    const items = [];
    for (const [src, fe] of [[st, null], ...chain.map((x) => [x.stats ?? {}, x])]) {
      const vals = [src[k]];
      // El Gólem trae su resistencia como habilidad («Resistance: magic (legendary)»): va con las demás.
      if (k === "Resistances") for (const x of src.specials ?? []) if (/^resistances?$/i.test(x.name ?? "")) vals.push(x.text);
      for (const v of vals) {
        if (!v || /^none\.?$/i.test(v)) continue;
        const txt = k === "Resistances" ? withRes(tr(v)) : tr(v);
        for (const it of splitList(txt)) items.push(`<span class="f-chip${fe ? " is-inh" : ""}">${md(it)}${fe ? famTag(fe) : ""}</span>`);
      }
    }
    return items.length ? `<div class="f-def ${cls}"><dt>${h(lab)}</dt><dd>${items.join("")}</dd></div>` : "";
  };
  // Debilidades: las que hablan de derrotarla van a «Al derrotarla».
  const weakItems = [], defeatItems = [];
  for (const [src, fe] of [[st, null], ...chain.map((x) => [x.stats ?? {}, x])]) {
    const list = src.weaknesses?.length ? src.weaknesses.map((x) => ({ name: x.name, text: x.text })) : src.Weaknesses && !/^none\.?$/i.test(src.Weaknesses) ? [{ name: "", text: src.Weaknesses }] : [];
    for (const x of list) (DEFEAT_RX.test(`${x.text}`) && !/overcome|resistance/i.test(x.text) ? defeatItems : weakItems).push({ ...x, from: fe });
  }
  const defs = [defRow("Immunities", L.immune, "is-immune"), defRow("Resistances", L.resist, "is-resist"), defRow("Vulnerabilities", L.vulner, "is-vuln")].join("");
  const weak = weakItems.length ? `<div class="f-weak"><p class="f-weak-h">${icon("crack")}${h(L.weak)}</p><ul>${weakItems.map((x) => `<li>${x.name ? `<b>${md(x.name)}.</b> ` : ""}${md(x.text)}${x.from ? famTag(x.from) : ""}${refBox(x)}</li>`).join("")}</ul></div>` : "";
  const defenses = defs || weak ? `<section class="f-sec f-defenses"><h3 class="f-h">${h(L.defenses)}</h3>${defs ? `<dl class="f-defs">${defs}</dl>` : ""}${weak}</section>` : "";

  // ---------------------------------------------------------------- habilidades (propias, luego las de su especie)
  function runeLine(txt) {
    const rs = runesOf(txt);
    if (!rs.length) return "";
    // Nivel 1 por defecto (Giovani): el nivel solo se dice si es mayor.
    return `<span class="f-runes">${rs.map((r) => `<span class="f-rune">${icon("rune", "f-rune-ic")}${h(runeName(r.key, lang()))}${r.rank > 1 ? `<i>${h(L.runeLv(r.rank))}</i>` : ""}</span>`).join("")}</span>`;
  }

  const skillTexts = [];
  const ability = (x, fe) => {
    if (!x.name && /proficient/i.test(x.text ?? "")) { skillTexts.push([x.text, fe]); return ""; }
    if (/^resistances?$/i.test(x.name ?? "")) return "";
    const spell = (x.sub ?? []).some((y) => /_[^_]+_/.test(y));
    return `<li class="f-ab${spell ? " is-magic" : ""}${fe ? " is-inh" : ""}">
      ${x.name ? `<p class="f-ab-name">${md(x.name)}${fe ? famTag(fe) : ""}</p>` : ""}
      ${x.text ? `<p class="f-ab-text">${md(x.text)}</p>` : ""}
      ${x.sub?.length ? `<ul class="f-ab-sub">${x.sub.map((y) => `<li><span>${md(y)}</span>${runeLine(y)}</li>`).join("")}</ul>` : runeLine(x.text)}
      ${refBox(x)}
    </li>`;
  };
  const ownAb = sps.map((x) => ability(x, null)).join("");
  const famAb = chain.map((fe) => {
    const list = (fe.stats?.specials ?? []).map((x) => ability(x, fe)).join("");
    return list ? `<p class="f-sub-h">${icon("sigil", "f-sub-ic")}${h(L.fromFamily(fname(fe)))}</p><ul class="f-abs">${list}</ul>` : "";
  }).join("");
  const skills = skillsOf(skillTexts.map(([t]) => t), lang());
  const skillRow = skills.length ? `<p class="f-skills"><span>${h(L.skills)}</span>${skills.map((s) => `<span class="f-chip">${h(s)}</span>`).join("")}${skillTexts.every(([, fe]) => fe) ? famTag(skillTexts[0][1]) : ""}</p>` : "";
  const gifts = (st.gifts ?? []).length ? `<ul class="f-abs">${st.gifts.map((x) => ability(x, null)).join("")}</ul>` : "";
  const abilities = ownAb || famAb || skillRow || gifts ? `<section class="f-sec f-abilities"><h3 class="f-h">${h(L.abilities)}</h3>${skillRow}${ownAb ? `<ul class="f-abs">${ownAb}</ul>` : ""}${gifts}${famAb}</section>` : "";

  // ---------------------------------------------------------------- al derrotarla
  const ly = pick("L&Y"), stt = pick("ST");
  const lootOwn = st.loot ?? [];
  const famLy = chain.filter((fe) => fe.stats?.["L&Y"] && ly?.from !== fe && st["L&Y"]);
  const defeatCells = [
    ly || lootOwn.length ? `<div class="f-def-cell is-loot">${icon("sack")}<p class="f-def-lab">${h(L.loot)}</p>
      ${ly ? `<p>${md(ly.v)}${ly.from ? famTag(ly.from) : ""}</p>` : ""}
      ${famLy.map((fe) => `<p class="is-inh">${md(fe.stats["L&Y"])}${famTag(fe)}</p>`).join("")}
      ${lootOwn.length ? `<ul>${lootOwn.map((x) => `<li><b>${md(x.name)}.</b> ${md(x.text)}</li>`).join("")}</ul>` : ""}</div>` : "",
    stt ? `<div class="f-def-cell is-title">${icon("crown")}<p class="f-def-lab">${h(L.title)}</p><p>${md(stt.v)}${stt.from ? famTag(stt.from) : ""}</p></div>` : "",
    defeatItems.length ? `<div class="f-def-cell is-happens">${icon("grave")}<p class="f-def-lab">${h(L.happens)}</p>${defeatItems.map((x) => `<p>${x.name ? `<b>${md(x.name)}.</b> ` : ""}${md(x.text)}${x.from ? famTag(x.from) : ""}</p>`).join("")}</div>` : "",
  ].filter(Boolean);
  const defeat = defeatCells.length ? `<section class="f-defeat"><h3 class="f-h">${icon("grave", "f-h-ic")}${h(L.defeat)}</h3><div class="f-defeat-grid">${defeatCells.join("")}</div></section>` : "";

  // ---------------------------------------------------------------- dónde, reliquias, tablas, notas
  const ch = pick("Chamber");
  const where = ch ? `<p class="f-where">${icon("map")}<span class="f-where-lab">${h(L.where)}</span>${/^wanderer$/i.test(ch.v.trim()) ? h(L.wanderer) : md(ch.v)}</p>` : "";
  const relics = (st.relics ?? []).map((r) => `<aside class="f-relic"><p class="f-relic-kind">${h(L.relic)}${r.Category ? ` · ${md(r.Category)}` : ""}${r.Rarity ? ` · ${md(r.Rarity)}` : ""} · ${h(T("page")(r.page))}</p><h4>${md(r.name)}</h4>${r.Description ? `<p>${md(r.Description)}</p>` : ""}</aside>`).join("");
  const table = st.table?.length ? rollTable(st.table, md, go) : "";
  const noteHtml = notes.filter((x) => !/^Table 5\.\d/.test(x)).length ? `<details class="f-notes"><summary>${h(L.notes)}</summary>${notes.map((x) => `<p>${md(x)}</p>`).join("")}</details>` : "";
  const members = isGroup ? `<section class="f-sec"><h3 class="f-h">${h(L.members)}</h3><p class="f-members">${view.db.creatures.filter((c) => c.family === e.name).map((c) => go(c.name, h(c.name))).join("")}</p></section>` : "";
  // El aviso: el libro no los da; son sugeridos, siguen la amenaza y se vuelve a la sugerida con un toque.
  const sgd = st.suggested;
  const nost = sgd ? `<section class="f-suggest">${icon("sigil", "f-suggest-ic")}<div><p class="f-suggest-h">${h(L.suggestH)}</p>
      <p>${h(L.suggestTxt(B.threat[sgd.base]))}</p>
      ${sgd.step !== sgd.base ? `<button type="button" class="quiet f-suggest-reset" data-action="threat-reset" data-name="${h(e.name)}">${h(L.suggestReset(B.threat[sgd.base]))}</button>` : ""}</div></section>`
    : st.nostats ? `<p class="f-nostats">${h(L.nostats)}</p>` : "";

  // La descripción del libro (Giovani, 2026-12-07): bajo el nombre, como la voz del libro. El primer párrafo a la vista;
  // si es larga, el resto se despliega. Solo en /review/ (va cifrada: el texto íntegro no entra en claro al repo).
  // En español se lee la traducción (desc_es, también cifrada); el original queda plegado debajo.
  // En la app no va el texto del libro (repo público): va un resumen propio (data/bestiary-summary.json).
  const sum = opts.desc ? null : view.beastSum?.[e.name];
  // El resumen puede ser un texto o varios párrafos.
  const descEn = (opts.desc ?? [].concat(sum?.en ?? [])).filter(Boolean);
  const descEs = (opts.desc_es ?? [].concat(sum?.es ?? [])).filter(Boolean);
  const desc = es && descEs.length ? descEs : descEn;
  const plain = (x) => h(String(x)).replace(/_([^_]+)_/g, "<em>$1</em>").replace(/_/g, "");
  // Toda la descripción a la vista (Giovani, 2026-12-07: sin «Seguir leyendo»); letra capital en el primer párrafo.
  const lore = desc.length ? `<section class="f-lore">
      ${desc.map((x, i) => `<p${i ? "" : ` class="f-lore-lead"`}>${plain(x)}</p>`).join("")}
      ${opts.desc && desc !== descEn && descEn.length ? `<details class="f-lore-orig"><summary>${h(L.orig)}</summary>${descEn.map((x) => `<p>${plain(x)}</p>`).join("")}</details>` : ""}
    </section>` : "";

  return `<article class="f-card${step >= 0 ? "" : " is-plain"}${isGroup ? " is-group" : ""}${st.suggested ? " is-suggested" : ""}" style="--t:${Math.max(step, 0)}">
    ${head}${lore}${nost}
    ${APPEAR[e.name] ? `<section class="f-appear"><p class="f-def-lab">${h(B.appear)}</p><p>${md(APPEAR[e.name][lang()] ?? APPEAR[e.name].en)}</p></section>` : ""}
    ${numbers}${senses}
    <div class="f-cols"><div class="f-main">${attacks}${abilities}</div><div class="f-side">${defenses}${where}</div></div>
    ${members}${defeat}${relics}${table}${noteHtml}
  </article>`;
}

export const slugOf = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function rollTable(rowsIn, md, go) {
  const rows = rowsIn.filter((x) => !/^\|\s*-/.test(x)).map((x) => x.split("|").slice(1, -1).map((c) => c.trim()));
  const [hd, ...bd] = rows;
  const RANGE = /^\d{1,2}(?:\s*-\s*\d{1,2})?$/;
  const pairs = [];
  for (const r of bd.filter((r) => r.join("|") !== hd.join("|"))) for (let i = 0; i + 1 < r.length; i += 2) if (r[i] && r[i + 1]) pairs.push([r[i], r[i + 1]]);
  if (pairs.length && pairs.every(([, rg]) => RANGE.test(rg))) {
    const start = (x) => { const n = parseInt(x, 10); return n === 0 ? 100 : n; };
    pairs.sort((a, b) => start(a[1]) - start(b[1]));
    const die = hd.find((c) => /^d\d*%?$/i.test(c)) ?? "";
    return `<section class="f-rolltable"><header><span class="f-rt-die">${h(die)}</span><span>${md(hd[0])}</span></header>
      <ol>${pairs.map(([n, rg]) => `<li><span class="f-rt-range">${h(rg.replace(/\s*-\s*/, "–"))}</span>${go(n, md(n))}</li>`).join("")}</ol></section>`;
  }
  return `<table class="f-table"><thead><tr>${hd.map((c) => `<th>${md(c)}</th>`).join("")}</tr></thead><tbody>${bd.map((r) => `<tr>${r.map((c) => `<td>${md(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

