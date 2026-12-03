#!/usr/bin/env python3
"""BSData (wh40k-11e) -> bloc « bsd » de la bibliothèque : options d'équipement et restrictions (arbre de choix,
limites min/max, modificateurs « par tranche de N », conditions, messages d'erreur), profils de figurines, aptitudes et armes.

Usage : build-bsdata.py <dossier BSData/wh40k-11e (fichiers .json)> <data/biblio> [commit] [date]

Lecture seule des fichiers BSData (aucun code exécuté). Ce qui sort :
  bsd.json = {"schema":1,"src":{...},"u":[unité, ...],"units":[fiches absentes de la bibliothèque, au format de la bibliothèque]}
  unité   = {"n":nom,"c":catalogue,"k":clé,"t":arbre,"pr":[profils],"ab":[aptitudes],"w":[armes],"kw":[mots-clés]}
  noeud   = {"i":id local,"y":"u|m|x|g","n":nom,"c":[enfants],"k":[contraintes],"m":[modificateurs],"g":[catégories],"d":enfant par défaut,"ids":[identifiants BSData]}
Les parties Croisade, améliorations, seigneur de guerre et les conditions qui dépendent de l'armée entière
(roster, force, catalogue) sont retirées : elles ne concernent pas l'équipement d'une unité.
"""
import glob, json, os, sys, hashlib, re, datetime

SRC, OUT = sys.argv[1], sys.argv[2]
COMMIT = sys.argv[3] if len(sys.argv) > 3 else ''
CDATE = sys.argv[4] if len(sys.argv) > 4 else ''
SKIP = re.compile(r'^(crusade|battle honours|battle scars|battle tallies|battle traits|weapon modifications|crusade relic|requisitions|enhancements?|warlord|warlord traits|relics?$|upgrades \(crusade\)|show .* content|agendas?)\b', re.I)
UNKNOWN_SCOPES = {'roster', 'force', 'primary-catalogue', 'primary-category'}
SPECIAL = {'model', 'unit', 'any'}


class Repo:
    def __init__(self, folder):
        self.cats = {}
        for f in sorted(glob.glob(os.path.join(folder, '*.json'))):
            with open(f, encoding='utf-8') as fh:
                d = json.load(fh)
            root = list(d.values())[0]
            if not isinstance(root, dict) or 'id' not in root:
                continue
            self.cats[root['id']] = root
        self.gst = next(c for c in self.cats.values() if c.get('type') == 'gameSystem')
        self.idx = {}
        for cid, c in self.cats.items():
            ix = {}
            self._index(c, ix)
            self.idx[cid] = ix
        self._scope = {}
        self.catnames = {}
        for c in self.cats.values():
            for ce in c.get('categoryEntries', []) or []:
                self.catnames[ce['id']] = ce.get('name', '')

    def _index(self, o, ix):
        if isinstance(o, dict):
            i = o.get('id')
            if isinstance(i, str) and i not in ix:
                ix[i] = o
            for v in o.values():
                self._index(v, ix)
        elif isinstance(o, list):
            for v in o:
                self._index(v, ix)

    def scope(self, cat):
        if cat['id'] in self._scope:
            return self._scope[cat['id']]
        seen, order, stack = set(), [], [cat['id']]
        while stack:
            c = stack.pop(0)
            if c in seen or c not in self.cats:
                continue
            seen.add(c)
            order.append(c)
            for l in self.cats[c].get('catalogueLinks', []) or []:
                stack.append(l['targetId'])
        if self.gst['id'] not in seen:
            order.append(self.gst['id'])
        self._scope[cat['id']] = order
        return order

    def resolve(self, cat, tid):
        for c in self.scope(cat):
            o = self.idx[c].get(tid)
            if o is not None:
                return o
        for ix in self.idx.values():
            if tid in ix:
                return ix[tid]
        return None


R = Repo(SRC)
FORCE_IDS = set()
for c in R.cats.values():
    for fe in c.get('forceEntries', []) or []:
        FORCE_IDS.add(fe['id'])


class Unit:
    """Conversion d'une fiche : identifiants raccourcis (entiers) propres à la fiche."""
    def __init__(self, cat):
        self.cat = cat
        self.ids = {}
        self.ext = set()   # identifiants inconnus dans la fiche (détachements, Croisade…)
        self.prof = {'pr': [], 'ab': [], 'w': []}
        self.seenprof = set()

    def lid(self, s):
        if s in SPECIAL:
            return s
        if s not in self.ids:
            self.ids[s] = len(self.ids) + 1
        return self.ids[s]

    # ---------- conditions ----------
    def cond(self, c):
        sc = c.get('scope')
        if sc in UNKNOWN_SCOPES or c.get('childId') in FORCE_IDS:
            return None   # dépend de l'armée entière : inconnu
        if c.get('field') not in (None, 'selections'):
            return None
        o = {'y': c['type'], 'v': c.get('value', 0), 'c': self.lid(c.get('childId', 'any')), 's': sc if sc in ('self', 'parent', 'unit', 'model', 'ancestor') else self.lid(sc)}
        if c.get('includeChildSelections'):
            o['ch'] = 1
        return o

    def ctree(self, holder):
        """arbre {op,c:[conditions],g:[groupes]} ; None si toujours vrai ; 'U' si jamais connaissable."""
        cs, gs = [], []
        unknown = False
        for c in holder.get('conditions', []) or []:
            x = self.cond(c)
            if x is None:
                unknown = True
            else:
                cs.append(x)
        for g in holder.get('conditionGroups', []) or []:
            t = self.ctree(g)
            if t == 'U':
                unknown = True
            elif t is not None:
                gs.append(t)
        op = holder.get('type', 'and') if holder.get('type') in ('and', 'or') else 'and'
        if unknown:
            if op == 'and':
                return 'U'
            if not cs and not gs:
                return 'U'
        if not cs and not gs:
            return None
        o = {'op': op}
        if cs:
            o['c'] = cs
        if gs:
            o['g'] = gs
        return o

    def mods(self, node, cons_ids):
        out = []
        self.unsure = set()

        def one(m, extra_conds=None, extra_rep=None):
            f = m.get('field')
            ty = m.get('type')
            if f in cons_ids and ty in ('set', 'increment', 'decrement', 'multiply', 'divide', 'floor', 'ceil'):
                kind = cons_ids[f]
            elif f in ('error', 'warning') and ty == 'add':
                kind = f[0]
            else:
                return
            holders = [m] + ([extra_conds] if extra_conds else [])
            trees = []
            for h in holders:
                t = self.ctree(h)
                if t == 'U':
                    if kind not in ('e', 'w'):
                        self.unsure.add(kind)
                    return
                if t is not None:
                    trees.append(t)
            o = {'y': ty, 'f': kind, 'v': m.get('value')}
            if len(trees) == 1:
                o['cd'] = trees[0]
            elif trees:
                o['cd'] = {'op': 'and', 'g': trees}
            reps = (m.get('repeats') or []) + (extra_rep or [])
            if reps:
                rp = reps[0]
                if rp.get('scope') in UNKNOWN_SCOPES:
                    if kind not in ('e', 'w'):
                        self.unsure.add(kind)
                    return
                o['r'] = {'v': rp.get('value', 1), 'n': rp.get('repeats', 1), 'c': self.lid(rp.get('childId', 'any')), 's': rp.get('scope') if rp.get('scope') in ('self', 'parent', 'unit', 'model', 'ancestor') else self.lid(rp.get('scope'))}
                if rp.get('roundUp'):
                    o['r']['up'] = 1
                if rp.get('includeChildSelections'):
                    o['r']['ch'] = 1
            out.append(o)

        for m in node.get('modifiers', []) or []:
            one(m)

        def grp(g, conds=None, reps=None):
            gc = {'type': 'and', 'conditions': (g.get('conditions') or []), 'conditionGroups': (g.get('conditionGroups') or [])}
            if conds:
                gc['conditionGroups'] = gc['conditionGroups'] + [conds]
            gr = (g.get('repeats') or []) + (reps or [])
            for m in g.get('modifiers', []) or []:
                one(m, gc, gr)
            for sg in g.get('modifierGroups', []) or []:
                grp(sg, gc, gr)
        for g in node.get('modifierGroups', []) or []:
            grp(g)
        return out

    # ---------- profils ----------
    def profiles(self, e):
        ps = list(e.get('profiles', []) or [])
        for il in e.get('infoLinks', []) or []:
            if il.get('type') == 'profile':
                t = R.resolve(self.cat, il.get('targetId'))
                if t:
                    ps.append(t)
        for ig in e.get('infoGroups', []) or []:
            ps.extend(ig.get('profiles', []) or [])
        for p in ps:
            tn = p.get('typeName', '')
            ch = {c.get('name'): (c.get('$text') if '$text' in c else c.get('#text', '')) for c in p.get('characteristics', []) or []}
            key = (tn, p.get('name'))
            if key in self.seenprof:
                continue
            self.seenprof.add(key)
            if tn == 'Unit':
                self.prof['pr'].append({'n': p.get('name'), 'M': ch.get('M', ''), 'T': ch.get('T', ''), 'SV': ch.get('Sv', ch.get('SV', '')), 'W': ch.get('W', ''), 'LD': ch.get('LD', ''), 'OC': ch.get('OC', ''), 'inv': ch.get('InSv', '')})
            elif tn == 'Abilities' or tn.endswith(' Abilities'):
                d = ch.get('Description', '') or '\n'.join(k + ' : ' + str(v) for k, v in ch.items() if v and str(v).strip() not in ('', '-'))
                self.prof['ab'].append({'n': p.get('name'), 'd': d})
            elif tn in ('Ranged Weapons', 'Melee Weapons'):
                self.prof['w'].append({'n': p.get('name'), 'm': tn.startswith('Melee'), 'r': ch.get('Range', ''), 'a': ch.get('A', ''), 'sk': ch.get('BS', ch.get('WS', '')), 's': ch.get('S', ''), 'ap': ch.get('AP', ''), 'd': ch.get('D', ''), 'kw': ch.get('Keywords', '')})

    # ---------- arbre ----------
    def node(self, e, depth=0, linkpart=None):
        if depth > 12:
            return None
        ids = []
        if e.get('targetId'):
            t = R.resolve(self.cat, e['targetId'])
            if t is None:
                return None
            ids = [e.get('id'), t.get('id')]
            link = e
            e = dict(t)
            # contraintes / modificateurs du lien s'ajoutent à ceux de la cible
            for k in ('constraints', 'modifiers', 'modifierGroups', 'categoryLinks'):
                if link.get(k):
                    e[k] = list(t.get(k) or []) + list(link.get(k) or [])
            if link.get('name') and not t.get('name'):
                e['name'] = link['name']
        else:
            ids = [e.get('id')]
        name = e.get('name', '')
        if SKIP.match(name or ''):
            return None
        if e.get('hidden') is True and not e.get('modifiers') and not e.get('modifierGroups'):
            return None
        y = e.get('type')
        if 'selectionEntries' in e or 'selectionEntryGroups' in e or 'entryLinks' in e or y in ('unit', 'model', 'upgrade'):
            pass
        kind = {'unit': 'u', 'model': 'm', 'upgrade': 'x'}.get(y)
        if kind is None:
            kind = 'g'   # groupe de choix
        self.profiles(e)
        # noms des profils d'arme portés directement par l'option (« Dreadnought Fist » -> « Dreadnought combat weapon »)
        pn = []
        for p in list(e.get('profiles', []) or []) + [R.resolve(self.cat, il.get('targetId')) for il in (e.get('infoLinks', []) or []) if il.get('type') == 'profile']:
            if p and p.get('typeName') in ('Ranged Weapons', 'Melee Weapons'):
                b = re.split(r'\s+[-–]\s+', re.sub(r'^➤\s*', '', p.get('name', '')))[0].strip()
                if b and b not in pn:
                    pn.append(b)
        cons, cons_ids = [], {}
        for c in e.get('constraints', []) or []:
            if c.get('field') != 'selections':
                continue
            if c.get('scope') in UNKNOWN_SCOPES:
                continue
            ci = self.lid(c['id'])
            cons_ids[c['id']] = ci
            o = {'i': ci, 'y': c['type'], 'v': c.get('value', 0), 's': c.get('scope') if c.get('scope') in ('self', 'parent', 'unit', 'model', 'ancestor') else self.lid(c.get('scope'))}
            if c.get('includeChildSelections'):
                o['ch'] = 1
            cons.append(o)
        n = {'i': self.lid(ids[-1]), 'y': kind, 'n': name}
        if len(ids) > 1:
            n['l'] = self.lid(ids[0])
        if cons:
            n['k'] = cons
        mm = self.mods(e, cons_ids)
        if mm:
            n['m'] = mm
        for c in cons:
            if c['i'] in self.unsure:
                c['u'] = 1
        cats = [self.lid(cl['targetId']) for cl in (e.get('categoryLinks') or []) if cl.get('targetId')]
        if cats:
            n['g'] = cats
        if pn and kind == 'x' and [nk(x) for x in pn] != [nk(name)]:
            n['p'] = pn
        if e.get('defaultSelectionEntryId'):
            n['d'] = self.lid(e['defaultSelectionEntryId'])
        kids = []
        for k in ('selectionEntries', 'selectionEntryGroups', 'entryLinks'):
            for ch in e.get(k, []) or []:
                x = self.node(ch, depth + 1)
                if x:
                    kids.append(x)
        if kids:
            n['c'] = kids
        return n


def has_unit_profile(cat, e, depth=0):
    if depth > 3 or e is None:
        return False
    if e.get('targetId'):
        e = R.resolve(cat, e['targetId'])
        if e is None:
            return False
    for p in e.get('profiles', []) or []:
        if p.get('typeName') == 'Unit':
            return True
    for il in e.get('infoLinks', []) or []:
        t = R.resolve(cat, il.get('targetId')) if il.get('type') == 'profile' else None
        if t and t.get('typeName') == 'Unit':
            return True
    for k in ('selectionEntries', 'selectionEntryGroups', 'entryLinks'):
        for ch in e.get(k, []) or []:
            if has_unit_profile(cat, ch, depth + 1):
                return True
    return False


def nk(s):
    import unicodedata
    s = unicodedata.normalize('NFD', str(s).replace('’', "'")).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


units, seen = [], {}
for cid, cat in R.cats.items():
    if cat.get('type') == 'gameSystem' or cat.get('library') is True:
        continue
    roots = list(cat.get('entryLinks', []) or []) + list(cat.get('selectionEntries', []) or [])
    for e in roots:
        t = R.resolve(cat, e['targetId']) if e.get('targetId') else e
        if t is None or t.get('type') not in ('unit', 'model'):
            continue
        if not has_unit_profile(cat, e):
            continue
        U = Unit(cat)
        tree = U.node(e)
        if not tree:
            continue
        key = nk(t.get('name')) + '|' + cat['name']
        kw = sorted({R.catnames.get(cl.get('targetId'), '') for cl in (t.get('categoryLinks') or [])} - {''})
        if key in seen:
            # deux fiches du même nom : on garde la plus complète (plus de profils de figurines)
            old = units[seen[key]]
            if len(U.prof['pr']) <= len(old['pr']):
                continue
            units[seen[key]] = {'n': t.get('name'), 'c': cat['name'], 'k': nk(t.get('name')), 't': tree, 'pr': U.prof['pr'], 'ab': U.prof['ab'], 'w': U.prof['w'], 'kw': kw}
            continue
        seen[key] = len(units)
        units.append({'n': t.get('name'), 'c': cat['name'], 'k': nk(t.get('name')), 't': tree, 'pr': U.prof['pr'], 'ab': U.prof['ab'], 'w': U.prof['w'], 'kw': kw})

out = {'schema': 1, 'src': {'repo': 'BSData/wh40k-11e', 'commit': COMMIT, 'date': CDATE, 'built': datetime.date.today().isoformat()}, 'u': units}
raw = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
os.makedirs(OUT, exist_ok=True)
fn = 'bsd.json'
open(os.path.join(OUT, fn), 'w', encoding='utf8').write(raw)
mp = os.path.join(OUT, 'manifest.json')
if os.path.exists(mp):
    man = json.load(open(mp, encoding='utf8'))
    man['chunks'] = [c for c in man['chunks'] if c['id'] != 'bsd']
    man['chunks'].append({'id': 'bsd', 'file': fn, 'sha1': hashlib.sha1(raw.encode()).hexdigest(), 'bytes': len(raw.encode()), 'counts': {'units': 0, 'bsd': len(units)}})
    tag = '+bs' + (COMMIT[:7] or hashlib.sha1(raw.encode()).hexdigest()[:7])
    v = re.sub(r'\+bs[^+]*', '', man['version'])
    m = re.search(r'\+fr[^+]*$', v)
    man['version'] = (v[:m.start()] + tag + v[m.start():]) if m else v + tag
    man.setdefault('source', {})['bsdata'] = {'repo': 'BSData/wh40k-11e (communauté)', 'commit': COMMIT[:7], 'date': CDATE}
    open(mp, 'w', encoding='utf8').write(json.dumps(man, ensure_ascii=False, indent=1))
print('bsd :', len(units), 'fiches,', round(len(raw) / 1e6, 2), 'Mo')
