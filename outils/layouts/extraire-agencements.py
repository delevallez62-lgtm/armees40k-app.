#!/usr/bin/env python3
"""Extrait les agencements de terrain du « Compagnon de Rencontre Warhammer » officiel (français), sans IA.
Même nom (lettre + missions) qu'un agencement existant : l'image data/layouts/pN.webp est remplacée.
Nom inconnu : image dans data/layouts/nouveaux/ et entrée dans nouveaux.json ; l'appli demande à l'utilisateur de valider.
Usage : extraire-agencements.py [fichier.pdf]   (sans argument : télécharge la dernière version depuis Warhammer Community)
Sécurité : si aucun agencement n'est reconnu, rien n'est modifié."""
import sys,os,re,json,hashlib,subprocess,tempfile,urllib.request
import numpy as np,cv2
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..');D=os.path.join(R,'data','layouts')
sys.path.insert(0,os.path.join(R,'outils'))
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
    txt=sh('pdftotext','-layout',src,'-').split('\f')
    norm=lambda l,v:(l,re.sub(r'\s+',' ',v.replace('’',"'")).strip().upper())
    found=[]
    for p,t in enumerate(txt,1):
        a=re.search(r'AGENCEMENT\s+([A-Z])\b',t);v=[l for l in t.split('\n') if re.search(r'\bVS\b',l)]
        if a and v:found.append((p,)+norm(a.group(1),v[0]))
    if not found:print('aucun agencement reconnu, rien modifié');return 1
    tmp=tempfile.mkdtemp();mf=os.path.join(D,'manifest.json')
    old=json.load(open(mf,encoding='utf8')) if os.path.exists(mf) else {}
    pages=dict(old.get('pages',{}));labs=dict(old.get('etiquettes',{}))
    premier=not labs
    slot={norm(*x):k for k,x in labs.items()}
    nf=os.path.join(D,'nouveaux.json')
    nv={x['id']:x for x in (json.load(open(nf,encoding='utf8'))['items'] if os.path.exists(nf) else [])}
    os.makedirs(os.path.join(D,'nouveaux'),exist_ok=True)
    vus=set();chg=0;neufs=0
    for p,l,v in found:
        pre=os.path.join(tmp,'n%d'%p);sh('pdftoppm','-r','120','-f',str(p),'-l',str(p),'-png','-singlefile',src,pre)
        g=cv2.imread(pre+'.png',0)
        if g is None:print('page',p,'non rendue');continue
        m=cv2.morphologyEx((g<50).astype(np.uint8)*255,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
        cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
        x,y,w,h=cv2.boundingRect(max(cs,key=lambda c:cv2.boundingRect(c)[2]*cv2.boundingRect(c)[3])) if cs else (0,0,0,0)
        if w<450 or h<650:print('page',p,': cadre introuvable, ignorée');continue
        im=Image.open(pre+'.png').convert('RGB');W,H=im.size
        im=im.crop((max(0,x-55),max(0,y-3),min(W,x+w+55),min(H,y+h+50)))
        k=slot.get((l,v)) or (str(p) if premier else None)
        if k in vus:k=None
        ident=re.sub(r'[^a-z0-9]+','-',(l+' '+v).lower()).strip('-')
        rel='p%s.webp'%k if k else 'nouveaux/%s.webp'%ident
        fp=os.path.join(D,rel);im.save(fp,'WEBP',quality=80,method=6)
        sha=hashlib.sha1(open(fp,'rb').read()).hexdigest()[:10]
        if k:
            vus.add(k);chg+=pages.get(k)!=sha;pages[k]=sha;labs[k]=[l,v];continue
        meme=any(norm(*x)[1]==v for x in labs.values())
        nv[ident]={'id':ident,'nom':v+' — Agencement '+l,'image':rel,'h':sha,'page':p,'fichier':nom,
            'destination':('À ranger avec les autres agencements « %s » (nouvelle variante %s).' if meme else 'Nouvelle combinaison de missions « %s » (agencement %s).')%(v,l)}
        neufs+=1
    json.dump({'fichier':nom,'pages':pages,'etiquettes':labs},open(mf,'w',encoding='utf8'),ensure_ascii=False,indent=0)
    json.dump({'items':list(nv.values())},open(nf,'w',encoding='utf8'),ensure_ascii=False,indent=1)
    print('agencements remplacés :',chg,'| nouveaux à valider :',neufs,'| absents du nouveau document (conservés) :',len(set(labs)-vus));return 0
if __name__=='__main__':sys.exit(main())
