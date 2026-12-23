# Extrait le texte du SRD 5.2.1 des PDF officiels (CC-BY-4.0), en français puis en anglais, vers src/donnees/srd-texte.json et src/donnees/srd-texte-en.json.
# Usage : pip install pymupdf, puis python scripts/srd-texte.py <FR_SRD_CC_v5.2.1.pdf> <SRD_CC_v5.2.1.pdf>
# Les deux PDF ont la même maquette : seuls les mots de `LANGUES` changent. `scripts/srd-paires.json` relie les articles que ni le nom anglais ni l'ordre ne relient.
# Le PDF n'a ni titres ni tableaux balisés : ils se déduisent des polices, des positions et des fonds gris.
import json
import re
import sys
import unicodedata
from collections import Counter
from pathlib import Path

import pymupdf

RACINE = Path(__file__).resolve().parent.parent
GRIS_MIN = 0.85

# Mots que l'extraction cherche dans chaque PDF. Les rayons (« Sorts », « Monstres ») gardent leur nom français : ce sont des clés du jeu.
LANGUES = {
    'fr': {
        'groupe': r'(?=—|Distance parcourue par)[— ]*(.*?)[— ]*$',
        'frequence': r'À volonté|\d+/jour|\d+(–\d+)?\.',
        'numero': r'\d+\.\s',
        'aptitudes': r'Aptitudes d',
        'niveau1': 'Niveau 1 :',
        'caracs': 'FOR|DEX|CON|INT|SAG|CHA',
        'lignes_carac': ('Valeur', 'Mod.', 'JS'),
        'fp': r'\*\*FP\*\*\s([\d/]+)', 'fp_sous': 'FP ',
        'prix': r'(.*?)[ \xa0]\((\d.*|variable|gratuit.*)\)$',
        'sous_classe': 'Sous-classe|Liste|Options',
        'origines': 'Origines des personnages', 'animaux': 'Animaux', 'historiques': 'Historiques', 'especes': 'Espèces', 'dons': 'Dons',
        'sorts': 'Description des sorts', 'objets': 'Objets magiques de A à Z', 'definitions': 'Définitions des règles', 'desc_dons': 'Description des dons',
        'desc_historiques': 'Description des historiques', 'desc_especes': 'Description des espèces',
        'materiel': 'Matériel d’aventurier', 'tables_equipement': ('Armes', 'Armures', 'Matériel d’aventurier'),
        'rayons_equipement': ('Propriétés', 'Propriétés botte', 'Outils d’artisan', 'Autres outils'),
        'entiers': {'Éléments d’historique', 'Éléments d’une espèce', 'Éléments d’un don', 'Conventions relatives au glossaire'},
        'partie': {'Comment jouer': 'Règles', 'Création de personnage': 'Règles', 'Classes': 'Classes', 'Équipement': 'Équipement', 'Sorts': 'Règles', 'Dons': 'Dons', 'Glossaire de règles': 'Glossaire', 'Boîte à outils ludique': 'Règles', 'Objets magiques': 'Règles', 'Monstres': 'Règles', 'Monstres de A à Z': 'Monstres', 'Animaux': 'Monstres', 'Origines des personnages': 'Règles'},
    },
    'en': {
        'groupe': r'(?=—|Distance Traveled)[— ]*(.*?)[— ]*$',
        'frequence': r'At Will|\d+/Day|\d+(–\d+)?\.',
        'numero': r'\d+[.:]\s',
        'aptitudes': r'\w+ Features$',
        'niveau1': 'Level 1:',
        'caracs': 'STR|DEX|CON|INT|WIS|CHA',
        'lignes_carac': ('Score', 'Mod.', 'Save'),
        'fp': r'\*\*CR\*\*\s([\d/]+)', 'fp_sous': 'CR ',
        'prix': r'(.*?)[ \xa0]\((\d.*|varies|free.*)\)$',
        'sous_classe': r'\w+ (Subclass|Spell List)|.* Options$',
        'origines': 'Character Origins', 'animaux': 'Animals', 'historiques': 'Backgrounds', 'especes': 'Species', 'dons': 'Feats',
        'sorts': 'Spell Descriptions', 'objets': 'Magic Items A–Z', 'definitions': 'Rules Definitions', 'desc_dons': 'Feat Descriptions',
        'desc_historiques': 'Background Descriptions', 'desc_especes': 'Species Descriptions',
        'materiel': 'Adventuring Gear', 'tables_equipement': ('Weapons', 'Armor', 'Adventuring Gear'),
        'rayons_equipement': ('Properties', 'Mastery Properties', 'Artisan’s Tools', 'Other Tools'),
        'entiers': {'Parts of a Background', 'Parts of a Species', 'Parts of a Feat', 'Glossary Conventions'},
        'partie': {'Playing the Game': 'Règles', 'Character Creation': 'Règles', 'Classes': 'Classes', 'Equipment': 'Équipement', 'Spells': 'Règles', 'Feats': 'Dons', 'Rules Glossary': 'Glossaire', 'Gameplay Toolbox': 'Règles', 'Magic Items': 'Règles', 'Monsters': 'Règles', 'Monsters A–Z': 'Monstres', 'Animals': 'Monstres', 'Character Origins': 'Règles'},
    },
}
MOTS = LANGUES['fr']


def police(s):
    return s['font'], round(s['size'], 1)


def nature(s):
    f, t = police(s)
    if f == 'GillSans-SemiBold' and t in (26.0, 18.0, 14.0, 14.8, 12.0, 10.5):
        return {26.0: 'h1', 18.0: 'h2', 14.0: 'h3', 14.8: 'profil', 12.0: 'h4', 10.5: 'titre'}[t]
    if f == 'GillSans' and t == 12.0:
        return 'section'
    # Le titre « Acid Splash » est en petites capitales dans le PDF anglais.
    if f == 'GillSans-SemiBold-SC700' and s['color'] == 0x8C2220:
        return 'h4'
    if f == 'GillSans-Bold-SC700' or f == 'GillSans-SemiBold-SC700' and t == 11.0:
        return 'encadre'
    if f.startswith('GillSans') and t in (6.0,) or t in (9.8,) or f.endswith('SC700'):
        return 'carac'
    if f == 'Cambria-Italic' and t in (10.0, 5.8):
        return 'chapeau'
    if f.startswith('ScalaSans'):
        return 'note'
    if f.startswith('Optima'):
        return 'profilt' if t in (9.0, 5.2) and s['color'] == 0x540000 else 'optima'
    if f.startswith('GillSans'):
        return 'note' if t in (9.0, 8.0) else 'gill'
    return 'corps'


def lignes(page):
    """Morceaux de ligne : x, y de la ligne de base, x de fin, nature, spans."""
    r = []
    for b in page.get_text('dict')['blocks']:
        for l in b.get('lines', []):
            spans = [s for s in l['spans'] if s['text']]
            if not spans or spans[0]['color'] == 0x808285:
                continue
            principal = max(spans, key=lambda s: len(s['text'].strip()))
            if not principal['text'].strip():
                continue
            # Une tabulation sépare deux cellules.
            lot = []
            lots = [lot]
            for s in spans:
                if '\t' in s['text'] and nature(principal) in ('gill',):
                    av, *ap = s['text'].split('\t')
                    lot.append({**s, 'text': av})
                    for m in ap:
                        lot = [{**s, 'text': m}]
                        lots.append(lot)
                else:
                    lot.append(s)
            # Page 16, le PDF réunit deux cellules de la table « Abris » sur une même ligne.
            if len(lots) == 1 and (m := re.match(r'(Supérieur )(\+5 à la CA.*)', ''.join(s['text'] for s in spans))):
                s = spans[0]
                lots = [[{**s, 'text': m[1]}], [{**s, 'text': m[2], 'origin': (113, s['origin'][1])}]]
            for lot in lots:
                lot = [s for s in lot if s['text']]
                if not ''.join(s['text'] for s in lot).strip():
                    continue
                p = max(lot, key=lambda s: len(s['text'].strip()))
                r.append({'x': lot[0]['origin'][0], 'y': p['origin'][1], 'x1': lot[-1]['bbox'][2], 'n': nature(p), 'gras': 'SemiBold' in p['font'] or 'GillSans-Bold' == p['font'], 't': p['size'], 'spans': lot})
    return r


def bandes(page):
    """Fonds gris des tableaux : une liste de rectangles par tableau."""
    r = []
    for g in page.get_drawings():
        f = g.get('fill')
        if not f or min(f) < GRIS_MIN or max(f) > 0.99:
            continue
        rects = [i[1] for i in g['items'] if i[0] == 're']
        if rects:
            r += rects
    return r


TITRES = ('h1', 'h2', 'h3', 'h4', 'profil', 'section', 'encadre', 'titre')
PETIT = {'2': '²', '3': '³'}


def style(s, nat):
    f = s['font']
    if nat in TITRES or nat in ('chapeau',):
        return ''
    if 'Bold' in f:
        return '**'
    return '*' if 'Italic' in f else ''


def spans(l):
    r = []
    for s in l['spans']:
        t = s['text'].replace('\t', ' ')
        if s['size'] < 6.5 and l['n'] in ('corps', 'gill') and t.strip() in PETIT:
            t = PETIT[t.strip()]
        r.append((style(s, l['n']), t))
    return r


class Mots:
    """Coupures de fin de ligne : on recolle, sauf si le mot existe ailleurs avec son trait d'union."""
    def __init__(self, toutes):
        self.vus = Counter()
        for l in toutes:
            t = ''.join(x[1] for x in spans(l)).strip()
            for m in re.findall(r"[\w-]+", t)[1:-1]:
                self.vus[m.lower()] += 1

    def coller(self, a, b):
        g = re.search(r"([\w-]+)-$", a)
        d = re.match(r"[\w-]+", b)
        if not g or not d:
            return a + b
        avec = (g[1] + '-' + d[0]).lower()
        sans = (g[1] + d[0]).lower()
        if MOTS is LANGUES['en']:
            return a + b if self.vus[avec] and self.vus[avec] >= self.vus[sans] or b[0].isupper() or b[0].isdigit() else a[:-1] + b
        if avec == 'sous-bois' or self.vus[avec] and self.vus[avec] >= self.vus[sans] or re.match(r'(t-)?(il|elle|ils|elles|on|vous|nous|le|la|les|lui|leur|en|y|ci|là|même|mêmes)$', d[0]) and not self.vus[sans] or b[0].isupper() or b[0].isdigit():
            return a + b
        return a[:-1] + b

def fondre(morceaux, mots):
    """Assemble des lignes de spans en un texte balisé."""
    plats = []
    for n, l in enumerate(morceaux):
        l = [list(x) for x in l if x[1]]
        while l and not l[0][1].strip(): l.pop(0)
        while l and not l[-1][1].strip(): l.pop()
        if not l: continue
        l[0][1] = l[0][1].lstrip(' ')
        l[-1][1] = l[-1][1].rstrip(' ')
        if plats:
            if plats[-1][1].endswith('-'):
                j = mots.coller(plats[-1][1], l[0][1])
                if len(j) < len(plats[-1][1]) + len(l[0][1]):
                    plats[-1][1] = plats[-1][1][:-1]
            else:
                plats[-1][1] += ' '
        plats += l
    r = []
    for s, t in plats:
        if r and (r[-1][0] == s or not t.strip()): r[-1][1] += t
        else: r.append([s, t])
    out = ''
    for s, t in r:
        c = t.strip()
        if not c: out += t; continue
        g, d = t[:len(t) - len(t.lstrip())], t[len(t.rstrip()):]
        # La ponctuation seule n'a pas besoin de graisse.
        out += g + (s + c + s if s and re.search(r'\w', c) else c) + d
    return re.sub(r'[ \xa0]*\xa0[ \xa0]*', '\xa0', re.sub(r' {2,}', ' ', out)).strip()


def tableaux(ls, rects, mots, page):
    """Regroupe les cellules grisées en tableaux ; rend les tableaux et les lignes qui restent."""
    rangs = []
    for r in sorted(rects, key=lambda r: (round(r.y0), r.x0)):
        if r.height < 8 or r.width < 8: continue
        for g in rangs:
            if abs(g['y0'] - r.y0) < 2 and abs(g['y1'] - r.y1) < 2 and abs(g['x1'] - r.x0) < 3:
                g['x1'] = r.x1; g['cols'].append(r.x0); break
        else: rangs.append({'x0': r.x0, 'x1': r.x1, 'y0': r.y0, 'y1': r.y1, 'cols': [r.x0]})
    # Une rangée grisée ne contient que du texte de tableau.
    dans = lambda g, l: g['x0'] - 3 <= l['x'] < g['x1'] and g['y0'] - 1 <= l['y'] <= g['y1'] + 1
    rangs = [g for g in rangs if (c := [l for l in ls if dans(g, l)]) and all(l['n'] == 'gill' for l in c)]
    groupes = []
    # Un titre ou du texte entre deux rangées sépare deux tableaux ; à côté, il peut coiffer deux moitiés.
    def separe(p, g):
        etroit = p['x1'] - p['x0'] < 300
        return any(l['n'] != 'gill' and p['y1'] < l['y'] < g['y0'] and (p['x0'] - 3 <= l['x'] < p['x1'] or etroit and l['n'] == 'titre' and (l['x'] >= 302) == (p['x0'] >= 302)) for l in ls)
    for g in rangs:
        for G in groupes:
            p = G[-1]
            if abs(p['x0'] - g['x0']) < 3 and abs(p['x1'] - g['x1']) < 3 and not separe(p, g):
                G.append(g); break
        else: groupes.append([g])
    pris = set(); T = []
    for G in groupes:
        x0, x1 = G[0]['x0'], G[0]['x1']
        cols = max((g['cols'] for g in G), key=len)
        L = sorted((l for l in ls if x0 - 3 <= l['x'] < x1 + 2), key=lambda l: l['y'])
        autres = [l for l in L if l['n'] != 'gill']
        voisins = autres if x1 - x0 > 300 else [l for l in ls if l['n'] != 'gill' and (l['x'] >= 302) == (x0 >= 302)]
        haut = max([l['y'] for l in voisins if l['y'] < G[0]['y0']], default=0)
        bas = min([l['y'] for l in voisins if l['y'] > G[-1]['y1']], default=9999)
        avant = [l for l in L if haut < l['y'] < G[0]['y0'] and l['n'] == 'gill']
        # Après la dernière bande : une seule rangée, sans saut.
        apres, y = [], G[-1]['y1'] + 6
        for l in L:
            if G[-1]['y1'] < l['y'] < bas and l['n'] == 'gill' and l['y'] - y < 13:
                apres.append(l); y = max(y, l['y'])
        rangees = []
        tete = [l for l in avant if l['gras']] if avant and min(avant, key=lambda l: l['y'])['gras'] else []
        reste = [l for l in avant if l not in tete]
        # Un en-tête sur deux niveaux coiffe plusieurs colonnes.
        coiffes = [l for l in tete if re.match(MOTS['groupe'], ''.join(s['text'] for s in l['spans']).strip())]
        tete = [l for l in tete if l not in coiffes]
        rangees.append(('tete', tete)); rangees.append(('', reste))
        for i, g in enumerate(G):
            rangees.append(('', [l for l in L if dans(g, l)]))
            if i + 1 < len(G): rangees.append(('', [l for l in L if g['y1'] + 1 < l['y'] < G[i + 1]['y0'] - 1]))
        rangees.append(('', apres))
        fin = cols + [x1 + 5]
        def cellules(R, tete):
            c = [[] for _ in cols]
            for l in sorted(R, key=lambda l: (l['y'], l['x'])):
                pris.add(id(l))
                k = None
                for s in l['spans']:
                    x = (l['x'] + l['x1']) / 2 if tete else s['origin'][0] + 2
                    j = max((i for i in range(len(cols)) if x >= cols[i] - 1), default=0)
                    if k is None or j > k and s['text'].strip(): k = j; c[k].append({**l, 'spans': []})
                    c[k][-1]['spans'].append(s)
            return [fondre([[('' if tete else a, b) for a, b in spans(l)] for l in x], mots) for x in c]
        rows = [(k, cellules(R, k == 'tete')) for k, R in rangees if R]
        y = min(l['y'] for _, R in rangees for l in R)
        tit = [l for l in autres if l['n'] == 'titre' and haut - 15 < l['y'] <= haut and y - haut < 45]
        for l in tit: pris.add(id(l))
        if tit: y = tit[0]['y']
        tete_ = rows.pop(0)[1] if rows[0][0] == 'tete' else None
        haut_ = None
        if coiffes:
            pris.add(id(coiffes[0]))
            sous = [i for l in tete if l['y'] > coiffes[0]['y'] + 5 and (l['x'] + l['x1']) / 2 > coiffes[0]['x'] - 12 for i in [max(i for i in range(len(cols)) if (l['x'] + l['x1']) / 2 >= cols[i] - 1)]]
            haut_ = (min(sous), max(sous) - min(sous) + 1, re.match(MOTS['groupe'], fondre([[('', b) for _, b in spans(coiffes[0])]], mots))[1])
        if not tete_ and len(cols) > 1 and all(c.startswith('**') for c in rows[0][1][:2]): tete_ = [c.replace('**', '') for c in rows.pop(0)[1]]
        L_ = ([tete_] if tete_ else []) + [r[1] for r in rows]
        while len(L_[0]) > 2 and not any(r[-1] for r in L_):
            for r in L_: r.pop()
        T.append({**({'titre': fondre([spans(l) for l in tit], mots)} if tit else {}), 'k': 'table', 'x': x0, 'y': y, 'large': x1 - x0 > 300, 'tete': tete_, 'coiffe': haut_, 'rows': [r[1] for r in rows], 'page': page})
    return T, [l for l in ls if id(l) not in pris]


def flux(d, de, a, mots):
    """Suite d'éléments dans l'ordre de lecture."""
    S = []
    attente = []
    for pn in range(de - 1, a):
        ls, page = lignes(d[pn]), pn + 1
        T, ls = tableaux(ls, bandes(d[pn]), mots, page)
        larges = [t for t in T if t['large']]
        titres_larges = []
        for t in larges:
            attente.append(t)
        for col in (0, 1):
            C = [l for l in ls if (l['x'] >= 302) == bool(col)] + [t for t in T if not t['large'] and (t['x'] >= 302) == bool(col)]
            C.sort(key=lambda l: (round(l['y']), l['x']))
            marge = 313 if col else 63
            prec = None; bas_de_page = False
            for l in C:
                if l.get('k') == 'table':
                    p = S[-1] if S else None
                    if p and p['k'] == 'table' and not l.get('titre') and len(p['rows'][0]) == len(l['rows'][0]) and (l['tete'] is None or l['tete'] == p['tete']):
                        p['rows'] += l['rows']
                    elif p and p['k'] == 'table' and not l.get('titre') and len(p['rows']) == len(l['rows']) and l['x'] > p['x'] + 20 and l['tete'] and p['tete'] and abs(l['y'] - p.get('y0', p['y'])) < 40:
                        p['tete'] += l['tete']; p['rows'] = [a + b for a, b in zip(p['rows'], l['rows'])]
                    else: S.append(l)
                    prec = None; continue
                n, x = l['n'], l['x'] - marge
                sp = spans(l); txt = ''.join(b for _, b in sp).strip()
                gap = l['y'] - prec['y'] if prec else None
                cur = S[-1] if S else None
                # Dans le PDF anglais, l'italique du corps a la taille des chapeaux : seul celui qui suit un titre en est un.
                if n == 'chapeau' and MOTS is LANGUES['en'] and not (cur and cur['k'] in TITRES + ('chapeau',) and all('Italic' in s['font'] for s in l['spans'] if s['text'].strip())):
                    n = l['n'] = 'corps'; sp = spans(l)
                # Et l'alinéa y est une tabulation, pas un retrait.
                if MOTS is LANGUES['en'] and n in ('corps', 'optima', 'note') and l['spans'][0]['text'].startswith('\t'):
                    x += 10
                if n == 'note' and attente and (txt[0] in '*†' or bas_de_page):
                    if txt[0] in '*†' or not bas_de_page: attente.append({'k': 'p', 'n': n, 'm': [], 'page': page, 'y': l['y']})
                    attente[-1]['m'].append(sp); bas_de_page = True; continue
                if n in TITRES:
                    if cur and cur['k'] == n and gap is not None and gap < max(l['t'], 11) * 1.45: cur['m'].append(sp)
                    else:
                        if n in ('h1', 'h2', 'h3', 'h4', 'profil') and attente:
                            pret = [t for t in attente if page > t['page'] or t['y'] < l['y']]
                            S += pret; attente = [t for t in attente if t not in pret]
                        S.append({'k': n, 'm': [sp], 'page': page})
                    prec = l; continue
                fam = 'p' if n in ('corps', 'gill', 'note', 'optima', 'profilt') else n
                neuf = not cur or cur['k'] not in ('p', 'puce', 'chapeau', 'carac') or cur.get('n') != n
                gras0 = l['spans'][0]['font'] if l['spans'][0]['text'].strip() else (l['spans'][1]['font'] if len(l['spans']) > 1 else '')
                puce = txt.startswith('•')
                num = re.match(MOTS['numero'], ''.join(b for _, b in sp)) and 'Bold' in gras0 and n == 'corps'
                suspendu = False
                if n == 'carac':
                    if neuf: S.append({'k': 'carac', 'n': n, 'm': [], 'page': page})
                    S[-1]['m'].append((page, col, l)); prec = l; continue
                liste = n == 'gill' and round(l['spans'][0]['size'], 1) == 10 and not l['gras'] and (neuf or cur['k'] == 'puce') and 'Italic' not in gras0 and 'SemiBold' not in gras0
                fin_ = cur['m'][-1][-1][1].rstrip()[-1:] if cur and cur.get('m') and cur['k'] in ('p', 'puce') and cur['m'][-1][-1][1].strip() else ''
                formule = n == 'gill' and round(l['spans'][0]['size'], 1) == 10 and ' = ' in txt
                en_formule = cur and cur.get('formule') and gap is not None and gap < 14
                if formule: puce, neuf = False, True
                elif en_formule and n == 'gill': neuf = puce = False
                elif liste and cur['k'] == 'puce' and cur['x0'] < 5 <= x and gap is not None and 5 < gap < 14: neuf = False
                elif liste and txt[0] != '×': puce = neuf = True
                elif liste: neuf = False
                if not neuf and not en_formule and not (liste and not puce):
                    if puce or num: neuf = True
                    elif n == 'corps':
                        if cur['k'] == 'puce' or cur.get('susp'): neuf = x < 5 and gap is not None or (gap is not None and gap > 15)
                        elif x >= 5:
                            if cur.get('un') and cur['gras0'] and cur['x0'] < 5 and gap is not None and gap < 13: cur['susp'] = True
                            else: neuf = True
                        else: neuf = gap is not None and gap > 13
                        if cur.get('susp') and x >= 5 and 'BoldItalic' in gras0 and fin_ in '.:': neuf = True
                        if x < 5 and (cur.get('susp') or 'Bold' in gras0 and (cur.get('gras0') and cur['x0'] < 5 or fin_ in '.:')): neuf = True
                    elif n in ('gill', 'profilt'):
                        neuf = x < 5 and 'Bold' in gras0 or (gap is not None and (gap > 15 or gap < 1 and x > 30))
                    elif n == 'optima' and x < 5 and re.match(MOTS['frequence'], txt) and 'Bold' in gras0: neuf = True
                    elif n == 'optima' and 'Bold' in gras0 and fin_ in '.:' and re.match(r'[^.]+\.$', ''.join(b for a, b in sp if a == '**').strip()): neuf = True
                    elif n == 'optima' and cur.get('gras0') == 2 and gap is not None and gap < 13: neuf = False
                    elif n == 'optima':
                        neuf = 'BoldItalic' in gras0 and not (prec and all('Bold' in q['font'] or not q['text'].strip() for q in prec['spans'])) or (gap is not None and gap > 13.5) or x >= 5 and gap is not None and not cur.get('ind')
                    elif n == 'note': neuf = 'Bold' in gras0 and not (prec and all('Bold' in q['font'] or not q['text'].strip() for q in prec['spans'])) or not cur['gras0'] and gap is not None and gap > 0 and x > cur['x0'] + 5
                    else: neuf = gap is not None and gap > 14
                if neuf:
                    S.append({'k': 'puce' if puce or num else fam, 'n': n, 'm': [], 'x0': x, 'gras0': 2 if gras0 == 'Optima-Bold' else 'Bold' in gras0, 'page': page, 'un': True, 'formule': formule})
                    if puce:
                        s0 = [list(q) for q in sp]
                        for q in s0:
                            if '•' in q[1]: q[1] = q[1].replace('•', ''); break
                        sp = s0
                else: S[-1]['un'] = False
                S[-1]['m'].append(sp); prec = l
    S += attente
    for s in S:
        if 'm' in s and s['k'] != 'carac': s['t'] = fondre(s.pop('m'), mots) if s['k'] not in TITRES else fondre(s.pop('m'), mots).replace('\xa0', ' ')
    S = [s for s in S if s['k'] in ('table', 'carac') or s['t']]
    # Une phrase coupée par une table, un encadré ou une fin de colonne reprend sa suite.
    i = 0
    while i < len(S):
        s = S[i]
        if s['k'] == 'p' and (s['t'][:1].islower() or s['t'][:1] == '«'):
            for j in range(i - 1, max(-1, i - 25), -1):
                q = S[j]
                if q['k'] in ('p', 'puce') and q['n'] == s['n']:
                    if not re.search(r'[.:!?;)»=]\**$', q['t']):
                        a, b = q['t'], s['t']
                        q['t'] = mots.coller(a, b) if a.endswith('-') else a + ' ' + b
                        S.pop(i); i -= 1
                    break
        i += 1
    # La table d'aptitudes d'une classe se lit juste avant la première aptitude.
    for t in [s for s in S if re.match(MOTS['aptitudes'], s.get('titre', '').replace('\xa0', ' '))]:
        i = S.index(t); S.remove(t)
        c = [j for j, s in enumerate(S) if s['k'] == 'h4' and s['t'].startswith(MOTS['niveau1'])]
        S.insert(next(j for j in sorted(c) if j >= max((k for k in range(i) if S[k]['k'] == 'h2'), default=0)), t)
    # Une autre table pleine page suit la section qui la cite.
    for t in [s for s in S if s.get('large') and s.get('titre') and not re.match(MOTS['aptitudes'], s['titre'].replace('\xa0', ' '))]:
        i = S.index(t)
        f = i + 1
        while f < len(S) and S[f].get('n') == 'note' and S[f]['t'][0] in '*†': f += 1
        cite = [j for j in range(max(0, i - 60), i) if t['titre'] in S[j].get('t', '') and S[j]['k'] in ('p', 'puce')]
        if cite:
            bloc = S[i:f]; del S[i:f]
            j = cite[0] + 1
            while j < len(S) and S[j]['k'] not in ('h1', 'h2', 'h3', 'h4'): j += 1
            S[j:j] = bloc
    return S


def rendre(s):
    k = s['k']
    if k == 'table':
        r = ([s['tete']] if s['tete'] else [[''] * len(s['rows'][0])]) + s['rows']
        return ('### ' + s['titre'] + '\n' if s.get('titre') else '') + ('^{}|{}|{}\n'.format(*s['coiffe']) if s.get('coiffe') else '') + '\n'.join('|' + '|'.join(c.replace('|', '/') for c in x) + '|' for x in r) + '\n'
    if k == 'carac':
        lots = {}
        for p, c, l in s['m']: lots.setdefault((p, c), []).append(l)
        t = ' '.join(''.join(x['text'] for x in l['spans']) for L in lots.values() for l in sorted(L, key=lambda l: (round(l['y'] / 5), l['x'])))
        t = re.sub(r'\s+', ' ', t.replace('\xa0', ' '))
        v = re.findall('(' + MOTS['caracs'] + r') ?(\d+) ?([+−-]\d+) ?([+−-]?\d+)', t, re.I)
        s['nb'] = len(v)
        if len(v) != 6: return 'CARAC? ' + t
        valeur, mod, js = MOTS['lignes_carac']
        return '\n'.join('|' + '|'.join(x) + '|' for x in [['', *(a[0].capitalize() for a in v)], [valeur, *(a[1] for a in v)], [mod, *(a[2] for a in v)], [js, *(a[3] if a[3][0] in '+−-' else a[2][0] + a[3] for a in v)]])
    if k == 'puce': return '- ' + s['t']
    if k == 'chapeau': return '*' + s['t'] + '*'
    return {'h1': '## ', 'h2': '## ', 'h3': '## ', 'h4': '### ', 'titre': '### ', 'encadre': '### ', 'profil': '## ', 'section': '## '}.get(k, '') + s['t']




def articles(S):
    A = []
    PARTIE, ENTIERS = MOTS['partie'], MOTS['entiers']
    h1 = h2 = h3 = ''
    def ouvrir(partie, nom, groupe='', sous=''):
        A.append({'partie': partie, 'nom': nom, 'groupe': groupe, 'sous': sous, 'l': []})
    for i, s in enumerate(S):
        k, t = s['k'], s.get('t', '')
        if k == 'h1': h1, h2, h3 = t, '', ''; ouvrir(PARTIE[h1], h1); continue
        monstres = PARTIE[h1] == 'Monstres'
        if k == 'h2':
            h2, h3 = t, ''
            if h2 in (MOTS['sorts'], MOTS['objets'], MOTS['definitions'], MOTS['desc_dons']): ouvrir(PARTIE[h1], h1, '', ''); continue
            ouvrir('Monstres' if monstres else PARTIE[h1], h2, '' if monstres or h1 == 'Classes' else h1); continue
        if k == 'profil' and monstres: ouvrir('Monstres', t, h1 if h1 == MOTS['animaux'] else h2 if h2 != t else ''); continue
        if k == 'h3':
            h3 = t
            if h1 == 'Classes' and re.match(MOTS['sous_classe'], t): ouvrir('Classes', t, h2); continue
            if PARTIE[h1] == 'Dons': ouvrir('Dons', t, h1 if t in ENTIERS else ''); continue
            if h1 == MOTS['origines']:
                ouvrir('Règles' if t in ENTIERS else 'Origines', t, h2); continue
        if k == 'h4':
            if h2 == MOTS['sorts']: ouvrir('Sorts', t); continue
            if h2 == MOTS['objets']: ouvrir('Objets magiques', t); continue
            if h2 == MOTS['definitions']: ouvrir('Glossaire', t); continue
            if PARTIE[h1] == 'Dons' and h3 not in ENTIERS: ouvrir('Dons', t, h3); continue
            if h3 == MOTS['desc_historiques']: ouvrir('Origines', t, MOTS['historiques']); continue
            if h3 == MOTS['desc_especes']: ouvrir('Origines', t, MOTS['especes']); continue
            if PARTIE[h1] == 'Équipement' and (h2 == MOTS['materiel'] or h3 in MOTS['rayons_equipement']): ouvrir('Équipement', t, h3 or h2); continue
        if k == 'table' and PARTIE[h1] == 'Équipement' and s.get('titre') in MOTS['tables_equipement']:
            c = dict(s); c.pop('titre'); garde = A[-1]
            A.insert(-1, {'partie': 'Équipement', 'nom': s['titre'] + ' (table)', 'groupe': '', 'sous': '', 'l': [c]}); continue
        A[-1]['l'].append(s)
    r = []
    for a in A:
        if not a['l']: continue
        L = []
        aparte = False
        for s in a.pop('l'):
            # Un encadré s'arrête avec ses paragraphes : la suite appartient au texte qu'il interrompt.
            aparte = s['k'] == 'encadre' or aparte and s.get('n') == 'note'
            L.append(('> ' if aparte else '') + rendre(s))
        # Le titre d'un rayon qui suit le dernier article n'est pas le sien.
        while L and re.match(r'## [^\n]*$', L[-1]): L.pop()
        # La dernière cellule des abréviations anglaises passe à la ligne hors du tableau.
        a['texte'] = '\n'.join(L).replace('|**XP**|Experience|\n\n- Point(s)', '|**XP**|Experience Point(s)|\n')
        m = re.match(r'(.*?) \[(.*)\]$', a['nom']) if a['partie'] == 'Glossaire' else re.match(MOTS['prix'], a['nom'], re.I) if a['partie'] == 'Équipement' else None
        if m: a['nom'], a['sous'] = m[1], m[2]
        if a['partie'] in ('Sorts', 'Objets magiques'):
            a['sous'] = re.sub(r' \(.*', '', a['texte'].split('\n')[0].strip('*')) if a['partie'] == 'Sorts' else a['texte'].split('\n')[0].strip('*')
        if a['partie'] == 'Monstres' and (m := re.search(MOTS['fp'], a['texte'])): a['sous'] = MOTS['fp_sous'] + m[1]
        r.append(a)
    # Deux profils du même nom gardent des identifiants distincts.
    ids = Counter()
    for a in r:
        b = unicodedata.normalize('NFD', (a['partie'] + '-' + a['nom']).lower().replace('œ', 'oe'))
        b = re.sub(r'[^a-z0-9]+', '-', re.sub('[\u0300-\u036f]', '', b)).strip('-')
        ids[b] += 1
        a['id'] = b if ids[b] == 1 else f'{b}-{ids[b]}'
    return [{k: a[k] for k in ('id', 'partie', 'nom', 'sous', 'groupe', 'texte') if a[k]} for a in r]


def extraire(pdf, langue):
    global MOTS
    MOTS = LANGUES[langue]
    d = pymupdf.open(pdf)
    mots = Mots([l for p in d for l in lignes(p)])
    # Les 4 premières pages sont la licence et la table des matières.
    return articles(flux(d, 5, len(d), mots))


def ecrire(nom, A):
    with open(RACINE / 'src/donnees' / nom, 'w', encoding='utf-8') as f:
        f.write('[\n' + ',\n'.join(json.dumps(a, ensure_ascii=False) for a in A) + '\n]\n')
    print(nom, len(A), 'articles :', dict(Counter(a.get('partie', '') for a in A)))


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit('Indiquez le PDF français, puis le PDF anglais du SRD 5.2.1.')
    A = extraire(sys.argv[1], 'fr')
    # Nom anglais de chaque sort, monstre et objet : il relie l'article à ce que le jeu en fait, et à son article anglais.
    anglais = json.loads((RACINE / 'scripts/srd-anglais.json').read_text(encoding='utf-8'))
    for a in A:
        if a['id'] in anglais:
            a['srd'] = anglais[a['id']]
    if manquants := set(anglais) - {a['id'] for a in A}:
        sys.exit(f'Articles attendus absents : {sorted(manquants)}')

    droit = lambda n: n.replace('’', "'")
    B = extraire(sys.argv[2], 'en')
    parId = {b['id']: b for b in B}
    parNom = {(b['partie'], droit(b['nom'])): b for b in B}
    paires = json.loads((RACINE / 'scripts/srd-paires.json').read_text(encoding='utf-8'))
    traduits, seuls = [], []
    for a in A:
        b = parId.get(paires.get(a['id'])) or next((b for n in a.get('srd', []) if (b := parNom.get((a['partie'], droit(n))))), None)
        # L'article anglais prend l'identifiant du français : changer de langue garde l'article ouvert.
        if b: traduits.append({'id': a['id'], **{k: b[k] for k in ('nom', 'sous', 'groupe', 'texte') if k in b}}); parId.pop(b['id'], None)
        else: seuls.append(a['id'])
    if seuls or parId:
        sys.exit(f'Articles sans traduction : {seuls}\nArticles anglais sans français : {sorted(parId)}')
    ecrire('srd-texte.json', A)
    ecrire('srd-texte-en.json', traduits)
