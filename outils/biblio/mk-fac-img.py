#!/usr/bin/env python3
"""Recadre les illustrations de faction (carrées, 1024) en bandeaux 3:1 WebP et écrit fac-img.json.
Usage : mk-fac-img.py dossier_png [decalages.json]   (decalages : {"id": y0})"""
import sys,os,json,base64,glob,io
from PIL import Image
import numpy as np
src=sys.argv[1];off=json.load(open(sys.argv[2])) if len(sys.argv)>2 else {}
out={};prev=[]
for f in sorted(glob.glob(os.path.join(src,'*_0.png'))):
    i=os.path.basename(f)[:-6];im=Image.open(f).convert('RGB');W,H=im.size
    w=int(W*0.82);h=int(w/3);x0=W-w;
    if i in off:y0=int(off[i])
    else:   # fenêtre la plus riche en détails (tête et torse), légèrement favorisée vers le haut
        g=np.array(im.convert('L'),float)[:,int(W*0.35):];e=(np.abs(np.diff(g,axis=0,prepend=g[:1]))+np.abs(np.diff(g,axis=1,prepend=g[:,:1]))).sum(1)
        c=np.concatenate([[0],np.cumsum(e)]);sc=[(c[y+h]-c[y])*(1.0-0.65*y/(H-h)) for y in range(0,H-h+1,8)];y0=int(np.argmax(sc))*8
    y0=max(0,min(H-h,y0))
    c=im.crop((x0,y0,x0+w,y0+h)).resize((660,220),Image.LANCZOS)
    b=io.BytesIO();c.save(b,'WEBP',quality=74,method=6)
    out[i]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode();prev.append((i,c,len(b.getvalue())))
json.dump(out,open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fac-img.json'),'w'),separators=(',',':'))
sheet=Image.new('RGB',(660*2,230*((len(prev)+1)//2)),(40,40,40))
for k,(i,c,n) in enumerate(prev):sheet.paste(c,((k%2)*660,(k//2)*230))
sheet.save(os.path.join(src,'_sheet.png'));print([(i,n) for i,_,n in prev])
