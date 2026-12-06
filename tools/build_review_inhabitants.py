"""Fichas de habitantes para review/habitantes: lee el capítulo 5 del libro (pp. 253-417 de book-catalog.json, repo piedra-negra)
y las compara con data/bestiary.json. La salida trae texto íntegro: guárdala en /mnt/project-files/revision-privada/habitantes/ y cífrala con tools/review_crypt.py.
Uso: python tools/build_review_inhabitants.py <book-catalog.json> data/bestiary.json <salida.json>"""
import json, re, sys, unicodedata

cat, web_path, out_path = sys.argv[1:4]
book = json.load(open(cat))
P = {p['number']: p['text'] for p in book['pages']}

lines = []
for n in range(253, 418):
    for l in P.get(n, '').split('\n'):
        lines.append((n, l.rstrip()))

KEYS = {'st': 'ST', 'role': 'Role', 's&t': 'S&T', 'al': 'AL', 'perception': 'Perception', 'speed': 'Speed',
        'defenses': 'Defenses', 'armor': 'Armor', 'savings': 'Savings', 'saves': 'Savings', 'saving': 'Savings',
        'immunities': 'Immunities', 'immunity': 'Immunities', 'resistances': 'Resistances', 'vulnerabilities': 'Vulnerabilities',
        'vulnerability': 'Vulnerabilities', 'weaknesses': 'Weaknesses', 'weakness': 'Weaknesses',
        'attacks': 'Attacks', 'special': 'Special', 'l&y': 'L&Y', 'chamber': 'Chamber',
        'category': 'Category', 'rarity': 'Rarity', 'description': 'Description', 'main components': 'Main components'}
SIMPLE = {'ST', 'Role', 'S&T', 'AL', 'Perception', 'Speed', 'Armor', 'Savings', 'Immunities', 'Resistances',
          'Vulnerabilities', 'Chamber', 'Category', 'Rarity', 'Description', 'Main components'}

def clean(s):
    s = s.replace('***', '').replace('**', '')
    s = re.sub(r'(?<!\w)\*([^*]+)\*(?!\w)', r'\1', s)
    s = s.replace('*', '')
    s = re.sub(r'(\w)- (\w)', r'\1\2', s)  # guiones de corte de línea: "unpre- dictable"
    s = re.sub(r'\s+', ' ', s)
    s = re.sub(r'\s+([.,;:])', r'\1', s)
    return s.strip()

def italic_markup(s):
    """Conserva cursivas (nombres de conjuros) como _x_ para la vista."""
    s = s.replace('***', '§B').replace('**', '§B')
    s = re.sub(r'\*([^*]+)\*', r'_\1_', s)
    s = s.replace('§B', '').replace('*', '')
    s = re.sub(r'(\w)- (\w)', r'\1\2', s)
    return re.sub(r'\s+', ' ', s).strip()

KEYLINE = re.compile(r'^(?:-\s*)?\*{2,3}\s*([^*]+?)\s*(?::\s*\*{2,3}|\*{2,3}\s*:|\*{2,3}\s*\.|\.\s*\*{2,3})\s*(.*)$')
ATTACK = re.compile(r'^-\s*\*{3}\s*([^*]+?)\s*\*{3}\s*(\([^)]*\))?\s*(\[.*?\])?\s*(.*)$')

def title(h):
    h = re.sub(r'^#+\s*', '', h).strip()
    num = None
    m = re.match(r'^(\d+[a-z]?)\.\s*(.*)$', h)
    if m:
        num, h = m.group(1), m.group(2)
    return num, h.strip().rstrip('.')

def prep(s):
    m = re.match(r'^(-\s*)?\*{2,5}\s*([A-Za-z&\' ]+?)\s*\*{2,5}\s*_?:_?\s*\*{0,3}\s*(.*)$', s)
    if m and not m.group(3).startswith('('):
        s = '- ***' + m.group(2) + ':*** ' + m.group(3)
    s = re.sub(r'\*{4}\s*:\s*\*', ':***', s)          # ***Death Roll****:*
    s = re.sub(r'\*\*\*\s*\*:\*', ':***', s)
    s = re.sub(r'\*\(([^)*]*)\)\*', r'(\1)', s)            # *(radiant)*
    s = re.sub(r'^- \*\*\*([^*]+)\*\*\* \*([^*]+)\*:', r'- ***\1 \2:***', s)  # ***Natural*** *Siege Weapon*:
    s = re.sub(r'^- \*\*\*Attacks: ([^*]+)\*\*\*', r'- ***Attacks:*** ***\1***', s)
    s = re.sub(r'^- \*\*([A-Z][^*:]+):\*\*', r'- ***\1:***', s)   # **Special:**
    s = re.sub(r'^- \*\*\*\s*(Defenses|Attacks|Special|Perception|Weaknesses|Savings|Saves)\s*\*\*\*\s*:?\s*$', r'- ***\1:***', s)
    return s

entries = []
cur = None
mode = None
pend_heading = None

def new_entry(num, name, level, page):
    global cur, mode
    global last
    last = None
    cur = {"num": num, 'heading': name, 'level': level, 'page': page, 'pages': [page], 'desc': [], 'notes': [],
           'fields': {}, 'attacks': [], 'specials': [], 'weak_list': [], 'ly_list': [], 'relics': [], 'tables': []}
    entries.append(cur)
    mode = None

relic = None
last = None  # último objeto donde pegar continuaciones: (dict, key)
for i, (page, l) in enumerate(lines):
    s = prep(l.strip())
    if cur and page not in cur['pages']:
        cur['pages'].append(page)
    if not s or s.startswith('<!--'):
        continue
    if s.startswith('#'):
        level = len(s) - len(s.lstrip('#'))
        num, name = title(s)
        if level == 5:
            relic = {'name': name, 'fields': {}, 'page': page}
            cur['relics'].append(relic)
            mode = 'relic'
            continue
        relic = None
        # "### SCOUNDREL VETERAN" + "### (BONFIRE HORSE)": un solo encabezado
        if name.startswith('(') and cur and not cur['desc'] and not cur['fields']:
            cur['heading'] += ' ' + name
            continue
        if name in ('A monster compendium of creatures in the Maze', 'Native Creatures', 'THE PIECES'):
            cur = None
            continue
        new_entry(num, name, level, page)
        continue
    if cur is None:
        continue
    if s.startswith('|'):
        cur['tables'].append(s)
        continue
    # Rasgos compartidos en línea: "**ST:** ... **Weaknesses:** None"
    if mode == 'relic':
        m = KEYLINE.match(s)
        if m and m.group(1).lower() in KEYS:
            relic['fields'][KEYS[m.group(1).lower()]] = clean(m.group(2))
            last = (relic['fields'], KEYS[m.group(1).lower()])
            continue
        elif m:
            relic['fields'][clean(m.group(1))] = clean(m.group(2))
            last = (relic['fields'], clean(m.group(1)))
            continue
        if last:
            last[0][last[1]] = (last[0][last[1]] + ' ' + clean(s)).strip()
        continue
    if not s.startswith('-') and s.startswith('*') and not s.startswith('**') and not cur['fields'] and not cur['attacks']:
        cur['desc'].append(clean(s))
        last = (cur, 'desc')
        continue
    m = KEYLINE.match(s)
    if m:
        k, v = m.group(1).strip().rstrip(':'), m.group(2)
        kl = k.lower()
        if kl in KEYS:
            K = KEYS[kl]
            if K in SIMPLE:
                cur['fields'][K] = clean(v)
                last = (cur['fields'], K)
                if K in ('Armor', 'Savings', 'Immunities', 'Resistances', 'Vulnerabilities'):
                    mode = 'defenses'
                else:
                    mode = None
            elif K == 'Defenses':
                mode = 'defenses'
            elif K == 'Attacks':
                mode = 'attacks'
                a2 = ATTACK.match('- ' + v.strip())
                if a2 and (a2.group(2) or a2.group(3)):
                    cur['attacks'].append({'name': clean(a2.group(1)), 'type': clean(a2.group(2) or '').strip('()'),
                                           'stats': clean(a2.group(3) or '').strip('[]'), 'text': italic_markup(a2.group(4))})
                    last = (cur['attacks'][-1], 'text')
                elif clean(v):
                    cur['attacks'].append({'name': '', 'text': italic_markup(v)})
                    last = (cur['attacks'][-1], 'text')
            elif K == 'Special':
                mode = 'special'
                if clean(v):
                    cur['specials'].append({'name': '', 'text': italic_markup(v), 'sub': []})
                    last = (cur['specials'][-1], 'text')
            elif K == 'Weaknesses':
                mode = 'weak'
                cur['fields']['Weaknesses'] = clean(v)
                last = (cur['fields'], 'Weaknesses')
            elif K == 'L&Y':
                mode = 'ly'
                cur['fields']['L&Y'] = clean(v)
                last = (cur['fields'], 'L&Y')
            # una sola línea con varias claves en negrita
            rest = re.findall(r'\*\*([^*:]+):\*\*\s*([^*]+)', v)
            for rk, rv in rest:
                if rk.lower() in KEYS:
                    cur['fields'][KEYS[rk.lower()]] = clean(rv)
                    cur['fields'][K] = clean(v.split('**')[0])
            continue
        # clave con nombre propio: ataque, habilidad, debilidad o botín con nombre
        item = {'name': clean(k), 'text': italic_markup(v)}
        if mode == 'attacks':
            cur['attacks'].append(item); last = (item, 'text')
        elif mode == 'weak':
            cur['weak_list'].append(item); last = (item, 'text')
        elif mode == 'ly':
            cur['ly_list'].append(item); last = (item, 'text')
        else:
            item['sub'] = []
            cur['specials'].append(item); last = (item, 'text')
            if mode != 'special':
                mode = 'special'
        continue
    a = ATTACK.match(s)
    if a and (a.group(2) or a.group(3)):
        item = {'name': clean(a.group(1)), 'type': clean(a.group(2) or '').strip('()'),
                'stats': clean(a.group(3) or '').strip('[]'), 'text': italic_markup(a.group(4))}
        if mode in ('attacks', None, 'defenses'):
            cur['attacks'].append(item)
            mode = 'attacks'
        else:
            cur['specials'].append(dict(item, sub=[]))
        last = (item, 'text')
        continue
    m2 = re.match(r'^-\s*\*{3}([^*]+?)\*{3}\s*(.*)$', s)
    if m2 and mode in ('special', 'attacks', 'weak', 'ly'):
        item = {'name': clean(m2.group(1)).rstrip(':.'), 'text': italic_markup(m2.group(2))}
        if mode == 'attacks': cur['attacks'].append(item)
        elif mode == 'weak': cur['weak_list'].append(item)
        elif mode == 'ly': cur['ly_list'].append(item)
        else: item['sub'] = []; cur['specials'].append(item)
        last = (item, 'text')
        continue
    if s.startswith('-'):
        t = italic_markup(s[1:])
        if mode == 'special' and cur['specials']:
            cur['specials'][-1].setdefault('sub', []).append(t)
            last = None
        elif last:
            obj, key = last
            if isinstance(obj[key], list):
                obj[key].append(clean(s[1:]))
            else:
                obj[key] = (obj[key] + ' ' + t).strip()
        else:
            cur['notes'].append(t)
        continue
    # párrafo suelto
    t = italic_markup(s)
    prev_text = None
    if last:
        obj, key = last
        prev_text = obj[key][-1] if isinstance(obj[key], list) and obj[key] else obj[key] if isinstance(obj[key], str) else None
    cont = prev_text and (t[:1].islower() or prev_text.endswith(('-', ',')))
    if cont:
        if isinstance(obj[key], list):
            obj[key][-1] = (obj[key][-1] + ' ' + clean(s)).strip()
        else:
            obj[key] = (obj[key] + ' ' + t).strip()
    elif not cur['fields'] and not cur['attacks'] and not cur['specials']:
        cur['desc'].append(clean(s)); last = (cur, 'desc')
    else:
        cur['notes'].append(t); last = (cur, 'notes')

# ---------- emparejar con la web ----------
web = json.load(open(web_path))['items']

def norm(s):
    s = unicodedata.normalize('NFKD', s).lower()
    return re.sub(r'[^a-z0-9]', '', s)

ALIAS = {'scoundrelveteranbonfirehorse': 'bonfirehorse', 'bonfireleaderbonfirekingorqueen': 'bonfirekingorqueen',
         'contractdevilredbishop': 'redbishop', 'stonegazetheblackqueen': 'theblackqueen',
         'thebloodknighttheredking': 'theredking', 'veteranraider': 'veteranraider', 'tenzephyr': 'thetenzephyr',
         'theserpentsunarchfiendofimbalance': 'theserpentsunarchfiendofimbalance'}
webmap = {norm(w['name']): w for w in web}
used = set()

def fam_of(e, idx):
    """Familia: el último encabezado 'padre' (número sin letra) antes de una subentrada."""
    return None

for e in entries:
    key = ALIAS.get(norm(e['heading']), norm(e['heading']))
    w = webmap.get(key)
    e['web'] = w
    if w:
        used.add(norm(w['name']))
        e['name'] = w['name']
    else:
        e['name'] = e['heading'].title() if e['heading'].isupper() else e['heading']

# familia por estructura de numeración
parent = None
for e in entries:
    n = e['num'] or ''
    if re.fullmatch(r'\d+', n):
        parent = e
        e['family'] = None
    elif re.fullmatch(r'\d+[a-z]', n) or e['level'] >= 4:
        e['family'] = parent['name'] if parent else None
    else:
        e['family'] = parent['name'] if parent and e['heading'].upper().endswith(')') and 'VETERAN' in e['heading'].upper() else None
    if e['web'] and e['web'].get('family') is not None:
        e['family'] = e['web']['family']

missing_web = [w['name'] for w in web if norm(w['name']) not in used]

# ---------- auditoría ----------
def n2(s):
    s = (s or '').lower()
    s = re.sub(r'[_*]', '', s)
    s = re.sub(r'\s+', ' ', s)
    return re.sub(r'[^a-z0-9]', '', s)

FIELDS = ['ST', 'Role', 'S&T', 'AL', 'Perception', 'Speed', 'Armor', 'Savings', 'Immunities', 'Resistances',
          'Weaknesses', 'L&Y', 'Chamber']
for e in entries:
    issues = []
    w = e['web']
    if not w:
        issues.append({'kind': 'missing', 'msg': 'No está en el bestiario de la web.'})
        e['audit'] = issues
        continue
    if w.get('page') not in e['pages'] and w.get('page') != e['page']:
        issues.append({'kind': 'page', 'field': 'page', 'web': w.get('page'), 'book': e['page']})
    for f in FIELDS:
        b = e['fields'].get(f)
        if f == 'Weaknesses' and not b and e['weak_list']:
            b = '; '.join(f"{x['name']}: {clean(x['text'])}" for x in e['weak_list'])
        if f == 'L&Y' and e['ly_list']:
            b = ((b or '') + ' ' + ' '.join(f"{x['name']}: {clean(x['text'])}" for x in e['ly_list'])).strip()
        v = w.get(f)
        if b and not v:
            issues.append({'kind': 'absent', 'field': f, 'book': b})
        elif v and not b:
            rel = [r['fields'].get(f) for r in e['relics'] if r['fields'].get(f)]
            if rel and any(n2(x).startswith(n2(v)) or n2(v).startswith(n2(x)) for x in rel):
                issues.append({'kind': 'from-relic', 'field': f, 'web': v, 'book': rel[0]})
            else:
                issues.append({'kind': 'extra', 'field': f, 'web': v})
        elif b and v and n2(b) != n2(v) and not n2(b).startswith(n2(v)):
            issues.append({'kind': 'diff', 'field': f, 'web': v, 'book': b})
        elif b and v and n2(b) != n2(v):
            issues.append({'kind': 'short', 'field': f, 'web': v, 'book': b})
    # ataques
    wa = [n2(x.split('(')[0].split('[')[0]) for x in w.get('Attacks', [])]
    ba = [n2(x['name']) for x in e['attacks'] if x.get('stats')]
    for x in e['attacks']:
        if x.get('stats') and n2(x['name']) not in wa:
            issues.append({'kind': 'attack-missing', 'field': 'Attacks', 'book': f"{x['name']} ({x.get('type','')}) [{x['stats']}]"})
    for wx in w.get('Attacks', []):
        nm = n2(wx.split('(')[0].split('[')[0])
        bx = next((x for x in e['attacks'] if n2(x['name']) == nm), None)
        if not bx:
            issues.append({'kind': 'attack-extra', 'field': 'Attacks', 'web': wx})
        elif bx.get('stats') and n2(bx['stats']) not in n2(wx):
            issues.append({'kind': 'attack-diff', 'field': 'Attacks', 'web': wx, 'book': f"{bx['name']} ({bx.get('type','')}) [{bx['stats']}]"})
    ws = [n2(x) for x in w.get('Special', [])]
    for x in e['specials']:
        if x['name'] and n2(x['name']) not in ws:
            issues.append({'kind': 'special-missing', 'field': 'Special', 'book': x['name']})
    bs = [n2(x['name']) for x in e['specials']]
    for x in w.get('Special', []):
        if n2(x) not in bs:
            issues.append({'kind': 'special-extra', 'field': 'Special', 'web': x})
    e['audit'] = issues

def tidy(t):
    return re.sub(r'^[.\s]+', '', t or '').strip()
for e in entries:
    for lst in (e['attacks'], e['specials'], e['weak_list'], e['ly_list']):
        for x in lst:
            x['text'] = tidy(x.get('text'))
    p = e['page']
    e['part'] = 'native' if p < 336 else 'pieces' if p < 376 else 'punishments' if p < 413 else 'zephyr'
    if e['part'] == 'punishments' and e['num']:
        e['family'] = 'The Twelve Punishments'
    if e['part'] == 'zephyr' and e['num']:
        e['family'] = 'The Ten Zephyr'
        e['kind'] = 'rules'
    if e['heading'].startswith('THE SERPENT SUN'):
        e['name'] = 'The Serpent Sun, Archfiend of Imbalance'
    if e['heading'].startswith('THE DIVINE GIFTS'):
        e['name'] = 'The Divine Gifts of the Zephyr'
        e['audit'] = [i for i in e['audit'] if i['kind'] != 'missing']
for e in entries:
    e.setdefault('kind', 'group' if any(x['family'] == e['name'] for x in entries) else 'creature')
    if not e['fields'] and not e['attacks'] and e['kind'] == 'creature' and e['desc']:
        e['kind'] = 'nostats'
for w in web:
    if w['name'] in missing_web:
        entries.append({'num': None, 'heading': w['name'], 'name': w['name'], 'family': None, 'part': 'chambers', 'kind': 'webonly',
                        'web': w, 'level': 3, 'page': w.get('page'), 'pages': [w.get('page')], 'desc': [], 'notes': [], 'fields': {},
                        'attacks': [], 'specials': [], 'weak_list': [], 'ly_list': [], 'relics': [], 'tables': [],
                        'audit': [{'kind': 'webonly', 'msg': 'Solo está en la web: el capítulo 5 no la trae.'}]})
out = {'source': 'The Maze, cap. 5 «Inhabitants of the Maze», pp. 253-417 (book-catalog.json)',
       'web_only': missing_web, 'entries': []}
for e in entries:
    out['entries'].append({k: e[k] for k in ('num', 'heading', 'name', 'family', 'part', 'kind', 'web', 'level', 'page', 'pages', 'desc', 'notes',
                                              'fields', 'attacks', 'specials', 'weak_list', 'ly_list', 'relics', 'tables', 'audit')})
json.dump(out, open(out_path, 'w'), ensure_ascii=False, indent=1)
print(len(entries), 'entradas; solo en la web:', missing_web)
from collections import Counter
print(Counter(i['kind'] for e in entries for i in e['audit']))
