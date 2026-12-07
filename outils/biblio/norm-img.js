/* Normalisation d'une image d'arme (hors ligne) : fond uni #16181b, arme détourée par sa texture, recadrée et agrandie.
   Même algorithme que outils/biblio/normaliser-image.py. Retourne un canvas, ou null si l'arme n'est pas trouvée. */
function cdkNorm(im){
 const FOND=[22,24,27],W=420,MG=6,MAXW=640;
 const sc=Math.min(1,MAXW/Math.max(im.width,im.height)),w=Math.max(2,Math.round(im.width*sc)),h=Math.max(2,Math.round(im.height*sc));
 const cv=document.createElement("canvas");cv.width=w;cv.height=h;const cx=cv.getContext("2d",{willReadFrequently:true});cx.drawImage(im,0,0,w,h);
 let id;try{id=cx.getImageData(0,0,w,h)}catch(_){return null}
 const d=id.data,n=w*h;let amin=255;for(let i=3;i<d.length;i+=4)if(d[i]<amin)amin=d[i];
 const g=new Float32Array(n);for(let i=0;i<n;i++)g[i]=.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2];
 /* masque */
 let m=new Float32Array(n);
 if(amin<250){for(let i=0;i<n;i++)m[i]=d[i*4+3]/255}
 else{
  const t=new Float32Array(n);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;t[i]=(Math.abs(g[i]-g[x?i-1:i])+Math.abs(g[i]-g[y?i-w:i]))*8}
  const r=Math.max(2,Math.floor(Math.min(w,h)/150)),tb=boxBlur(t,w,h,r);for(let i=0;i<n;i++)tb[i]=Math.min(255,tb[i])/8;
  const bd=[];const E=6;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(y<E||y>=h-E||x<E||x>=w-E)bd.push(tb[y*w+x]);
  bd.sort((a,b)=>a-b);const p90=bd[Math.floor(bd.length*.9)]||0,seuil=Math.max(3,p90*1.8);
  for(let i=0;i<n;i++)m[i]=Math.max(0,Math.min(1,(tb[i]-seuil)/seuil));
 }
 let core=new Uint8Array(n);for(let i=0;i<n;i++)core[i]=m[i]>.5?255:0;
 core=morph(core,w,h,2,0);core=morph(core,w,h,2,1);                 /* ouverture 5×5 */
 const rows=new Int32Array(h),cols=new Int32Array(w);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(core[y*w+x]){rows[y]++;cols[x]++}
 let x0=-1,x1=-1,y0=-1,y1=-1;for(let x=0;x<w;x++)if(cols[x]>=3){if(x0<0)x0=x;x1=x}for(let y=0;y<h;y++)if(rows[y]>=3){if(y0<0)y0=y;y1=y}
 if(x0<0||y0<0||x1-x0<5||y1-y0<5)return null;
 if(amin>=250){let s=morph(core,w,h,7,1);s=morph(s,w,h,7,0);s=morph(s,w,h,1,1);const f=new Float32Array(n);for(let i=0;i<n;i++)f[i]=s[i]/255;m=boxBlur(boxBlur(f,w,h,1),w,h,1)}
 x0=Math.max(0,x0-2);y0=Math.max(0,y0-2);x1=Math.min(w-1,x1+2);y1=Math.min(h-1,y1+2);
 const bw=x1-x0+1,bh=y1-y0+1;
 /* image et masque recadrés (couleurs sans alpha + alpha = masque) */
 const cc=document.createElement("canvas");cc.width=bw;cc.height=bh;const cc2=cc.getContext("2d"),od=cc2.createImageData(bw,bh);
 for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){const s=((y+y0)*w+x+x0),o=(y*bw+x)*4;od.data[o]=d[s*4];od.data[o+1]=d[s*4+1];od.data[o+2]=d[s*4+2];od.data[o+3]=Math.round(Math.max(0,Math.min(1,m[s]))*255)}
 cc2.putImageData(od,0,0);
 const k=(W-2*MG)/Math.max(bw,bh),nw=Math.max(1,Math.round(bw*k)),nh=Math.max(1,Math.round(bh*k));
 const out=document.createElement("canvas");out.width=nw+2*MG;out.height=nh+2*MG;const ox=out.getContext("2d");
 ox.fillStyle="rgb("+FOND.join(",")+")";ox.fillRect(0,0,out.width,out.height);
 ox.imageSmoothingQuality="high";ox.drawImage(cc,MG,MG,nw,nh);return out}
function boxBlur(a,w,h,r){const o=new Float32Array(a.length),t=new Float32Array(a.length),k=2*r+1;
 for(let y=0;y<h;y++){let s=0;const b=y*w;for(let x=-r;x<=r;x++)s+=a[b+Math.min(w-1,Math.max(0,x))];for(let x=0;x<w;x++){t[b+x]=s/k;s+=a[b+Math.min(w-1,x+r+1)]-a[b+Math.max(0,x-r)]}}
 for(let x=0;x<w;x++){let s=0;for(let y=-r;y<=r;y++)s+=t[Math.min(h-1,Math.max(0,y))*w+x];for(let y=0;y<h;y++){o[y*w+x]=s/k;s+=t[Math.min(h-1,y+r+1)*w+x]-t[Math.max(0,y-r)*w+x]}}return o}
function morph(a,w,h,r,dil){const t=new Uint8Array(a.length),o=new Uint8Array(a.length);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=dil?0:255;for(let j=-r;j<=r;j++){const xx=x+j;if(xx<0||xx>=w)continue;const q=a[y*w+xx];if(dil?q>v:q<v)v=q}t[y*w+x]=v}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=dil?0:255;for(let j=-r;j<=r;j++){const yy=y+j;if(yy<0||yy>=h)continue;const q=t[yy*w+x];if(dil?q>v:q<v)v=q}o[y*w+x]=v}return o}
