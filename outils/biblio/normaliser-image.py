#!/usr/bin/env python3
"""Normalise une image d'arme pour HAMMER : fond uni #16181b exact, arme recadrée et agrandie
(même emprise que les armes générées : bord de 6 px sur 420 px), sortie WebP.
Usage : normaliser-image.py entrée.(png|jpg|webp) sortie.webp [--garder-fond]
        normaliser-image.py dossier_entrée dossier_sortie
Limite : une arme dont les couleurs ressemblent au fond d'origine peut être entamée ; relire le résultat."""
import sys,os
from PIL import Image,ImageFilter
import numpy as np
FOND=(0x16,0x18,0x1b);W=420;MARGE=6
def lis(p):
    im=Image.open(p)
    if im.mode in("RGBA","LA","P"):
        im=im.convert("RGBA");a=np.array(im)[...,3]
        if a.min()<250:   # image déjà transparente : le masque est son canal alpha
            return im.convert("RGB"),a.astype(float)/255
    return im.convert("RGB"),None
def masque(rgb):
    """Masque par texture : l'arme est détaillée, le fond (même avec halo ou dégradé) est lisse."""
    g=np.array(rgb.convert("L"),float);h,w=g.shape
    gx=np.abs(np.diff(g,axis=1,prepend=g[:,:1]));gy=np.abs(np.diff(g,axis=0,prepend=g[:1]))
    t=Image.fromarray(np.clip((gx+gy)*8,0,255).astype('uint8')).filter(ImageFilter.BoxBlur(max(2,min(w,h)//150)))
    t=np.array(t,float)/8
    bord=np.concatenate([t[:6].ravel(),t[-6:].ravel(),t[:,:6].ravel(),t[:,-6:].ravel()])
    seuil=max(3.0,np.percentile(bord,90)*1.8)
    return np.clip((t-seuil)/(seuil),0,1)
def geo(seed,allow,pas=4000):
    """Remplissage géodésique : étend `seed` à l'intérieur de `allow` (voisinage 4)."""
    r=seed&allow
    for _ in range(pas):
        n=r.copy();n[1:]|=r[:-1];n[:-1]|=r[1:];n[:,1:]|=r[:,:-1];n[:,:-1]|=r[:,1:];n&=allow
        if (n==r).all():break
        r=n
    return r
def plein(m8,k=4):
    """Objet plein : tout ce que le fond (connecté aux bords) n'atteint pas, en ne gardant que le plus gros bloc
    (retire étincelles et débris) ; travaille en basse résolution pour rester rapide."""
    w,h=m8.size;f=k;sm=m8.resize((max(8,w//f),max(8,h//f)),Image.BILINEAR)
    a=np.array(sm)>100;a=np.array(Image.fromarray((a*255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5)))>100
    bord=np.zeros_like(a);bord[0]=bord[-1]=True;bord[:,0]=bord[:,-1]=True
    fond=geo(bord&~a,~a);obj=~fond
    # plus gros bloc connexe
    rest=obj.copy();best=None;bn=0
    while rest.any():
        y,x=np.argwhere(rest)[0];sd=np.zeros_like(rest);sd[y,x]=True;c=geo(sd,rest);n=int(c.sum())
        if n>bn:best,bn=c,n
        rest&=~c
        if rest.sum()<bn:break
    return Image.fromarray((best*255).astype('uint8')).resize((w,h),Image.BILINEAR)
def masque_couleur(rgb):
    """Pour un fond sombre et fumeux : l'arme se distingue par sa couleur/luminosité par rapport au bord de l'image."""
    a=np.array(rgb,float);h,w,_=a.shape
    bord=np.concatenate([a[:8].reshape(-1,3),a[-8:].reshape(-1,3),a[:,:8].reshape(-1,3),a[:,-8:].reshape(-1,3)])
    ref=np.median(bord,0);d=np.abs(a-ref).max(2);sat=a.max(2)-a.min(2)
    v=np.maximum(d,sat*1.2);return np.clip((v-30)/30,0,1)
def traite(src,dst,garder=False,couleur=False):
    rgb,al=lis(src);a=al if al is not None else (masque_couleur(rgb) if couleur else masque(rgb))
    m=Image.fromarray((a*255).astype('uint8'))
    core=m.point(lambda v:255 if v>128 else 0).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))
    if al is None:   # détourage net : on ferme les trous, on garde un liseré fin
        sol=core.filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.MinFilter(15)).filter(ImageFilter.MaxFilter(3))
        try:
            pl=plein(sol);m=Image.fromarray(np.maximum(np.array(pl),np.array(core)*0).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2))
            core=pl.point(lambda v:255 if v>128 else 0)
        except Exception:
            m=sol.filter(ImageFilter.GaussianBlur(1.2))
    c=np.array(core)>0;ys=np.where(c.sum(1)>=3)[0];xs=np.where(c.sum(0)>=3)[0]
    if len(xs)<5 or len(ys)<5:raise SystemExit("arme introuvable sur "+src)
    box=(max(0,xs[0]-2),max(0,ys[0]-2),min(rgb.width,xs[-1]+3),min(rgb.height,ys[-1]+3))
    rgb=rgb.crop(box);m=m.crop(box).filter(ImageFilter.GaussianBlur(0.8))
    bw,bh=rgb.size;k=(W-2*MARGE)/max(bw,bh);nw,nh=max(1,round(bw*k)),max(1,round(bh*k))
    rgb=rgb.resize((nw,nh),Image.LANCZOS);m=m.resize((nw,nh),Image.LANCZOS)
    out=Image.new("RGB",(nw+2*MARGE,nh+2*MARGE),FOND);out.paste(rgb,(MARGE,MARGE),m)
    out.save(dst,"WEBP",lossless=True,method=6);return out.size
if __name__=="__main__":
    a=[x for x in sys.argv[1:] if not x.startswith("--")]
    if len(a)!=2:raise SystemExit(__doc__)
    if os.path.isdir(a[0]):
        os.makedirs(a[1],exist_ok=True)
        for r,_,fs in os.walk(a[0]):
            for f in fs:
                if f.lower().endswith((".png",".jpg",".jpeg",".webp")):
                    rel=os.path.relpath(r,a[0]);od=os.path.join(a[1],rel);os.makedirs(od,exist_ok=True)
                    d=os.path.join(od,os.path.splitext(f)[0]+".webp")
                    try:print(os.path.join(rel,f),"→",traite(os.path.join(r,f),d,couleur="--couleur" in sys.argv))
                    except SystemExit as e:print("ÉCHEC",f,e)
    else:print(traite(a[0],a[1],couleur="--couleur" in sys.argv))
