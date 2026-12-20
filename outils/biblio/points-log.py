#!/usr/bin/env python3
"""Journal des changements de points : data/biblio/points-log.json (affiché dans l'onglet « 💰 Points »).
Sans option : compare les fichiers wp-*.json du dernier commit (git HEAD) à ceux du dossier de travail
et ajoute les écarts de points au journal (appelé par la mise à jour quotidienne, avant le commit).
--seed <commit> : reconstruit le journal depuis ce commit jusqu'à maintenant, commit après commit."""
import glob, json, os, subprocess, sys, datetime
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(R, "data", "biblio", "points-log.json")
MAX = 2500

def git(*a):
    return subprocess.run(["git", "-C", R, *a], capture_output=True, text=True).stdout

def index(load):
    o = {}
    for f in load():
        for kind, key in (("fiche", "units"), ("amélioration", "enhancements")):
            for x in f.get(key, []):
                if x.get("pts") not in (None, ""):
                    o[(kind, x["id"])] = (x["n"], (x.get("f") if isinstance(x.get("f"), str) else ", ".join(x.get("f") or [])) or f.get("id", ""), x["pts"])
    return o

def from_rev(rev):
    def load():
        for p in sorted(glob.glob(os.path.join(R, "data/biblio/wp-*.json"))):
            rel = os.path.relpath(p, R)
            t = git("show", f"{rev}:{rel}")
            if t:
                yield json.loads(t)
    return index(load)

def from_disk():
    return index(lambda: (json.load(open(p, encoding="utf8")) for p in sorted(glob.glob(os.path.join(R, "data/biblio/wp-*.json")))))

def changes(a, b, date):
    out = []
    for k, (n, f, p) in b.items():
        if k in a and str(a[k][2]) != str(p):
            out.append({"d": date, "k": k[0], "n": n, "f": f, "o": int(a[k][2]), "p": int(p)})
    return out

def load_out():
    return json.load(open(OUT, encoding="utf8")) if os.path.exists(OUT) else {"schema": 1, "items": []}

def save(d):
    d["items"] = d["items"][:MAX]
    open(OUT, "w", encoding="utf8").write(json.dumps(d, ensure_ascii=False, separators=(",", ":")))

if "--seed" in sys.argv:
    start = sys.argv[sys.argv.index("--seed") + 1]
    revs = git("log", "--reverse", "--format=%h %ad", "--date=short", f"{start}..HEAD", "--", "data/biblio").strip().splitlines()
    prev = from_rev(start); items = []
    for line in revs:
        h, date = line.split()
        cur = from_rev(h)
        items = changes(prev, cur, date) + items
        prev = cur
    items = changes(prev, from_disk(), datetime.date.today().isoformat()) + items
    save({"schema": 1, "items": items}); print("journal reconstruit :", len(items))
else:
    d = load_out()
    c = changes(from_rev("HEAD"), from_disk(), datetime.date.today().isoformat())
    if c:
        d["items"] = c + d["items"]; save(d)
    print("points modifiés ajoutés :", len(c))
