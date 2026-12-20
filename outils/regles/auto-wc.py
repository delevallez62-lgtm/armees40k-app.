#!/usr/bin/env python3
"""Surveille les documents officiels français de Warhammer Community (règles de base, packs de faction,
mises à jour de points…), extrait le texte des PDF modifiés, le compare à la version précédente
et écrit data/biblio/regles-fr.json : la liste des changements (texte déjà en français) que l'application
affiche au lancement. Aucune IA : tout est déterministe, prévu pour tourner dans GitHub Actions.

Usage : python3 outils/regles/auto-wc.py [--baseline]
  --baseline : enregistre les textes actuels sans produire d'entrée de changement.
Code de sortie : 0 = ok (fichiers éventuellement modifiés), 1 = erreur réseau (rien n'est écrit).
"""
import datetime, difflib, hashlib, importlib.util, json, os, re, subprocess, sys, tempfile, urllib.request

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(os.path.dirname(ICI))
TXT = os.path.join(RACINE, "data", "regles", "wc")
SORTIE = os.path.join(RACINE, "data", "biblio", "regles-fr.json")
ETAT = os.path.join(RACINE, "outils", "wc-documents.json")
ASSETS = "https://assets.warhammer-community.com/"
GARDER = 40  # entrées conservées dans le fichier

spec = importlib.util.spec_from_file_location("vwc", os.path.join(RACINE, "outils", "verifier-wc.py"))
vwc = importlib.util.module_from_spec(spec); spec.loader.exec_module(vwc)


def pdf_texte(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=120) as r:
        data = r.read()
    if not data.startswith(b"%PDF"):
        raise ValueError("pas un PDF")
    with tempfile.TemporaryDirectory() as t:
        f = os.path.join(t, "d.pdf"); open(f, "wb").write(data)
        return subprocess.run(["pdftotext", "-nopgbrk", f, "-"], capture_output=True, text=True, check=True).stdout


def blocs(txt):
    """Phrases normalisées (espaces, césures) ; les lignes courtes isolées (titres) sont gardées."""
    out = []
    for b in re.split(r"\n\s*\n", txt.replace("\r", "")):
        b = re.sub(r"-\n(?=[a-zà-ÿ])", "", b)
        b = re.sub(r"\s+", " ", b).strip()
        for ph in re.split(r"(?<=[.!?;:])\s+(?=[A-ZÀ-ÖØ-Þ0-9“\"(•\-])", b):
            if len(ph) >= 4:
                out.append(ph)
    return out


def court(b, n=260):
    return b if len(b) <= n else b[:n - 1].rstrip() + "…"


def fenetre(x, y, marge=70):
    """Extrait de x autour de ce qui le différencie de y (pour voir 'D18' → 'D3' dans une longue phrase)."""
    p = 0
    while p < min(len(x), len(y)) and x[p] == y[p]:
        p += 1
    q = 0
    while q < min(len(x), len(y)) - p and x[-1 - q] == y[-1 - q]:
        q += 1
    d, f = max(0, p - marge), min(len(x), len(x) - q + marge)
    return ("…" if d else "") + x[d:f] + ("…" if f < len(x) else "")


def propre(x):
    return re.sub(r"[\x00-\x08\x0b-\x1f\u2022\u25aa]+", " ", x).strip()


def diff(avant, apres):
    a, b = [propre(x) for x in blocs(avant)], [propre(x) for x in blocs(apres)]
    na = {re.sub(r"\W+", "", x).lower() for x in a}
    nb = {re.sub(r"\W+", "", x).lower() for x in b}
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    ajout, retire = [], []
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == "replace" and i2 - i1 == j2 - j1:
            for x, y in zip(a[i1:i2], b[j1:j2]):
                if re.sub(r"\W+", "", x).lower() == re.sub(r"\W+", "", y).lower():
                    continue
                if difflib.SequenceMatcher(None, x, y).quick_ratio() > .6 and len(x) > 160:
                    retire.append(fenetre(x, y)); ajout.append(fenetre(y, x))
                else:
                    retire.append(x); ajout.append(y)
            continue
        if op in ("replace", "delete"):
            retire += [x for x in a[i1:i2] if re.sub(r"\W+", "", x).lower() not in nb]
        if op in ("replace", "insert"):
            ajout += [x for x in b[j1:j2] if re.sub(r"\W+", "", x).lower() not in na]
    return ajout, retire


def main():
    base = "--baseline" in sys.argv
    try:
        site = vwc.documents()
    except Exception as e:
        print("erreur réseau :", e); return 1
    avant = json.load(open(ETAT, encoding="utf8")) if os.path.exists(ETAT) else {}
    sortie = json.load(open(SORTIE, encoding="utf8")) if os.path.exists(SORTIE) else {"schema": 1, "items": []}
    items = sortie["items"]
    suivant = max([i["id"] for i in items] + [0]) + 1
    os.makedirs(TXT, exist_ok=True)
    auj = datetime.date.today().isoformat()
    nouveaux = 0
    for slug, d in sorted(site.items()):
        a = avant.get(slug)
        fich = os.path.join(TXT, slug + ".txt")
        a_texte = os.path.exists(fich)
        if a and a.get("fichier") == d["fichier"] and a.get("maj") == d["maj"] and a_texte:
            continue
        if not d.get("fichier"):
            continue
        url = ASSETS + d["fichier"]
        try:
            txt = pdf_texte(url)
        except Exception as e:
            print("  ignoré", slug, ":", e); site[slug] = a or d; continue
        old = open(fich, encoding="utf8").read() if a_texte else None
        open(fich, "w", encoding="utf8").write(txt)
        if base:
            try:
                j, m, y = map(int, (d.get("maj") or "").split("/"))
                recent = (datetime.date.today() - datetime.date(y, m, j)).days <= 30
            except Exception:
                recent = False
            if recent:
                items.append({"id": suivant, "at": auj, "slug": slug, "titre": d["titre"], "maj": d.get("maj"), "url": url,
                              "cat": (d.get("categories") or [None])[0], "kind": "récent"}); suivant += 1
            continue
        it = {"id": suivant, "at": auj, "slug": slug, "titre": d["titre"], "maj": d.get("maj"), "url": url,
              "cat": (d.get("categories") or [None])[0]}
        if old is None:
            it["kind"] = "nouveau" if not a else "modifié"
        else:
            ajout, retire = diff(old, txt)
            if not ajout and not retire:
                continue
            it["kind"] = "modifié"
            it["add"] = [court(x) for x in ajout[:15]]; it["del"] = [court(x) for x in retire[:15]]
            it["nAdd"] = len(ajout); it["nDel"] = len(retire)
        items.append(it); suivant += 1; nouveaux += 1
        print("  +", it["kind"], d["titre"], it.get("nAdd", ""), it.get("nDel", ""))
    for slug in set(avant) - set(site):
        if not base:
            items.append({"id": suivant, "at": auj, "slug": slug, "titre": avant[slug]["titre"], "kind": "retiré"}); suivant += 1; nouveaux += 1
    json.dump(site, open(ETAT, "w", encoding="utf8"), ensure_ascii=False, indent=1, sort_keys=True)
    items[:] = items[-GARDER:]
    sortie["schema"] = 1
    new = json.dumps(sortie, ensure_ascii=False, indent=1)
    if not os.path.exists(SORTIE) or open(SORTIE, encoding="utf8").read() != new:
        os.makedirs(os.path.dirname(SORTIE), exist_ok=True)
        open(SORTIE, "w", encoding="utf8").write(new)
    print("documents :", len(site), "| nouvelles entrées :", nouveaux)
    return 0


if __name__ == "__main__":
    sys.exit(main())
