"""Lleva a data/bestiary.json lo que la auditoría de habitantes encontró en el libro (cap. 5, pp. 253-417).
Entrada: la salida de tools/build_review_inhabitants.py (en /mnt/project-files/revision-privada/habitantes/).
Uso: python tools/apply_bestiary_audit.py <habitantes.json> data/bestiary.json

- Los datos de una línea (ST, AL, Speed, Weaknesses, L&Y...) quedan con el texto entero del libro, no la 1.ª frase.
- Añade lo que faltaba: Savings, Vulnerabilities, debilidades y botín con nombre, ataques sin dados, Butler touch...
- Nuevos campos estructurados para la ficha de la sala: attacks, specials, weaknesses, loot, notes, relics, gifts.
- Attacks y Special siguen como lista de textos (los usan la Referencia y el buscador).
- La descripción en cursiva NO entra: es texto narrativo íntegro y va solo cifrado en /review/.
- Black King, Red Queen y Serpent Sun entran con nostats (el libro deja sus números al Máster)."""
import json, re, sys

src, dst = sys.argv[1:3]
book = json.load(open(src))
web = json.load(open(dst))
items = web["items"]
by_name = {w["name"]: w for w in items}

SIMPLE = ["ST", "Role", "S&T", "AL", "Perception", "Speed", "Armor", "Savings", "Immunities", "Resistances",
          "Vulnerabilities", "Weaknesses", "L&Y", "Chamber"]

def plain(s):
    return re.sub(r"_([^_]*)_", r"\1", s or "").replace("_", "").strip()

def tidy(s):
    s = (s or "").strip()
    s = re.sub(r"\s+([.,;:])", r"\1", s)
    s = re.sub(r"^[.:\s]+", "", s)
    return s

def attack_str(a):
    return f"{a['name']} ({a['type']}) [{a['stats']}]" if a.get("type") else f"{a['name']} [{a['stats']}]"

ORDER = []
gifts = None
for e in book["entries"]:
    if e["name"] == "The Divine Gifts of the Zephyr":
        gifts = [{"name": s["name"], "text": tidy(s["text"])} for s in e["specials"] if s.get("name")]
        continue
    if e["kind"] == "webonly":
        continue
    w = by_name.get(e["name"])
    if w is None:
        w = {"name": e["name"], "family": e["family"], "page": e["page"], "shared": None}
        items.append(w)
        by_name[e["name"]] = w
    if not w.get("family") and e.get("family") and e["family"] != w["name"]:
        w["family"] = e["family"]
    f = e["fields"]
    for k in SIMPLE:
        if f.get(k):
            w[k] = tidy(plain(f[k]))
    if not f.get("Chamber") and e["relics"]:
        ch = next((r["fields"].get("Chamber") for r in e["relics"] if r["fields"].get("Chamber")), None)
        if ch and not w.get("Chamber"):
            w["Chamber"] = tidy(plain(ch))
    # Arreglos de lo que la web tenía mal pegado («: Bonfires», «Table 5.4: ...»)
    for k in ("Chamber", "S&T", "Weaknesses"):
        if isinstance(w.get(k), str):
            w[k] = re.sub(r"\s*Table \d+\.\d+:.*$", "", w[k]).lstrip(": ").strip()
    wl = [{"name": x["name"], "text": tidy(x["text"])} for x in e["weak_list"]]
    ll = [{"name": x["name"], "text": tidy(x["text"])} for x in e["ly_list"]]
    if ll and not f.get("L&Y") and w.get("L&Y") in ("None", None):
        w.pop("L&Y", None)
    if not w.get("Weaknesses") and wl:
        w["Weaknesses"] = "; ".join(x["name"] for x in wl)
    atk = [{k: tidy(v) for k, v in a.items() if v} for a in e["attacks"]]
    sp = [{"name": s.get("name", ""), "text": tidy(s.get("text")), **({"sub": [tidy(x) for x in s["sub"]]} if s.get("sub") else {})}
          for s in e["specials"]]
    if atk:
        w["Attacks"] = [attack_str(a) for a in atk if a.get("stats")] + [a["name"] for a in atk if not a.get("stats") and a.get("name")]
        w["attacks"] = atk
    if sp:
        w["Special"] = [s["name"] for s in sp if s["name"]] or w.get("Special", [])
        w["specials"] = sp
    if wl: w["weaknesses"] = wl
    if ll: w["loot"] = ll
    if e["notes"]: w["notes"] = [tidy(x) for x in e["notes"]]
    if e["relics"]:
        w["relics"] = [{"name": r["name"], "page": r["page"], **{k: re.sub(r"\s*Table \d+\.\d+:.*$", "", tidy(v)).replace(" - ", " ").replace("Capriciousis", "Capricious is") for k, v in r["fields"].items()}} for r in e["relics"]]
    if e["tables"]:
        w["table"] = e["tables"]
    if e["kind"] == "nostats":
        w["nostats"] = True
        w["shared"] = None
    ORDER.append(e["name"])

if gifts and "The Ten Zephyr" in by_name:
    by_name["The Ten Zephyr"]["gifts"] = gifts

# Mismo orden que el libro; lo que solo está en la web (Vaugrelokht) al final.
rank = {n: i for i, n in enumerate(ORDER)}
items.sort(key=lambda x: rank.get(x["name"], 10 ** 6))
web["source"] = ("Datos de juego de The Maze (M. A. Bastarrachea Magnani, Axo stories), cap. 5, pp. 253-417, "
                 "auditados contra el libro el 2026-12-06. Sin la descripción en cursiva.")
json.dump(web, open(dst, "w"), ensure_ascii=False, indent=1)
print(len(items), "criaturas")
