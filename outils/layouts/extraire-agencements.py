#!/usr/bin/env python3
"""Extrait les 45 agencements de terrain (pages 9 à 53) du « Compagnon de Rencontre Warhammer » officiel (français)
et écrit data/layouts/pN.webp + data/layouts/manifest.json (sans IA, sans clé).
Usage : extraire-agencements.py [fichier.pdf]   (sans argument : télécharge la dernière version depuis Warhammer Community)
Sécurité : si le PDF n'a pas la forme attendue (45 pages « AGENCEMENT A/B/C », cadres trouvés), rien n'est modifié."""
import sys,os,re,json,hashlib,subprocess,tempfile,urllib.request
import numpy as np,cv2
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..');D=os.path.join(R,'data','layouts')
sys.path.insert(0,os.path.join(R,'outils'))
P1,P2=9,53
def sh(*a):return subprocess.run(a,capture_output=True,text=True).stdout
def main():
    src=None;nom=''
    if len(sys.argv)>1:src=sys.argv[1];nom=sys.argv[2] if len(sys.argv)>2 else os.path.basename(src)
    else:
        from importlib.machinery import SourceFileLoader
        wc=SourceFileLoader('wc',os.path.join(R,'outils','verifier-wc.py')).load_module()
        d=wc.documents().get('warhammer-event-companion')
        if not d:print('Compagnon de Rencontre introuvable : on garde les agencements actuels');return 3
        nom=d['fichier']
        mf=os.path.join(D,'manifest.json')
        if os.path.exists(mf) and json.load(open(mf)).get('fichier')==nom:print('agencements déjà à jour');return 3
        src=os.path.join(tempfile.mkdtemp(),'ec.pdf');urllib.request.urlretrieve(wc.ASSETS+nom,src)
    tmp=tempfile.mkdtemp();sh('pdftoppm','-r','120','-f',str(P1),'-l',str(P2),'-png',src,tmp+'/n')
    out={};labs=[]
    for p in range(P1,P2+1):
        t=sh('pdftotext','-layout','-f',str(p),'-l',str(p),src,'-')
        a=re.search(r'AGENCEMENT\s+([A-C])',t);v=[l for l in t.split('\n') if re.search(r'\bVS\b',l)]
        if not a or not v:print('page',p,': forme inattendue, abandon');return 1
        labs.append((p,a.group(1),re.sub(r'\s+',' ',v[0]).strip()))
        f=[x for x in os.listdir(tmp) if x.startswith('n-') and int(x[2:-4])==p]
        if not f:print('page',p,'non rendue');return 1
        f=os.path.join(tmp,f[0]);g=cv2.imread(f,0)
        m=cv2.morphologyEx((g<50).astype(np.uint8)*255,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
        cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
        x,y,w,h=cv2.boundingRect(max(cs,key=lambda c:cv2.boundingRect(c)[2]*cv2.boundingRect(c)[3]))
        if w<450 or h<650:print('page',p,': cadre introuvable, abandon');return 1
        im=Image.open(f).convert('RGB');W,H=im.size
        out[p]=im.crop((max(0,x-55),max(0,y-3),min(W,x+w+55),min(H,y+h+50)))
    mf0=os.path.join(D,'manifest.json')
    if os.path.exists(mf0):
        prev=json.load(open(mf0)).get('etiquettes') or {}
        if prev and any(prev.get(str(p))!=[l,v] for p,l,v in labs):print("l'ordre des agencements a changé : correspondance de l'appli à revoir, rien modifié");return 1
    os.makedirs(D,exist_ok=True);pages={}
    for p,im in out.items():
        fp=os.path.join(D,'p%d.webp'%p);im.save(fp,'WEBP',quality=80,method=6);pages[str(p)]=hashlib.sha1(open(fp,'rb').read()).hexdigest()[:10]
    old={}
    mf=os.path.join(D,'manifest.json')
    if os.path.exists(mf):old=json.load(open(mf)).get('pages',{})
    chg=[p for p in pages if old.get(p)!=pages[p]]
    json.dump({'fichier':nom,'pages':pages,'etiquettes':{str(p):[l,v] for p,l,v in labs}},open(mf,'w',encoding='utf8'),ensure_ascii=False,indent=0)
    print('agencements écrits :',len(pages),'dont modifiés :',len(chg));return 0
if __name__=='__main__':sys.exit(main())
