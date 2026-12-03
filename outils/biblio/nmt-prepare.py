#!/usr/bin/env python3
"""Prépare les fichiers du traducteur local (data/nmt/) : moteur Bergamot (npm @browsermt/bergamot-translator 0.4.9, MPL-2.0)
et modèle officiel Mozilla Translations en→fr « base-memory » (MPL-2.0, téléchargé depuis le stockage officiel de Mozilla).
Écrit data/nmt/ + outils/biblio/nmt-files.json (tailles + SHA-256, embarqués dans l'appli : le contrôle d'intégrité ne dépend pas du serveur).
Usage : nmt-prepare.py [dossier du dépôt]"""
import sys,os,json,hashlib,gzip,urllib.request
R=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
D=os.path.join(R,'data','nmt')
JS='https://cdn.jsdelivr.net/npm/@browsermt/bergamot-translator@0.4.9/'
MZ='https://storage.googleapis.com/moz-fx-translations-data--303e-prod-translations-data/models/en-fr/retrain_hr_NLIxDbE1TBGyOTI-zwZagw/exported/'
def get(u):
    with urllib.request.urlopen(u,timeout=300) as r:return r.read()
F=[('translator.js','engine/translator.js',JS+'translator.js',0),
   ('translator-worker.js','engine/worker/translator-worker.js',JS+'worker/translator-worker.js',0),
   ('bergamot-translator-worker.js','engine/worker/bergamot-translator-worker.js',JS+'worker/bergamot-translator-worker.js',0),
   ('bergamot-translator-worker.wasm','engine/worker/bergamot-translator-worker.wasm',JS+'worker/bergamot-translator-worker.wasm',0),
   ('model','en-fr/model.enfr.intgemm.alphas.bin',MZ+'model.enfr.intgemm.alphas.bin.gz',1),
   ('lex','en-fr/lex.50.50.enfr.s2t.bin',MZ+'lex.50.50.enfr.s2t.bin.gz',1),
   ('vocab','en-fr/vocab.enfr.spm',MZ+'vocab.enfr.spm.gz',1)]
out=[]
for k,p,u,gz in F:
    b=get(u)
    if gz:b=gzip.decompress(b)
    f=os.path.join(D,p);os.makedirs(os.path.dirname(f),exist_ok=True);open(f,'wb').write(b)
    out.append({'k':k,'path':p,'size':len(b),'sha':hashlib.sha256(b).hexdigest(),'grp':'model' if gz else 'engine'});print(k,len(b))
json.dump(out,open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'nmt-files.json'),'w'),indent=1)
open(os.path.join(D,'LICENCES.md'),'w',encoding='utf8').write("""# Traducteur local (facultatif)
- Moteur : bergamot-translator 0.4.9 (npm @browsermt/bergamot-translator) — licence MPL-2.0.
- Modèle : Mozilla Translations, anglais → français, architecture base-memory (modèle « Release » du registre officiel,
  fichiers `*.bin.gz` du stockage de Mozilla, décompressés sans modification) — fichiers de modèle distribués sous licence MPL-2.0
  (README de https://github.com/mozilla/translations). Entraîné sur des corpus parallèles ouverts (OPUS) aux licences variées.
- Les SHA-256 attendus sont inscrits dans l'application (`outils/biblio/nmt-files.json`).
""")
