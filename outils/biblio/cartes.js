/* ===== Cartes d'équipement (affichage uniquement) =====
   Remplace seulement la section « Que veux-tu changer ? » de la fiche d'une figurine par 4 tiroirs de petites cartes.
   AUCUNE règle ici : les options, les blocages et leurs raisons viennent de EQE.options / EQE.validate ; un clic sur une carte
   déclenche exactement les mêmes gestionnaires qu'avant (figo / figbase / figall). Le mode « liste » reste disponible. */
const CDK=(()=>{
const MK="hammer-cdk-mode",DRW=[["r","Armes à distance","🎯"],["s","Armes spéciales","💥"],["m","Armes de mêlée","⚔️"],["o","Options d'équipement","🎒"]];
const IMG=new Map();let ILOAD=0,CDB=null;
const on=()=>{try{return localStorage.getItem(MK)!=="list"}catch(_){return true}};
/* identifiant stable d'une arme : le même pour le nom anglais et le nom français (jamais une simple ressemblance de nom) */
const wid=n=>"w:"+lckBase(String(n||"").replace(/^➤\s*/,"").replace(/^(?:up to\s+)?\d+\s*[x×]?\s+/i,""));
const cdb=()=>CDB||(CDB=new Promise((ok,ko)=>{try{const r=indexedDB.open("hammer-wimg",1);r.onupgradeneeded=()=>r.result.createObjectStore("i");r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)}catch(x){ko(x)}}));
async function iload(){if(ILOAD)return;ILOAD=1;try{const d=await cdb();await new Promise(res=>{const tx=d.transaction("i","readonly"),s=tx.objectStore("i"),q=s.openCursor();q.onsuccess=()=>{const c=q.result;if(c){IMG.set(c.key,c.value);c.continue()}else res()};q.onerror=()=>res()});if(IMG.size&&BLD&&BLD.figSheet&&on())try{render()}catch(_){}}catch(_){}}
async function iput(id,url){IMG.set(id,url);try{const d=await cdb();await new Promise(r=>{const tx=d.transaction("i","readwrite");tx.objectStore("i").put(url,id);tx.oncomplete=r;tx.onerror=r})}catch(_){}}
async function idel(id){IMG.delete(id);try{const d=await cdb();await new Promise(r=>{const tx=d.transaction("i","readwrite");tx.objectStore("i").delete(id);tx.oncomplete=r;tx.onerror=r})}catch(_){}}
/* illustrations génériques : dessinées d'après le TYPE de profil (distance / mêlée), jamais d'après une ressemblance de nom */
const SV={
 rifle:'<path d="M4 24h70l6-3h30v4H80l-4 3H40l-4 8h-8l3-8H4z"/><rect x="58" y="15" width="16" height="6" rx="1"/>',
 pistol:'<path d="M30 14h50v8H64l-4 14H48l3-14H30z"/><path d="M80 16h14"/>',
 heavy:'<path d="M4 20h86v8H4z"/><path d="M90 17h22v14H90z"/><path d="M22 28l-8 10M44 28l8 10"/><rect x="40" y="12" width="20" height="8" rx="1"/>',
 blade:'<path d="M14 36L96 8l8 4-72 28z"/><path d="M8 40l14-8M20 30l8 8"/>',
 box:'<rect x="34" y="8" width="52" height="30" rx="4"/><path d="M34 18h52M60 18v20"/>'};
const ico=k=>`<svg viewBox="0 0 120 46" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${SV[k]||SV.box}</svg>`;
function gclass(ws,fxk){if(!ws||!ws.length)return"box";const w=ws[0],mel=!w.range||/m[êe]l/i.test(w.range);if(mel)return"blade";const caps=String(w.caps||"").toLowerCase();
 if(/pistol|pistolet|rapproch/.test(caps))return"pistol";if(/heavy|lourd|blast|déflagration|torrent|indirect/.test(caps))return"heavy";return"rifle"}
function pictoOf(id,k,gen){const u=IMG.get(id);return u?`<span class="cdi has"><img src="${u}" alt=""></span>`:`<span class="cdi gen" title="Illustration générique (aucune image exacte pour cette arme)">${ico(k)}</span>`}
/* caractéristiques compactes d'une liste d'objets (profil de la bibliothèque, ou profil fourni à défaut) */
function stat(e,items){let ws=[];try{ws=wob(e,items)}catch(_){}
 if(ws.length){const w=ws[0],mel=!w.range||/m[êe]l/i.test(w.range),caps=String(w.caps||"").split(/\s*,\s*/).filter(x=>x&&x!=="-");
  return{k:gclass(ws),m:mel,rg:mel?"Mêlée":String(w.range)+(/^\d/.test(w.range)?"″":""),f:w.f,pa:w.pa,d:w.d,a:w.a,caps,more:ws.length-1,ws}}
 try{const L=(items||[]).flatMap(it=>eqfx(e,it.n)).filter(x=>x.k==="pr");if(L.length){const x=L[0];return{k:x.m?"blade":"rifle",m:!!x.m,rg:x.m?"Mêlée":String(x.r)+(/^\d/.test(x.r)?"″":""),f:x.f,pa:x.p,d:x.d,a:x.a,caps:x.caps||[],more:L.length-1,ws:[]}}}catch(_){}
 return null}
const g1=x=>x==null||x===""||x==="—"?"–":x;
/* une carte : tout vient des paramètres ; `attr` = attributs data-* du gestionnaire existant */
function card(p){const s=p.st,id=p.id,k=s?s.k:"box";
 const cls=["cdc",p.on?"on":"",p.off?"off":"",p.fix?"fix":"",s?(s.m?"km":"kt"):""].filter(Boolean).join(" ");
 const main=`<${p.attr?"button type=\"button\"":"div"} class="cdm"${p.attr?" "+p.attr+(p.off?" disabled":""):""}><span class="cdi-w">${pictoOf(id,k)}</span><b class="cdn">${E(p.name)}</b><span class="cds">${s&&s.caps.length?E(s.caps.slice(0,3).join(" · ")):s?(s.m?"Mêlée":"Tir"):E(p.sub||"Équipement")}</span>${s?`<span class="cdr"><i>${s.m?"TYPE":"PORTÉE"}</i><b>${E(s.rg)}</b></span><span class="cdf">A${E(g1(s.a))} · F${E(g1(s.f))} · PA${E(g1(s.pa))} · D${E(g1(s.d))}${s.more>0?" · +"+s.more+" mode"+(s.more>1?"s":""):""}</span>`:`<span class="cdr"><i>&nbsp;</i><b>&nbsp;</b></span><span class="cdf">${E(p.note||"Pas de profil dans les données")}</span>`}${p.pts?`<span class="cdp">+${p.pts} pts</span>`:""}<span class="cdt ${p.tcls||""}">${p.tag}</span></${p.attr?"button":"div"}>`;
 return`<div class="${cls}">${main}<button type="button" class="cdc-im" data-bld="cimg" data-w="${E(id)}" data-n="${E(p.name)}" aria-label="Image de ${E(p.name)}" title="Ajouter ou changer l'image">${IMG.has(id)?"🖼":"📷"}</button>${p.why?`<small class="cdw" title="${E(p.why)}">🔒 ${E(p.why)}</small>`:""}${p.all||""}</div>`}
/* type de tiroir d'une règle (d'après les armes concernées ; sans profil → options) */
function drawerOf(e,o){const from=(o.rule.from||[]).map(n=>({n})),af=[].concat(...o.rule.alts);let kf="n";try{kf=kindOf(wob(e,from))}catch(_){}
 let ka="n";try{ka=kindOf(wob(e,af))}catch(_){}
 if(!from.length)return ka==="n"?"o":"s";if(kf==="m")return"m";if(kf==="t"||kf==="x")return"r";return ka==="n"?"o":(ka==="m"?"m":"r")}
function html(c,e,M,v,sel,FX,lib){iload();
 const f=c.figs[sel],opts=EQE.options(M,c.size,c.figs,sel),fin=(v.final[sel]||[]),hasIt=n=>fin.some(x=>x.q>0&&lckBase(x.n)===lckBase(n));
 const D={r:{c:[],s:[]},s:{c:[],s:[]},m:{c:[],s:[]},o:{c:[],s:[]}},cov=new Set();
 opts.forEach(o=>{const d=drawerOf(e,o),r=o.rule,selA=o.alts.find(x=>x.sel),hasFrom=!!(r.from&&r.from.length),gone=hasFrom&&!selA&&!r.from.every(hasIt),cur=((f.c||{})[r.id]||[]).length;
  (r.from||[]).forEach(n=>cov.add(lckBase(n)));if(selA)(r.alts[selA.ai]||[]).forEach(x=>cov.add(lckBase(x.n)));
  const used=c.figs.filter(g=>((g.c||{})[r.id]||[]).length).length,cap=(typeof o.cap==="number"&&o.cap>0)?o.cap:null,pw=((pcOf(e.lib)||{}).wg)||[];
  let h=`<div class="cdg"><div class="cdgh">${hasFrom?"Remplacer · "+E(o.from):"Ajouter"}${r.bsd?' <span class="cdbs" title="Option lue dans BSData">BSData</span>':""}${cap!=null?`<span class="cdq">${used} / ${cap} dans l'unité</span>`:""}</div><div class="cdgr">`;
  if(hasFrom){const items=r.from.map(n=>({n})),st=stat(e,items);
   h+=card({id:wid(r.from[0]),name:o.from,st,on:!selA&&!gone,off:gone,why:gone?"remplacé par un autre choix":"",tag:gone?"🔒 REMPLACÉ":selA?"REVENIR ↩":"ÉQUIPÉ",tcls:!selA&&!gone?"eq":"",attr:`data-bld="figbase" data-r="${r.id}"`,sub:"De base"})}
  o.alts.slice().sort((x,y)=>(y.ok||y.sel?1:0)-(x.ok||x.sel?1:0)).forEach(a=>{const items=r.alts[a.ai]||[],st=stat(e,items);let pts=0;items.forEach(x=>{const m=pw.find(w=>lckBase(w.n)===lckBase(x.n));if(m)pts+=(x.q||1)*m.pts});
   const lock=!a.ok&&!a.sel;
   h+=card({id:wid((items[0]||{}).n),name:a.txt,st,on:a.sel,off:lock,why:lock?a.why:"",pts,tag:a.sel?(hasFrom?"ÉQUIPÉ ✓":"RETIRER −"):lock?"INDISPONIBLE":"CHOISIR +",tcls:a.sel?"eq":lock?"no":"",attr:`data-bld="figo" data-r="${r.id}" data-a="${a.ai}"`,sub:hasFrom?"Remplacement":"Option",
    all:a.ok&&r.kind==="any"?`<button type="button" class="cdall" data-bld="figall" data-r="${r.id}" data-a="${a.ai}" title="Appliquer à toutes les figurines possibles">Toutes</button>`:""})});
  h+=`</div></div>`;D[d].c.push(h);D[d].s.push(selA?"✓ "+selA.txt:(hasFrom?o.from:"aucun"))});
 /* ce que porte la figurine et qui n'est lié à aucune option : équipement inclus (non modifiable) */
 fin.filter(x=>x.q>0&&!cov.has(lckBase(x.n))).forEach(x=>{const items=[{n:x.n}],st=stat(e,items);let d="o";if(st)d=st.m?"m":"r";
  D[d].c.unshift(`<div class="cdg fixg"><div class="cdgr">${card({id:wid(x.n),name:EQE.itemTxt(x.n)+(x.q>1?" ×"+x.q:""),st,fix:true,tag:"INCLUSE",tcls:"inc",sub:"Inclus"})}</div></div>`);D[d].s.unshift(EQE.itemTxt(x.n)+(x.q>1?" ×"+x.q:""))});
 const open=BLD.cdr;
 let h=`<div class="cdk"><div class="cdkh"><span>Équipement de la figurine</span><button type="button" class="cdmode" data-bld="cmode" title="Revenir à l'affichage en liste">☰ Liste</button></div>`;
 DRW.forEach(([k,t,ic])=>{const dd=D[k];if(!dd.c.length)return;const sm=dd.s.join(" · ");
  h+=`<section class="cdd${open===k?" open":""}" data-cd="${k}"><button type="button" class="cdh" data-bld="cdr" data-k="${k}" aria-expanded="${open===k}"><span class="cdhi">${ic}</span><span class="cdht"><b>${t}</b><small>${E(sm||"—")}</small></span><span class="cdhc">▾</span></button><div class="cdbx"><div class="cdbi">${dd.c.join("")}</div></div></section>`});
 if(!DRW.some(([k])=>D[k].c.length))h+=`<p class="cdnone">Cette figurine n'a aucun équipement connu.</p>`;
 /* récapitulatif + confirmation : l'état vient de la validation existante */
 const hard=v.errors.filter(x=>!x.soft),ok=!hard.length;
 h+=`<div class="cdsum"><div class="cdsh">APERÇU DE LA FIGURINE</div>${fin.filter(x=>x.q>0).map(x=>`<div class="cdsl"><span>${E(EQE.itemTxt(x.n))}</span><b>${x.q>1?x.q+" ×":"1 ×"}</b></div>`).join("")||'<p class="cdnone">Aucun équipement connu.</p>'}<div class="cdsv ${ok?(M.reliable?"ok":"part"):"bad"}"><b>${ok?(M.reliable?"✅ Équipement valide":"🟡 Aucune erreur — vérification partielle"):"❌ Équipement à corriger"}</b>${ok?(M.reliable?"<span>Aucun choix obligatoire ne manque.</span>":""):`<span>${hard.slice(0,3).map(x=>E(x.msg)).join("<br>")}</span>`}</div><button type="button" class="cdok" data-bld="figback" ${ok?"":"disabled"}>CONFIRMER L'ÉQUIPEMENT</button></div></div>`;
 try{h+=fxBlockHtml(FX)}catch(_){}
 return h}
/* ----- fenêtre « image de l'arme » : aperçu, validation, remplacement, suppression ----- */
function imgModal(id,name){document.getElementById("cdim")&&document.getElementById("cdim").remove();
 const ov=document.createElement("div");ov.id="cdim";ov.className="ov na";let pend=null;
 const q="https://www.google.com/search?tbm=isch&q="+encodeURIComponent(name+" Warhammer 40000");
 const draw=()=>{const cur=pend||IMG.get(id);ov.innerHTML=`<div class="pn dlgp na cdpn"><h3 style="margin:0 0 6px">Image de « ${E(name)} »</h3><div class="cdprev">${cur?`<img src="${cur}" alt="">`:`<span class="cdi gen">${ico("box")}</span><p class="mu">Aucune image : une illustration générique est affichée.</p>`}</div><p class="mu" style="font-size:12px;margin:8px 0">L'image est enregistrée sur ce téléphone pour cette arme précise (identifiant ${E(id)}) et reste visible hors ligne. Utilise seulement une image dont tu as le droit de te servir.</p><div class="cdbtn"><button type="button" class="b p" data-a="pick">📁 Choisir une image</button><a class="b" href="${q}" target="_blank" rel="noopener noreferrer" style="text-align:center;text-decoration:none">🔎 Chercher sur Internet</a>${pend?`<button type="button" class="b p" data-a="ok">✔ Valider cette image</button>`:""}${!pend&&IMG.has(id)?`<button type="button" class="b x" data-a="del">🗑 Supprimer l'image</button>`:""}<button type="button" class="b" data-a="no">Fermer</button></div></div>`};
 draw();document.body.appendChild(ov);
 ov.addEventListener("click",async ev=>{if(ev.target===ov){ov.remove();return}const b=ev.target.closest("[data-a]");if(!b)return;const a=b.dataset.a;
  if(a==="no"){ov.remove();return}
  if(a==="del"){await idel(id);ov.remove();try{render()}catch(_){}return}
  if(a==="ok"){await iput(id,pend);ov.remove();try{toast("Image enregistrée")}catch(_){}try{render()}catch(_){}return}
  if(a==="pick"){const inp=document.createElement("input");inp.type="file";inp.accept="image/*";inp.onchange=()=>{const fl=inp.files&&inp.files[0];if(!fl)return;const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>{const M=360,s=Math.min(1,M/Math.max(im.width,im.height)),cv=document.createElement("canvas");cv.width=Math.max(1,Math.round(im.width*s));cv.height=Math.max(1,Math.round(im.height*s));cv.getContext("2d").drawImage(im,0,0,cv.width,cv.height);let u="";try{u=cv.toDataURL("image/webp",.85);if(!/^data:image\/webp/.test(u))u=cv.toDataURL("image/jpeg",.85)}catch(_){u=rd.result}pend=u;draw()};im.onerror=()=>{try{toast("Image illisible")}catch(_){}};im.src=rd.result};rd.readAsDataURL(fl)};inp.click()}})}
/* ----- actions (appelées par le gestionnaire de clics existant) : true = traité ici ----- */
function act(a,b,c){
 if(a==="fig"||a==="fignav"||a==="figback"||a==="figo"||a==="figbase"||a==="figall"){BLD.cdr=null;return false}
 if(a==="cdr"){const k=b.dataset.k,was=BLD.cdr===k;BLD.cdr=was?null:k;const root=b.closest(".cdk");if(root){root.querySelectorAll(".cdd").forEach(s=>{const o=!was&&s.dataset.cd===k;s.classList.toggle("open",o);const h=s.querySelector(".cdh");h&&h.setAttribute("aria-expanded",o)});if(!was){const s=root.querySelector('.cdd[data-cd="'+k+'"]');try{setTimeout(()=>s&&s.scrollIntoView({block:"nearest",behavior:"smooth"}),180)}catch(_){}}}return true}
 if(a==="cmode"){try{localStorage.setItem(MK,on()?"list":"cards")}catch(_){}render();return true}
 if(a==="cimg"){imgModal(b.dataset.w,b.dataset.n||"");return true}
 return false}
/* bouton pour revenir aux cartes depuis la liste */
function toggleHtml(){return on()?"":`<button type="button" class="b" data-bld="cmode" style="margin:6px 0">▦ Afficher en cartes</button>`}
const css=`.cdk{background:#070a09;border:1px solid #1f2924;border-radius:16px;padding:10px;margin:12px 0;color:#e8efe9}
.cdkh{display:flex;align-items:center;justify-content:space-between;margin:0 2px 8px;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#C89B3C;font-weight:800}.cdmode{background:none;border:1px solid #2b3631;color:#9fb0a6;border-radius:12px;font:inherit;font-size:11px;padding:3px 9px;cursor:pointer;letter-spacing:0;text-transform:none}
.cdd{border:1px solid #232d28;border-radius:14px;background:#10161a;margin:0 0 8px;overflow:hidden}.cdd.open{border-color:#C89B3C}
.cdh{display:flex;align-items:center;gap:10px;width:100%;min-height:56px;padding:8px 12px;background:none;border:0;color:inherit;font:inherit;text-align:left;cursor:pointer;touch-action:manipulation}
.cdhi{font-size:20px;flex:none}.cdht{flex:1;min-width:0;display:flex;flex-direction:column}.cdht b{font-size:13px;letter-spacing:.09em;text-transform:uppercase;color:#C89B3C}.cdht small{font-size:12.5px;color:#9fb0a6;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cdd.open .cdht small{display:none}
.cdhc{color:#9fb0a6;transition:transform .25s}.cdd.open .cdhc{transform:rotate(180deg)}
.cdbx{display:grid;grid-template-rows:0fr;transition:grid-template-rows .28s ease}.cdd.open .cdbx{grid-template-rows:1fr}.cdbi{min-height:0;overflow:hidden;padding:0 10px}.cdd.open .cdbi{padding:2px 10px 10px}
.cdg{margin:6px 0 10px}.cdgh{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:11.5px;letter-spacing:.07em;text-transform:uppercase;color:#9fb0a6;margin:0 2px 6px;font-weight:700}.cdq{color:#C89B3C;white-space:nowrap}.cdbs{background:#3a4b7a;color:#fff;border-radius:6px;padding:0 6px;font-size:10px}
.cdgr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}@media(min-width:560px){.cdgr{grid-template-columns:repeat(3,minmax(0,1fr))}}
.cdc{position:relative;display:flex;flex-direction:column;min-width:0}.cdm{display:flex;flex-direction:column;gap:3px;width:100%;flex:1;min-width:0;text-align:left;font:inherit;color:#e8efe9;background:#161d19;border:1px solid #2b3631;border-radius:12px;padding:8px 9px;cursor:pointer;touch-action:manipulation;overflow:hidden}
.cdc.on .cdm{border:2px solid #C89B3C;padding:7px 8px;background:#1b1a13}.cdc.off .cdm{opacity:.45;cursor:not-allowed}.cdc.fix .cdm{cursor:default;background:#131a16}
.cdi-w{display:block;height:44px;margin:0 0 4px}.cdi{display:flex;align-items:center;justify-content:center;width:100%;height:44px;color:#8d9b93;overflow:hidden;border-radius:8px}.cdc.on .cdi{color:#C89B3C}.cdi svg{width:100%;height:100%}.cdi img{max-width:100%;max-height:100%;object-fit:contain}
.cdn{font-size:12.5px;letter-spacing:.04em;text-transform:uppercase;line-height:1.2;overflow-wrap:anywhere}.cds{font-size:11px;color:#8d9b93;line-height:1.25;overflow-wrap:anywhere;min-height:13px}
.cdr{display:flex;flex-direction:column;border-top:1px solid #2b3631;margin-top:3px;padding-top:3px}.cdr i{font-style:normal;font-size:9px;letter-spacing:.1em;color:#8d9b93}.cdr b{font-size:16px}.cdf{font-size:10.5px;color:#8d9b93;overflow-wrap:anywhere}.cdp{font-size:11px;color:#F1CC67;font-weight:700}
.cdt{margin-top:4px;font-size:11px;font-weight:800;letter-spacing:.07em;color:#e8efe9}.cdt.eq{display:inline-block;align-self:flex-start;border:1px solid #2f7a52;background:#10261b;color:#7ee2a4;border-radius:12px;padding:2px 9px}.cdt.inc{color:#9fb0a6}.cdt.no{color:#e58a8a}
.cdc-im{position:absolute;top:5px;right:5px;width:28px;height:28px;border-radius:50%;border:1px solid #2b3631;background:rgba(7,10,9,.8);color:#e8efe9;font-size:13px;padding:0;cursor:pointer;line-height:1}
.cdw{display:block;color:#e58a8a;font-size:11px;line-height:1.25;padding:3px 4px 0;overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}
.cdall{margin-top:4px;align-self:flex-start;background:none;border:1px solid #2b3631;color:#C89B3C;border-radius:10px;font:inherit;font-size:11px;padding:3px 9px;cursor:pointer}
.cdsum{border:1px solid #2b3631;border-radius:14px;background:#10161a;padding:10px 12px;margin-top:10px}.cdsh{font-size:11px;letter-spacing:.1em;color:#C89B3C;font-weight:800;margin-bottom:6px}.cdsl{display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid #1f2924;font-size:14px}.cdsl b{color:#7ee2a4;white-space:nowrap}
.cdsv{margin:8px 0;font-size:13px}.cdsv span{display:block;color:#9fb0a6;margin-top:2px}.cdsv.ok b{color:#7ee2a4}.cdsv.part b{color:#e6c46a}.cdsv.bad b{color:#ff9c9c}.cdsv.bad span{color:#ffb3b3}
.cdok{display:block;width:100%;min-height:48px;border:0;border-radius:12px;background:#C89B3C;color:#1b1405;font:inherit;font-weight:800;letter-spacing:.07em;font-size:14px;cursor:pointer}.cdok[disabled]{background:#2b3631;color:#7d8a83;cursor:not-allowed}
.cdnone{color:#8d9b93;font-size:13px;margin:6px 2px}.cdpn{background:#10161a;color:#e8efe9}.cdprev{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:140px;background:#070a09;border-radius:12px;padding:8px}.cdprev img{max-width:100%;max-height:220px;object-fit:contain}.cdprev .cdi{width:140px;height:70px}.cdbtn{display:grid;gap:8px}`;
const st=document.createElement("style");st.id="cdk-css";st.textContent=css;(document.head||document.documentElement).appendChild(st);
return{on,html,act,toggleHtml,wid,imgs:IMG,stat,drawerOf,iload,iput,idel}})();
try{window.CDK=CDK}catch(_){}
