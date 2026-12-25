/* ===== HAMMER · fiche d'unité immersive (ouverte depuis « Mes armées ») =====
   Affichage seulement : les données viennent de la fiche de collection (S.coll) et de la bibliothèque (BIB). */
(()=>{
const FU={st:{tab:0,sz:null,mi:0,ref:null}};
const e=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nk=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const ROLE=[["Epic Hero","Héros épique"],["Battleline","Infanterie de ligne"],["Character","Personnage"],["Infantry","Infanterie"],["Monster","Monstre"],["Vehicle","Véhicule"],["Walker","Marcheur"],["Mounted","Monté"],["Beast","Bête"],["Swarm","Nuée"],["Fortification","Fortification"]];
const lib=m=>{try{const B=window.BIB,r=B&&B.D&&B.D.ready&&B.autoMatch(m);return r&&r.u||null}catch(_){return null}};
const role=(u,m)=>{const kw=(u&&u.kw)||String(m.kw||"").split(",").map(x=>x.trim());for(const[k,f]of ROLE)if(kw.includes(k)||kw.some(x=>nk(x)===nk(f)))return f;return""};
const tr=t=>{try{const r=window.BIB.trDesc(t);return r&&r.st==="ok"?r.t:t}catch(_){return t}};
const IC={
 back:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 5l-7 7 7 7"/></svg>',
 book:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M2 5c3-1 7-1 10 2 3-3 7-3 10-2v14c-3-1-7-1-10 2-3-3-7-3-10-2z"/><path d="M12 7v14"/></svg>',
 eq:"🔫",pf:"📊",ap:"⭐",rg:"📄",pl:"+"};
const wimg=n=>{try{const i=window.CDK&&CDK.imgInfo(CDK.wid(n));return i&&i.u?`<img src="${i.u}" alt="" loading="lazy">`:""}catch(_){return""}};
const stat=(p,k)=>{const v=p&&p[k];return v==null||v===""?"–":String(v)};
function sizes(m,u){let o=[];try{((u&&u.wp&&u.wp.pc&&u.wp.pc.tiers)||[]).forEach(t=>(t.sz||[]).forEach(z=>{if(z.n&&!o.some(x=>x.n===z.n))o.push({n:+z.n,pts:+z.pts})}))}catch(_){}
 if(!o.length){const n=(u&&u.sz&&u.sz.min)||+m.nb||1,p=+m.pts||(u&&+u.pts)||0;if(p)o=[{n,pts:p}]}return o.sort((a,b)=>a.n-b.n)}
function models(m,u,total){const out=[];const C=((u&&u.wp&&u.wp.comp)||[]).map(c=>{const x=/^(\d+)(?:\s*[-–]\s*(\d+))?\s+(.+)$/.exec(String(c).trim());return x?{n:+x[1],max:x[2]?+x[2]:+x[1],name:x[3].replace(/\.$/,"").replace(/\s+models?$/i,"")}:null}).filter(Boolean);
 if(C.length){const base=C.reduce((s,c)=>s+c.n,0);let rest=Math.max(0,(total||base)-base);
  C.forEach(c=>{let n=c.n;if(c.max>c.n){n=Math.min(c.max,c.n+rest);rest-=n-c.n}for(let i=0;i<n;i++)out.push(c.name)})}
 if(!out.length){const P=(u&&u.pr)||[];const n=total||1;for(let i=0;i<n;i++)out.push((P[i>0&&P[1]?1:0]||{}).n||m.name)}
 return out.slice(0,60)}
const profOfModel=(u,name)=>{const P=(u&&u.pr)||[];return P.find(p=>nk(p.n)===nk(name))||P.find(p=>nk(name).includes(nk(p.n)))||P[0]||null};
function html(m,f){const S_=typeof S!=="undefined"?S:{};const u=lib(m),szs=sizes(m,u);
 if(FU.st.ref!==m.ref){FU.st={tab:0,sz:null,mi:0,ref:m.ref}}
 const st=FU.st;let cur=szs.find(x=>x.n===st.sz)||szs.find(x=>x.pts===+m.pts)||szs[0]||{n:+m.nb||1,pts:+m.pts||0};
 st.cur=cur;
 const ms=models(m,u,cur.n),mi=Math.min(st.mi,ms.length-1),mp=profOfModel(u,ms[mi]);
 const stats=m.stats&&Object.values(m.stats).some(Boolean)?m.stats:(mp||{});const mstats=(mp&&nk(mp.n)!==nk(m.name)&&mp)||stats;
 const grid=s=>`<div class="fu-st">${["M","E","SV","PV","CD","CO"].map(k=>`<div><small>${k}</small><b>${e(stat(s,k))}</b></div>`).join("")}</div>`;
 const W=(m.weapons||[]);
 const stt=(l,v)=>`<span><small>${l}</small><b>${e(v||"–")}</b></span>`;
 const wCard=w=>{const im=wimg(w.name),mel=/m[êe]l/i.test(w.range);return`<article class="fu-wc"><div class="fu-wi">${im||`<span>${mel?"⚔":"🎯"}</span>`}</div><div class="fu-wb"><h5>${e(w.name)}</h5><em class="fu-rg">${mel?"Mêlée":"Portée "+e(w.range)}</em><div class="fu-ws">${stt("A",w.a)}${stt("C/T",w.hit)}${stt("F",w.f)}${stt("PA",w.pa)}${stt("D",w.d)}</div>${String(w.caps||"").trim()?`<div class="fu-ch">${String(w.caps).split(",").map(x=>x.trim()).filter(Boolean).map(x=>`<em>${e(x)}</em>`).join("")}</div>`:""}</div></article>`};
 const wGrp=(t,l)=>l.length?`<h4 class="fu-gh">${t} <small>(${l.length})</small></h4>${l.map(wCard).join("")}`:"";
 const apts=String(m.apt||"").split(",").map(x=>x.trim()).filter(Boolean);
 const txt=(m.text||[]).filter(Boolean);
 const sec=(t,h)=>st.tab===0||t.includes(st.tab)?h:"";
 const dr=(ico,t,b,open)=>`<details class="fu-dr"${open?" open":""}><summary><span>${ico}</span>${t}</summary><div class="fu-db">${b}</div></details>`;
 const tabs=[["Équipement",IC.eq],["Profil",IC.pf],["Aptitudes",IC.ap],["Règles",IC.rg]].map((x,i)=>`<button type="button" data-fu="tab" data-v="${i}" class="${st.tab===i?"on":""}"><i>${x[1]}</i>${x[0]}</button>`).join("");
 const fac=((S_.fac||[]).find(x=>x.id===m.fac)||{}).name||(f&&f.name)||"";
 return`<div class="fu"><header class="fu-h"><button type="button" class="fu-b" data-fu="back" aria-label="Retour">${IC.back}</button><div class="fu-t"><h2>${e(m.name)}</h2><span>${e(fac)}${role(u,m)?" • "+e(role(u,m)):""}</span></div><button type="button" class="fu-b" data-fu="tab" data-v="3" aria-label="Règles">${IC.book}</button></header>
 <nav class="fu-tabs">${tabs}</nav>
 <div class="fu-two">${sec([0,1],`<section class="fu-p"><h3>📊 Profil de l'unité</h3>${grid(stats)}</section>`)}${sec([0],`<section class="fu-p"><h3>👥 Effectif &amp; coût</h3><div class="fu-sz">${szs.map(x=>`<button type="button" data-fu="sz" data-v="${x.n}" class="${x.n===cur.n?"on":""}"><b>${x.n} figurine${x.n>1?"s":""}</b><span>${x.pts} pts</span></button>`).join("")||'<span class="fu-mu">Coût non renseigné</span>'}</div></section>`)}</div>
 ${sec([0,1],`<section class="fu-p"><h3>⚔ Composition de l'escouade <small>(${ms.length} figurine${ms.length>1?"s":""})</small></h3><div class="fu-ms">${ms.map((n,i)=>`<button type="button" data-fu="fig" data-v="${i}" class="${i===mi?"on":""}" title="${e(n)}" aria-label="${e(n)} : choisir les armes"><b>${i+1}</b></button>`).join("")}</div><p class="fu-mu">Touche une figurine pour choisir ses armes.</p></section>
 <section class="fu-p fu-mod"><div class="fu-mh"><h3>${e(ms[mi]||m.name)}</h3><span><button type="button" data-fu="mi" data-v="${Math.max(0,mi-1)}">‹</button><b>${mi+1} / ${ms.length}</b><button type="button" data-fu="mi" data-v="${Math.min(ms.length-1,mi+1)}">›</button></span></div>
 <h4>Profil de la figurine</h4>${grid(mstats)}</section>`)}
 ${sec([0],`<section class="fu-p"><div class="fu-mh"><h3>🎯 Armes</h3><button type="button" class="fu-eqb" data-fu="bld">🔧 Modifier l'équipement</button></div>${wGrp("Armes à distance",W.filter(w=>!/m[êe]l/i.test(w.range)))}${wGrp("Armes de mêlée",W.filter(w=>/m[êe]l/i.test(w.range)))}${W.length?"":'<p class="fu-mu">Aucune arme renseignée.</p>'}</section>`)}
 ${sec([0,2],dr("🏅","Aptitudes de l'unité",apts.map(a=>`<em class="fu-ab">${e(a)}</em>`).join("")+txt.map(t=>`<p>${e(t)}</p>`).join("")||'<p class="fu-mu">Aucune aptitude renseignée.</p>',st.tab===2))}
 ${sec([0,3],dr("📜","Restrictions &amp; règles",`<p class="fu-mu">Les options et restrictions d'équipement se règlent dans le constructeur d'armée, avec les mêmes règles qu'avant.</p><button type="button" class="fu-eqb" data-fu="bld">🔧 Modifier l'équipement</button>`+(m.kw?`<h4>Mots-clés</h4><p>${e(m.kw)}</p>`:"")+(m.equip?`<h4>Équipement</h4><p>${e(m.equip)}</p>`:"")||"",st.tab===3))}
 <footer class="fu-f"><div><span>Total :</span> <b>${cur.pts} pts</b><small>Escouade (${cur.n})</small></div><button type="button" class="fu-add" data-fu="add">+ Ajouter à l'armée</button></footer></div>`}
let ov=null,pushed=false;
function draw(){const m=(typeof S!=="undefined"&&S.coll||{})[FU.ref];if(!m){close();return}
 if(!ov){ov=document.createElement("div");ov.id="fuov";const bg=[document.body,document.documentElement,document.getElementById("m")].map(x=>x&&getComputedStyle(x)).find(c=>c&&(c.backgroundImage!=="none"||!/rgba\(0, 0, 0, 0\)|transparent/.test(c.backgroundColor)));
  if(bg){["Color","Image","Size","Position","Repeat","Attachment"].forEach(k=>ov.style["background"+k]=bg["background"+k])}document.body.appendChild(ov)}
 const y=ov.scrollTop;ov.innerHTML=html(m,null);ov.scrollTop=y}
function close(fromPop){if(ov){ov.remove();ov=null}FU.ref=null;if(pushed&&!fromPop){pushed=false;try{history.back()}catch(_){}}else pushed=false}
FU.open=ref=>{if(!(typeof S!=="undefined"&&S.coll&&S.coll[ref]))return false;FU.ref=ref;FU.st={tab:0,sz:null,mi:0,ref:null};draw();if(ov)ov.scrollTop=0;try{history.pushState({fu:1},"");pushed=true}catch(_){}return true};
document.addEventListener("click",ev=>{if(!FU.ret)return;const b=ev.target.closest&&ev.target.closest("[data-bld]");if(!b)return;const a=b.dataset.bld;
 if(a==="x"||a==="home"||a==="back"){FU.ret=null;return}
 if(a==="ok"){let n=0;const w=setInterval(()=>{const r=FU.ret;if(!r){clearInterval(w);return}
  if(!document.querySelector('[data-bld="ok"],[data-bld="figback"]')&&document.querySelector('[data-bld="edit"],[data-bld="step"]')){clearInterval(w);FU.ret=null;
   const t=document.createElement("button");t.dataset.tab=r.tab;t.style.display="none";document.body.appendChild(t);t.click();t.remove();setTimeout(()=>{try{FU.open(r.ref)}catch(_){}},450)}
  if(++n>150)clearInterval(w)},200)}},true);
window.addEventListener("popstate",()=>{if(ov){pushed=false;close(true)}});
document.addEventListener("click",ev=>{const b=ev.target.closest&&ev.target.closest("[data-act=cview],[data-act=view]");if(!b||b.closest("#md,#fuov,.ov"))return;
 let ref=b.dataset.r;if(b.dataset.act==="view"){try{const L=S.lists.find(l=>l.id===S.cur);ref=L&&L.units[+b.dataset.i]&&L.units[+b.dataset.i].ref}catch(_){ref=null}}
 if(!ref||!FU.open(ref))return;ev.stopPropagation();ev.preventDefault()},true);
document.addEventListener("click",ev=>{const b=ev.target.closest&&ev.target.closest("[data-fu]");if(!b)return;ev.stopPropagation();ev.preventDefault();
 const a=b.dataset.fu,v=b.dataset.v,sync=draw;
 if(a==="back"){close();return}
 if(a==="tab"){FU.st.tab=+v;sync();return}
 if(a==="sz"){FU.st.sz=+v;FU.st.mi=0;sync();return}
 if(a==="mi"){FU.st.mi=+v;sync();return}
 if(a==="bld"||a==="fig"){const fg=a==="fig"?+v:null,S_=S,m=S_.coll[FU.ref];if(!m)return;const ls=(S_.lists||[]).filter(l=>(l.units||[]).some(u=>u.ref===m.ref));
  if(!ls.length){try{toast("Ajoute d'abord cette unité à une liste (bouton en bas), puis modifie son équipement")}catch(_){}return}
  const go=id=>{FU.ret={ref:m.ref,tab:(()=>{try{return tab}catch(_){return"lists"}})()};close();const t=document.createElement("button");t.dataset.tab="bld";t.style.display="none";document.body.appendChild(t);t.click();t.remove();
   let n=0;const w=setInterval(()=>{const o=document.querySelector('[data-bld="open"][data-id="'+id+'"]');if(o){clearInterval(w);o.click();if(fg!=null){const L=(S_.lists||[]).find(l=>l.id===id),ix=L?(L.units||[]).findIndex(u=>u.ref===m.ref):-1;let k=0;const w2=setInterval(()=>{const ed=document.querySelector('[data-bld="edit"][data-i="'+ix+'"]');if(!document.querySelector('[data-bld="fig"]')){if(ed)ed.click();else{const s3=document.querySelector('[data-bld="step"][data-s="3"]');if(s3&&k%4===0)s3.click()}}const fb=document.querySelector('[data-bld="fig"][data-i="'+fg+'"]');if(fb){clearInterval(w2);fb.click()}if(++k>30)clearInterval(w2)},150)}}if(++n>20)clearInterval(w)},150)};
  if(ls.length===1){go(ls[0].id);return}
  const ov=document.createElement("div");ov.className="ov";ov.innerHTML=`<div class="pn dlgp"><h2>Dans quelle liste ?</h2>${ls.map(l=>`<button type="button" class="b" style="display:block;width:100%;margin:6px 0;text-align:left" data-l="${e(l.id)}">${e(l.name)}</button>`).join("")}<button type="button" class="b" data-l="" style="width:100%">Annuler</button></div>`;
  ov.addEventListener("click",x=>{const t=x.target.closest("[data-l]");if(!t&&x.target!==ov)return;ov.remove();if(t&&t.dataset.l)go(t.dataset.l)});document.body.appendChild(ov);return}
 if(a==="add"){const S_=S,m=S_.coll[FU.ref];if(!m)return;const ls=(S_.lists||[]);
  if(!ls.length){try{toast("Crée d'abord une liste")}catch(_){}return}
  const ov=document.createElement("div");ov.className="ov";ov.innerHTML=`<div class="pn dlgp"><h2>Ajouter à quelle liste ?</h2>${ls.map(l=>`<button type="button" class="b" style="display:block;width:100%;margin:6px 0;text-align:left" data-l="${e(l.id)}">${e(l.name)}</button>`).join("")}<button type="button" class="b" data-l="" style="width:100%">Annuler</button></div>`;
  ov.addEventListener("click",x=>{const t=x.target.closest("[data-l]");if(!t&&x.target!==ov)return;ov.remove();if(!t||!t.dataset.l)return;const L=ls.find(l=>l.id===t.dataset.l);if(!L)return;
   const n={ref:m.ref,size:FU.st.cur?FU.st.cur.n:null,pts:FU.st.cur?FU.st.cur.pts:(m.pts||0)};try{SH.forEach(k=>{if(m[k]!==undefined)n[k]=clone(m[k])})}catch(_){}n.subs=[];n.man=1;L.units=L.units||[];L.units.push(n);
   try{save()}catch(_){}try{render()}catch(_){}try{toast("Ajoutée à « "+L.name+" » ✓")}catch(_){}});
  document.body.appendChild(ov)}
},true);
const css=document.createElement("style");css.textContent=`
#fuov{position:fixed;inset:0;z-index:14;overflow:auto;padding:10px 10px calc(160px + env(safe-area-inset-bottom,0px));-webkit-overflow-scrolling:touch}
.fu{--g:#d8b45e;color:#ece4d2;padding-bottom:12px}
.fu-p,.fu-f,.fu-dr,.fu-h{background:rgba(8,20,15,.9);border:1px solid rgba(216,180,94,.4);border-radius:14px;box-shadow:0 2px 14px rgba(0,0,0,.45)}
.fu-h{display:flex;align-items:center;gap:8px;padding:8px;margin:0 0 10px}
.fu-b{flex:none;width:48px;height:48px;border-radius:12px;border:1px solid rgba(216,180,94,.55);background:rgba(0,0,0,.35);color:var(--g);display:grid;place-items:center;cursor:pointer}
.fu-t{flex:1;min-width:0;text-align:center}.fu-t h2{margin:0;font-size:22px;line-height:1.1;color:#fff}.fu-t span{font-size:14px;color:#cfd8d0}
.fu-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin:0 0 10px;padding:4px;background:rgba(8,20,15,.9);border:1px solid rgba(216,180,94,.4);border-radius:14px}
.fu-tabs button{display:flex;flex-direction:column;align-items:center;gap:2px;min-height:58px;border:0;border-radius:10px;background:transparent;color:#ece4d2;font:inherit;font-weight:700;font-size:11.5px;letter-spacing:0;text-transform:none;padding:0 1px;overflow-wrap:normal;word-break:normal;hyphens:none;cursor:pointer;touch-action:manipulation}
.fu-tabs i{font-style:normal;font-size:20px}.fu-tabs button.on{background:linear-gradient(#f1cf6e,#c79a3e);color:#1b1405}
.fu-p{padding:10px 12px;margin:0 0 10px}.fu-p h3{margin:0 0 8px;font-size:17px;color:#fff}.fu-p h3 small{font-weight:400;color:#cfd8d0}.fu-p h4{margin:0 0 6px;font-size:14px;color:#fff}
.fu-two{display:grid;grid-template-columns:1fr 1fr;gap:10px}.fu-two>.fu-p{margin:0 0 10px}.fu-two>div{min-width:0}
@media(max-width:560px){.fu-two:has(.fu-st){grid-template-columns:1fr}}
.fu-st{display:grid;grid-template-columns:repeat(6,1fr);border:1px solid rgba(216,180,94,.35);border-radius:10px;overflow:hidden}
.fu-st div{text-align:center;padding:4px 0;border-left:1px solid rgba(216,180,94,.25)}.fu-st div:first-child{border-left:0}.fu-st small{display:block;font-size:12px;color:#cfd8d0;font-weight:700}.fu-st b{font-size:22px;color:var(--g)}
.fu-sz{display:flex;gap:8px;flex-wrap:wrap}.fu-sz button{flex:1;min-width:110px;padding:8px;border-radius:12px;border:1px solid rgba(216,180,94,.4);background:rgba(255,255,255,.06);color:#fff;font:inherit;cursor:pointer}
.fu-sz button.on{background:linear-gradient(#f1cf6e,#c79a3e);color:#1b1405;border-color:#f1cf6e}.fu-sz b,.fu-sz span{display:block;font-size:17px}
.fu-ms{display:flex;flex-wrap:wrap;gap:6px;padding-bottom:4px}.fu-ms button{flex:none;width:40px;height:40px;min-width:0;padding:0;border-radius:8px;border:1px solid rgba(216,180,94,.35);background:rgba(255,255,255,.05);color:#fff;font:inherit;font-size:14px;cursor:pointer}.fu-ms button b{font-weight:700}
.fu-ms button i{display:block;font-style:normal;font-size:22px}.fu-ms button.on{border-color:#f1cf6e;box-shadow:0 0 0 2px rgba(241,207,110,.6) inset;background:rgba(216,180,94,.18)}
.fu-mh{display:flex;align-items:center;justify-content:space-between;gap:8px}.fu-mh h3{margin:0}.fu-mh span{display:inline-flex;align-items:center;gap:6px}.fu-mh span button{width:40px;height:40px;border-radius:10px;border:1px solid rgba(216,180,94,.45);background:rgba(0,0,0,.35);color:#fff;font-size:20px;cursor:pointer}
.fu-eqb{border:1px solid rgba(216,180,94,.6);background:rgba(0,0,0,.35);color:var(--g);border-radius:12px;padding:10px 12px;min-height:44px;font:inherit;font-weight:700;font-size:14px;cursor:pointer}
.fu-gh{margin:14px 0 8px;color:var(--g);font-size:15px;letter-spacing:.04em}.fu-gh small{color:#cfd8d0}
.fu-wc{display:grid;grid-template-columns:112px 1fr;gap:10px;padding:10px;margin:0 0 10px;border-radius:14px;border:1px solid rgba(216,180,94,.4);background:rgba(255,255,255,.05)}
.fu-wi{align-self:start;display:grid;place-items:center;min-height:76px;aspect-ratio:4/3;border-radius:10px;background:#16181b;border:1px solid rgba(216,180,94,.25);overflow:hidden}.fu-wi img{width:100%;height:100%;max-height:96px;object-fit:contain;display:block}.fu-wi span{font-size:34px}
.fu-wb{min-width:0}.fu-wb h5{margin:0 0 4px;font-size:18px;line-height:1.15;color:#fff;overflow-wrap:anywhere}
.fu-rg{display:inline-block;font-style:normal;font-weight:700;font-size:13px;padding:1px 10px;border-radius:8px;background:rgba(216,180,94,.2);color:var(--g);margin-bottom:6px}
.fu-ws{display:grid;grid-template-columns:repeat(5,1fr);gap:4px}.fu-ws span{text-align:center;padding:4px 0;border-radius:8px;background:rgba(0,0,0,.4);border:1px solid rgba(216,180,94,.22)}
.fu-ws small{display:block;font-size:11px;color:#cfd8d0;font-weight:700}.fu-ws b{font-size:21px;color:var(--g);line-height:1.15}
.fu-wc .fu-ch{margin-top:6px}
@media(max-width:380px){.fu-wc{grid-template-columns:88px 1fr}}
.fu-eq{display:flex;align-items:center;gap:8px;padding:6px;margin:0 0 6px;border-radius:10px;border:1px solid rgba(216,180,94,.3);background:rgba(255,255,255,.05)}
.fu-eq i,.fu-wn i{flex:none;width:48px;height:30px;display:grid;place-items:center}.fu-eq img,.fu-wn img{max-width:100%;max-height:100%;object-fit:contain;border-radius:4px}
.fu-eq span{display:flex;flex-direction:column;min-width:0}.fu-eq b{font-size:14px}.fu-eq small{color:#cfd8d0;font-size:12px}
.fu-wt{overflow-x:auto}.fu-wr{display:grid;grid-template-columns:minmax(150px,2.4fr) repeat(6,minmax(44px,.7fr)) minmax(120px,1.6fr);gap:4px;align-items:center;padding:6px 0;border-top:1px solid rgba(216,180,94,.2);font-size:14px;text-align:center;min-width:600px}
.fu-wr.fu-wh{border-top:0;color:var(--g);font-weight:700;font-size:13px}.fu-wn{display:flex;align-items:center;gap:6px;text-align:left;font-weight:700}
.fu-ch em,.fu-ab{display:inline-block;font-style:normal;margin:2px;padding:1px 8px;border-radius:8px;border:1px solid rgba(216,180,94,.6);color:var(--g);font-size:12px}
.fu-dr{margin:0 0 10px;overflow:hidden}.fu-dr summary{list-style:none;display:flex;align-items:center;gap:10px;padding:14px 12px;font-size:17px;font-weight:700;color:#fff;cursor:pointer;min-height:48px}
.fu-dr summary::-webkit-details-marker{display:none}.fu-dr summary::after{content:"⌄";margin-left:auto;color:var(--g);font-size:22px}.fu-dr[open] summary::after{content:"⌃"}
.fu-db{padding:0 12px 12px;font-size:15px}.fu-db p,.fu-db li{margin:4px 0}.fu-db h4{margin:10px 0 4px;color:var(--g)}
.fu-mu{color:#9fb0a6;font-size:13px}
.fu-f{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;position:sticky;bottom:calc(8px + env(safe-area-inset-bottom,0px));z-index:6}
.fu-f span{font-size:18px;font-weight:700}.fu-f b{font-size:26px;color:var(--g)}.fu-f small{display:block;color:#cfd8d0}
.fu-add{flex:1;max-width:260px;min-height:54px;border:0;border-radius:14px;background:linear-gradient(#f1cf6e,#c79a3e);color:#1b1405;font:inherit;font-weight:800;font-size:17px;cursor:pointer;touch-action:manipulation}
`;document.head.appendChild(css);
window.FU=FU;FU.html=html;
})();
