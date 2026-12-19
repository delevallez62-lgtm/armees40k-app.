#!/usr/bin/env python3
"""Surveille les PDF officiels Warhammer 40,000 (FR), compare leur texte et produit un journal exploitable par HAMMER.
Aucun texte de règle n'est inventé : les extraits sont des différences littérales du PDF officiel.
"""
import difflib, hashlib, json, os, re, subprocess, sys, tempfile, urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STATE = ROOT / "data/biblio/official-documents-state.json"
FEED = ROOT / "data/biblio/official-updates.json"
API = "https://www.warhammer-community.com/api/search/downloads/"
ASSETS = "https://assets.warhammer-community.com/"
UA = "HAMMER-V11-official-update-monitor/1.0"

def fetch_documents():
    payload = json.dumps({"index":"downloads_v2","searchTerm":"","gameSystem":"warhammer-40000","language":"french"}).encode()
    req = urllib.request.Request(API, data=payload, method="POST",
        headers={"Content-Type":"application/json","User-Agent":UA})
    with urllib.request.urlopen(req, timeout=60) as response:
        hits = json.load(response)["hits"]
    docs = {}
    for hit in hits:
        d = hit["id"]
        cats = [c.get("slug") for c in (d.get("download_categories") or []) if isinstance(c, dict)]
        # Keep only rules, faction packs, points and FAQ/errata related official downloads.
        relevant = any(re.search(r"rule|faction|point|faq|errat|update|datasheet|munitorum|balance", x or "", re.I) for x in cats)
        relevant = relevant or bool(re.search(r"rule|faction|point|faq|errat|update|balance|space marines|necron|tyranid|orks", d.get("title",""), re.I))
        if not relevant or not d.get("file"): continue
        docs[d["slug"]] = {"slug":d["slug"],"title":d["title"],"updated":d.get("last_updated"),
            "file":d["file"],"categories":cats,"url":ASSETS+d["file"]}
    return docs

def extract_pdf(url):
    with tempfile.TemporaryDirectory() as td:
        pdf = Path(td)/"source.pdf"
        req = urllib.request.Request(url, headers={"User-Agent":UA})
        with urllib.request.urlopen(req, timeout=120) as r: pdf.write_bytes(r.read())
        raw = subprocess.run(["pdftotext","-layout",str(pdf),"-"],capture_output=True,text=True,check=True).stdout
    return [re.sub(r"\\s+"," ",x).strip() for x in raw.splitlines() if x.strip()]

def main():
    if not shutil_which("pdftotext"):
        raise SystemExit("pdftotext absent : installer poppler-utils dans le workflow")
    docs = fetch_documents()
    previous = json.loads(STATE.read_text("utf-8")) if STATE.exists() else {}
    history = json.loads(FEED.read_text("utf-8")) if FEED.exists() else {"schema":1,"items":[]}
    changed = []
    for slug, doc in sorted(docs.items()):
        old = previous.get(slug)
        if old and not old.get("_removed") and old.get("file")==doc["file"] and old.get("updated")==doc["updated"]:
            continue
        try:
            lines = extract_pdf(doc["url"])
        except Exception as exc:
            print("PDF ignoré (téléchargement/extraction impossible):", doc["title"], str(exc))
            continue
        text = "\\n".join(lines)
        digest = hashlib.sha256(text.encode("utf-8")).hexdigest()
        if old and old.get("sha256")==digest:
            previous[slug] = {**doc,"sha256":digest}
            continue
        old_lines = old.get("text",[]) if old else []
        diff = list(difflib.unified_diff(old_lines, lines, fromfile="ancienne version", tofile="nouvelle version", lineterm=""))
        added = [x[1:] for x in diff if x.startswith("+") and not x.startswith("+++")]
        removed = [x[1:] for x in diff if x.startswith("-") and not x.startswith("---")]
        changed.append({"id":slug,"title":doc["title"],"updated":doc["updated"],
            "categories":doc["categories"],"source":doc["url"],"sha256":digest,
            "kind":"new" if not old else "modified",
            "added":added[:160],"removed":removed[:160],
            "note":"Extraits textuels comparés automatiquement au PDF précédent. À interpréter avec le document officiel.",
            "language":"fr"})
        previous[slug] = {**doc,"sha256":digest,"text":lines,"_removed":False}
        print(("NOUVEAU" if not old else "MODIFIÉ"),doc["title"],"ajouts",len(added),"retraits",len(removed))
    # Les documents retirés du site sont signalés, mais ne provoquent pas la suppression des règles de HAMMER.
    for slug, old in previous.items():
        if slug not in docs and not old.get("_removed"):
            old["_removed"] = True
            changed.append({"id":slug,"title":old.get("title",slug),"kind":"removed_from_downloads",
                "updated":old.get("updated"),"source":old.get("url"),"added":[],"removed":[],
                "note":"Document absent du catalogue officiel actuel ; aucune règle n'est supprimée automatiquement."})
    if changed:
        history["items"] = (changed + history.get("items",[]))[:200]
        history["generated"] = datetime.now(timezone.utc).isoformat()
    STATE.parent.mkdir(parents=True,exist_ok=True)
    # Keep extracted previous text to make the next comparison possible.
    STATE.write_text(json.dumps(previous,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    FEED.write_text(json.dumps(history,ensure_ascii=False,indent=2),encoding="utf-8")
    print("Surveillance officielle terminée :",len(docs),"documents suivis,",len(changed),"changement(s).")

def shutil_which(name):
    import shutil
    return shutil.which(name)

if __name__=="__main__": main()
