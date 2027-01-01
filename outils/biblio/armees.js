/* ===== HAMMER · Mes armées : cartes de faction, écran d'armée, navigation (refonte ergonomique) =====
   Ne change AUCUNE donnée ni règle : tout est lu dans S (listes, collection, factions) et les actions existantes
   (data-act / data-tab) sont réutilisées telles quelles. Les écrans d'origine restent intacts (onglet « Listes »). */
(()=>{
const FIMG=/*__FIMG__*/{};
const FAC=[ /* motif du nom (FR/EN) → identifiant d'image, couleur, libellé court */
 ["necron","necrons","#34e36b"],["tyranid","tyranids","#c04cf0"],["\\bork|orks","orks","#9bd02f"],
 ["custodes","adeptus-custodes","#e8c25a"],["sororitas|s[oœ]urs de bataille","adepta-sororitas","#e0483c"],
 ["mechanicus","adeptus-mechanicus","#e0553c"],["titanicus","adeptus-titanicus","#d0452c"],
 ["aeldari|eldar|asuryani","aeldari","#35c6d6"],["astra militarum|garde imp","astra-militarum","#b5a06a"],
 ["daemon|démon","chaos-daemons","#d04ae0"],["chaos knight|chevaliers? du chaos","chaos-knights","#d03a3a"],
 ["chaos space|l[ée]gions? tra[iî]tres|heretic","chaos-space-marines","#e0453a"],["death guard|garde de la mort","death-guard","#9ab43a"],
 ["drukhari|dark eldar","drukhari","#a050e0"],["emperor'?s? children|enfants de l'empereur","emperor-s-children","#e04aa8"],
 ["genestealer|culte","genestealer-cults","#b060e0"],["grey knights|chevaliers gris","grey-knights","#8fb4e8"],
 ["imperial agents|agents imp|inquisit","imperial-agents","#d8a03a"],["imperial knights|chevaliers imp","imperial-knights","#4a8ae8"],
 ["votann|ligues","leagues-of-votann","#f09a2a"],["t'?au","t-au-empire","#38b8e8"],
 ["thousand sons|fils de magnus|mille fils","thousand-sons","#3a7ae8"],["world eaters|mangeurs de mondes","world-eaters","#e03030"],
 ["space marine|astartes|dragons|salamander|ultramarine|blood angel|dark angel|space wolves|marines","space-marines","#4fc46a"]];
const FRE=FAC.map(f=>[new RegExp(f[0],"i"),f[1],f[2]]);
const facInfo=n=>{const s=String(n||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"");const f=FRE.find(x=>x[0].test(s));return f?{id:f[1],c:f[2]}:{id:"",c:"#d8b45e"}};
const e2=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const A={sub:"fac",fid:null,ft:"apercu",menu:null};
const wide=()=>{try{return matchMedia("(min-width:900px)").matches}catch(_){return false}};
const SS=()=>(typeof S!=="undefined"?S:null);
const tabNow=()=>{try{return typeof tab!=="undefined"?tab:""}catch(_){return""}};
/* ----- données (lecture seule) ----- */
function listFac(l,coll){const c={};const add=r=>{const f=coll[r]&&coll[r].fac;if(f)c[f]=(c[f]||0)+1};
 (l.units||[]).forEach(u=>{add(u.ref);(u.subs||[]).forEach(s=>add(s.ref))});
 let b="",n=0;for(const k in c)if(c[k]>n){n=c[k];b=k}return b}
function data(){const s=SS();if(!s)return{fs:[],sans:null};const coll=s.coll||{},fs=(s.fac||[]).map(f=>({id:f.id,name:f.name,banner:f.banner||"",units:[],lists:[],pts:0,nb:0}));
 const by={};fs.forEach(f=>by[f.id]=f);
 Object.values(coll).forEach(u=>{const f=by[u.fac];if(f){f.units.push(u);f.nb+=(+u.nb||1);const p=+u.pts;if(p>0)f.pts+=p*(+u.nb||1)}});
 const sans={id:"_",name:"Sans faction",banner:"",units:[],lists:[],pts:0,nb:0};
 (s.lists||[]).forEach(l=>{const f=by[listFac(l,coll)]||sans;f.lists.push(l)});
 return{fs,sans:sans.lists.length?sans:null}}
const lp=l=>{try{return typeof lpts==="function"?lpts(l):(+l.total||0)}catch(_){return+l.total||0}};
const lc=l=>{try{return typeof lcount==="function"?lcount(l):(l.units||[]).length}catch(_){return(l.units||[]).length}};
const fmt=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g," ");
const totP=f=>f.pts>0?f.pts:f.lists.reduce((a,l)=>a+lp(l),0);
function pic(f){if(f.banner)return f.banner;const i=facInfo(f.name);return FIMG[i.id]||""}
/* ----- gabarits ----- */
const ICON={arm:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4 6v6c0 4.5 3.3 7.6 8 9 4.7-1.4 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/></svg>',
 lst:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>',
 col:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/></svg>',
 opt:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 20V10M12 20V4M18 20v-7"/></svg>',
 apc:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/></svg>',
 uni:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M15.5 14c3 0 5.5 1.7 5.5 4.5"/></svg>',
 dot:'<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',
 back:'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>',
 go:'<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>',
 bin:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
 edit:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>'};
const subBar=()=>{const on=A.sub;const b=(k,ic,t,a)=>`<button type="button" class="ar-s${on===k?" on":""}" ${a}>${ICON[ic]}<span>${t}</span></button>`;
 return`<div class="ar-subs" role="tablist">${b("fac","arm","Armées",'data-ar="sub" data-v="fac"')}${b("lists","lst","Listes",'data-ar="sub" data-v="lists"')}${b("coll","col","Collection",'data-tab="coll"')}${b("opt","opt","Optimisation",'data-ar="opt"')}</div>`};
function card(f){const i=facInfo(f.name),im=pic(f),p=f.pts>0?f.pts:0;
 return`<button type="button" class="ar-fc" data-ar="fac" data-id="${e2(f.id)}" style="--c:${i.c}">${im?`<img src="${im}" alt="" loading="lazy">`:`<i class="ar-fb">${e2(String(f.name).charAt(0))}</i>`}<span class="ar-fx"><b>${e2(f.name)}</b><span class="ar-fm">${p?`<span>${ICON.col.replace('width="22" height="22"','width="16" height="16"')} ${fmt(p)} pts</span>`:""}<span>${ICON.lst.replace('width="22" height="22"','width="16" height="16"')} ${f.lists.length} liste${f.lists.length>1?"s":""}</span></span></span><i class="ar-go">${ICON.go}</i></button>`}
function screen1(d){const all=d.fs.concat(d.sans?[d.sans]:[]);
 return`<section class="ar-hero"><div class="ar-hi">${FIMG["space-marines"]?`<img src="${FIMG["space-marines"]}" alt="">`:""}</div><div class="ar-ht"><h2>Mes Armées</h2><p>Gérez vos factions et accédez rapidement à vos listes, unités et collection</p></div></section>${subBar()}
 <div class="ar-cards">${all.length?all.map(card).join(""):`<p class="ar-empty">Aucune armée pour l'instant. Ajoute ta première armée.</p>`}</div>
 <button type="button" class="ar-add" data-act="fnew">+ Ajouter une armée</button>`}
function rowList(l,fc){const op=A.menu===l.id;
 return`<div class="ar-li${op?" open":""}"><div class="ar-lh"><button type="button" class="ar-ln" data-act="open" data-id="${l.id}"><b>${e2(l.name)}</b>${l.mission?`<small>${e2((typeof misTag==="function")?misTag(l.mission,l.game):"")}</small>`:""}</button>${lp(l)?`<span class="ar-pt">${fmt(lp(l))} pts</span>`:""}<button type="button" class="ar-dot" data-ar="menu" data-id="${l.id}" aria-label="Actions de la liste">${ICON.dot}</button></div>
 ${op?`<div class="ar-la"><button class="b p" data-act="gstart" data-id="${l.id}">▶ Jouer</button><button class="b" data-chk="${l.id}">✅ Vérifier</button><button class="b" data-act="open" data-id="${l.id}">Gérer</button><button class="b" data-ar="opt2" data-id="${l.id}">Optimiser</button><button class="b" data-act="ren" data-id="${l.id}">Renommer</button><button class="b x" data-act="dlist" data-id="${l.id}">Supprimer</button></div>`:""}</div>`}
function detail(f){if(A.uref&&window.FU&&SS()&&SS().coll[A.uref])return FU.html(SS().coll[A.uref],f);
 const i=facInfo(f.name),im=pic(f),tab=A.ft;
 const ft=(k,ic,t)=>`<button type="button" class="ar-s${tab===k?" on":""}" ${k==="col"?'data-tab="coll"':k==="opt"?'data-ar="fopt"':`data-ar="ft" data-v="${k}"`}>${ICON[ic]}<span>${t}</span></button>`;
 const hd=`<header class="ar-dh" style="--c:${i.c}">${im?`<img src="${im}" alt="">`:""}<button type="button" class="ar-back" data-ar="back" aria-label="Retour">${ICON.back}</button><div class="ar-dt"><h2>${e2(f.name)}</h2><span class="ar-fm">${f.pts>0?`<span>${ICON.col.replace('width="22" height="22"','width="16" height="16"')} ${fmt(f.pts)} pts</span>`:""}<span>${ICON.lst.replace('width="22" height="22"','width="16" height="16"')} ${f.lists.length} liste${f.lists.length>1?"s":""}</span></span></div>${f.id!=="_"?`<button type="button" class="ar-ed" data-tab="coll" aria-label="Modifier la faction dans la collection">${ICON.edit}</button><button type="button" class="ar-ed ar-rm" data-ar="rm" data-id="${e2(f.id)}" aria-label="Retirer cette armée">${ICON.bin}</button>`:""}</header>
 <div class="ar-subs ar-ft">${ft("apercu","apc","Aperçu")}${ft("unites","uni","Unités")}${ft("listes","lst","Listes")}${ft("col","col","Collection")}${ft("opt","opt","Optimisation")}</div>`;
 let body="";
 if(tab==="apercu"){const tp=totP(f);
  body=`<div class="ar-ov"><div class="ar-kv"><div>${ICON.lst}<b>${f.lists.length}</b> liste${f.lists.length>1?"s":""}</div><div>${ICON.uni}<b>${f.nb||f.units.length}</b> unité${(f.nb||f.units.length)>1?"s":""}</div></div></div>
  <div class="ar-sec"><b>Mes listes</b><button type="button" class="ar-more" data-ar="ft" data-v="listes">Voir tout ${ICON.go.replace('width="24" height="24"','width="16" height="16"')}</button></div>${f.lists.slice(0,3).map(l=>rowList(l,f)).join("")||'<p class="ar-empty">Aucune liste pour cette armée.</p>'}`}
 else if(tab==="unites"){body=f.units.length?`<div class="ar-ul">${f.units.slice().sort((a,b)=>String(a.name).localeCompare(String(b.name))).map(u=>`<div class="ar-uw"><button type="button" class="ar-u" data-act="cview" data-r="${e2(u.ref)}"><b>${e2(u.name)}</b><span>×${+u.nb||1}${+u.pts>0?" · "+fmt(+u.pts)+" pts":""}</span></button><button type="button" class="ar-ux" data-ar="urm" data-r="${e2(u.ref)}" aria-label="Retirer ${e2(u.name)}">✕</button></div>`).join("")}</div>`:'<p class="ar-empty">Aucune figurine de cette faction dans la collection.</p>'}
 else if(tab==="listes"){const tp=totP(f);body=(f.lists.length?`<div class="ar-ov"><div class="ar-ring" style="--c:${i.c}"><b>${fmt(tp)}</b><small>pts</small></div></div>`:"")+(f.lists.map(l=>rowList(l,f)).join("")||'<p class="ar-empty">Aucune liste pour cette armée.</p>')}
 return`<div class="ar-d">${hd}${body}<div class="ar-cr"><button type="button" class="ar-add" data-tab="bld">+ Créer une liste</button><div class="ar-cr2"><button type="button" data-act="nlist">Liste simple</button><button type="button" data-bld="recv">Recevoir une armée</button>${f.id!=="_"?`<button type="button" class="ar-rmb" data-ar="rm" data-id="${e2(f.id)}">Retirer cette armée</button>`:""}</div></div></div>`}
function build(){const d=data(),all=d.fs.concat(d.sans?[d.sans]:[]);let f=all.find(x=>x.id===A.fid);
 if(!f&&wide()&&all.length&&A.sub==="fac"){f=all[0];A.fid=f.id}
 if(A.sub==="lists")return`<section class="ar-hero ar-h2"><div class="ar-ht"><h2>Mes Armées</h2></div></section>${subBar()}`;
 const an=A.anim||"";A.anim="";return`<div class="ar-grid${f?" det":""}" data-anim="${an}"><div class="ar-l">${screen1(d)}</div>${f?`<div class="ar-r">${detail(f)}</div>`:""}</div>`}
/* ----- synchronisation avec le rendu existant ----- */
function sig(){const s=SS();if(!s)return"";return JSON.stringify([Object.assign({},A,{anim:0}),tabNow(),(s.lists||[]).map(l=>[l.id,l.name,l.total,l.ovP,(l.units||[]).length]),(s.fac||[]).map(f=>[f.id,f.name,!!f.banner]),Object.keys(s.coll||{}).length,wide(),window.FU&&FU.st])}
function sync(){const m=document.getElementById("m")||document.querySelector("main");if(!m)return;
 const t=tabNow(),isL=t==="lists",isC=t==="coll";
 const old=m.querySelector(":scope > .ar");
 if(!isL&&!isC){old&&old.remove();m.classList.remove("ar-hide");return}
 if(isC){/* la collection garde son écran, avec la même navigation secondaire au-dessus */
  const k="c|"+t;if(!old||old.dataset.k!==k){const h=`<div class="ar"><button type="button" class="ar-menu" data-tab="home">← Menu</button>${`<div class="ar-subs ar-solo">${[["fac","arm","Armées",'data-ar="sub" data-v="fac"',0],["lists","lst","Listes",'data-ar="sub" data-v="lists"',0],["coll","col","Collection",'data-tab="coll"',1],["opt","opt","Optimisation",'data-ar="opt"',0]].map(x=>`<button type="button" class="ar-s${x[4]?" on":""}" ${x[3]}>${ICON[x[1]]}<span>${x[2]}</span></button>`).join("")}</div>`}</div>`;old?old.outerHTML=h:m.insertAdjacentHTML("afterbegin",h);const n=m.querySelector(":scope > .ar");n&&(n.dataset.k=k)}
  m.classList.remove("ar-hide");return}
 const k=sig();let root=old;
 if(!root||root.dataset.k!==k){const h=document.createElement("div");h.className="ar";h.innerHTML='<button type="button" class="ar-menu" data-tab="home">← Menu</button>'+build();h.dataset.k=sig();root?root.replaceWith(h):m.prepend(h)}
 m.classList.toggle("ar-hide",A.sub==="fac")}
const goTab=t=>{const b=document.createElement("button");b.dataset.tab=t;b.style.display="none";document.body.appendChild(b);b.click();b.remove()};
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-ar]");if(!b)return;
 const a=b.dataset.ar,s=SS();
 if(a==="sub"){A.sub=b.dataset.v;A.fid=null;A.menu=null;e.stopPropagation();sync();return}
 if(a==="fac"){e.stopPropagation();openDet(b.dataset.id);return}
 if(a==="urm"){e.stopPropagation();const r=b.dataset.r,m=S.coll[r];if(!m)return;ask({t:"Retirer « "+m.name+" » ?",p:"La fiche est supprimée de la collection et de toutes les listes : les figurines et les points de cette armée baissent.",ok:"Retirer",dg:1},()=>{delRef(r);save();try{sync()}catch(_){}try{draw()}catch(_){}toast("Unité retirée")});return}
 if(a==="back"){e.stopPropagation();closeDet();return}
 if(a==="rm"){e.stopPropagation();const f=(s.fac||[]).find(x=>x.id===b.dataset.id);if(!f)return;
  ask({t:"Retirer l'armée « "+f.name+" » ?",p:"Tes listes et ta collection sont conservées : seules la carte et le dossier de l'armée disparaissent (ses figurines passent dans « Sans faction »). Tu pourras la rajouter avec « + Ajouter une armée ».",ok:"Retirer",dg:1},()=>{
   s.fac=(s.fac||[]).filter(x=>x.id!==f.id);try{save()}catch(_){}A.fid=null;A.menu=null;try{render()}catch(_){}sync();try{toast("Armée retirée")}catch(_){}});return}
 if(a==="ft"){A.ft=b.dataset.v;A.menu=null;e.stopPropagation();sync();return}
 if(a==="menu"){A.menu=A.menu===b.dataset.id?null:b.dataset.id;e.stopPropagation();sync();return}
 if(a==="opt"||a==="fopt"||a==="opt2"){e.stopPropagation();
  const id=a==="opt2"?b.dataset.id:(s&&s.cur&&(s.lists||[]).some(l=>l.id===s.cur)?s.cur:"");
  if(id){const o=document.createElement("button");o.dataset.act="open";o.dataset.id=id;o.style.display="none";document.body.appendChild(o);o.click();o.remove();setTimeout(()=>goTab("opti"),60)}
  else{A.sub="lists";A.menu=null;try{if(typeof toast==="function")toast("Choisis d'abord une liste à optimiser")}catch(_){}if(tabNow()!=="lists")goTab("lists");else sync()}
  return}},true);
/* ----- style ----- */
const css=document.createElement("style");css.textContent=`
#m.ar-hide>:not(.ar){display:none!important}
.ar{--g:#d8b45e;margin:0 0 6px}
.ar-hero{position:relative;display:flex;align-items:center;min-height:110px;margin:0 0 12px;border-radius:16px;overflow:hidden;border:1px solid rgba(216,180,94,.45);background:#0b0d10}
.ar-hi{position:absolute;inset:0}.ar-hi img{width:100%;height:100%;object-fit:cover;object-position:right 18%;opacity:.9}
.ar-hi:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(8,10,12,.2),rgba(8,10,12,.55) 55%,rgba(8,10,12,.85))}
.ar-ht{position:relative;margin-left:auto;width:62%;padding:12px 14px 12px 0;text-align:left}
.ar-ht h2{margin:0;font-size:26px;line-height:1.05;color:#fff;text-shadow:0 2px 8px #000}
.ar-ht p{margin:6px 0 0;font-size:12.5px;line-height:1.25;color:#ece4d2;text-shadow:0 1px 6px #000}
.ar-h2{min-height:0;padding:8px 14px;background:none;border:0}.ar-h2 .ar-ht{width:auto;margin:0;padding:0}
.ar-menu{display:inline-flex;align-items:center;gap:6px;min-height:42px;padding:0 16px;margin:0 0 10px;border-radius:12px;border:1px solid rgba(227,189,98,.4);background:rgba(255,255,255,.05);color:#f3dc9a;font:inherit;font-weight:700;cursor:pointer;touch-action:manipulation}.ar-menu:active{transform:scale(.96)}
.ar-subs{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:0 0 12px}
.ar-subs.ar-ft{grid-template-columns:repeat(5,1fr);gap:4px}.ar-ft .ar-s{font-size:10px;letter-spacing:-.3px}
.ar-s{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:58px;padding:6px 1px;border-radius:12px;border:1px solid rgba(216,180,94,.32);background:rgba(255,255,255,.04);color:var(--tx,#ece4d2);font:inherit;font-size:11.5px;font-weight:600;letter-spacing:-.1px;min-width:0;overflow:hidden;cursor:pointer;touch-action:manipulation}
.ar-s svg{color:var(--g)}
.ar-s.on{border-color:#f2c744;background:linear-gradient(#2a2310,#1b1708);box-shadow:0 0 0 1px #f2c744 inset,0 0 14px rgba(242,199,68,.28);color:#fff}
.ar-solo{margin-bottom:10px}
.ar-fc{position:relative;display:flex;align-items:center;gap:10px;width:100%;min-height:98px;margin:0 0 10px;padding:0 14px;border:2px solid var(--c);border-radius:16px;background:linear-gradient(90deg,rgba(10,12,14,.97),rgba(10,12,14,.6));color:#fff;font:inherit;text-align:left;overflow:hidden;cursor:pointer;touch-action:manipulation;box-shadow:0 0 14px color-mix(in srgb,var(--c) 35%,transparent)}
.ar-fc>img{position:absolute;right:0;top:0;height:100%;width:68%;object-fit:cover;object-position:right 22%;z-index:0}
.ar-fc:before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(90deg,#0a0c0e 28%,rgba(10,12,14,.55) 60%,rgba(10,12,14,.1))}
.ar-fb{position:relative;z-index:2;font-style:normal;font-size:36px;font-weight:800;color:var(--c);width:54px;text-align:center}
.ar-fx{position:relative;z-index:2;flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
.ar-fx b{font-size:21px;line-height:1.05;text-shadow:0 2px 6px #000;overflow-wrap:anywhere}
.ar-fm{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:13px;color:#ece4d2}.ar-fm span{display:inline-flex;align-items:center;gap:5px}.ar-fm svg{color:var(--c)}
.ar-go{position:relative;z-index:2;color:var(--c);display:grid;place-items:center;margin-left:auto}
.ar-add{display:flex;align-items:center;justify-content:center;width:100%;min-height:56px;margin:8px 0;border-radius:14px;border:2px solid #f2c744;background:linear-gradient(#2a2310,#171309);color:#ffe9a0;font:inherit;font-size:18px;font-weight:700;cursor:pointer;touch-action:manipulation;box-shadow:0 0 14px rgba(242,199,68,.3)}
.ar-empty{color:var(--mu,#8f9a94);text-align:center;margin:18px 0}
.ar-dh{position:relative;display:flex;align-items:center;gap:10px;min-height:104px;margin:0 0 10px;padding:8px 12px;border-radius:16px;overflow:hidden;border:2px solid var(--c);background:#0a0c0e}
.ar-dh>img{position:absolute;right:0;top:0;height:100%;width:70%;object-fit:cover;object-position:right 20%}
.ar-dh:before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#0a0c0e 30%,rgba(10,12,14,.55) 62%,rgba(10,12,14,.1))}
.ar-back,.ar-ed{position:relative;z-index:2;width:44px;height:44px;border-radius:12px;border:1px solid rgba(216,180,94,.4);background:rgba(0,0,0,.45);color:var(--g);display:grid;place-items:center;cursor:pointer;flex:none;padding:0}
.ar-dt{position:relative;z-index:2;flex:1;min-width:0}.ar-dt h2{margin:0 0 6px;font-size:26px;color:#fff;text-shadow:0 2px 8px #000;line-height:1.05}
.ar-ov{display:grid;grid-template-columns:132px 1fr;gap:12px;align-items:center;margin:0 0 10px;padding:12px;border-radius:16px;border:1px solid rgba(216,180,94,.3);background:rgba(255,255,255,.03)}
.ar-ring{width:124px;height:124px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;border:7px solid var(--c);box-shadow:0 0 16px color-mix(in srgb,var(--c) 50%,transparent),inset 0 0 12px color-mix(in srgb,var(--c) 30%,transparent)}
.ar-ring b{font-size:26px;line-height:1;color:#fff}.ar-ring small{font-size:14px;color:#ece4d2}
.ar-kv{display:flex;flex-direction:column;gap:8px}.ar-kv div{display:flex;align-items:center;gap:8px;font-size:15px;padding-bottom:8px;border-bottom:1px solid rgba(216,180,94,.2)}.ar-kv div:last-child{border:0;padding:0}.ar-kv svg{color:var(--g);flex:none}.ar-kv b{font-size:20px}
.ar-sec{display:flex;align-items:center;justify-content:space-between;margin:12px 2px 6px;font-size:17px}.ar-more{display:inline-flex;align-items:center;gap:4px;background:none;border:0;color:#f2c744;font:inherit;font-size:14px;cursor:pointer;min-height:40px}
.ar-li{margin:0 0 8px;border:1px solid rgba(216,180,94,.35);border-radius:12px;background:rgba(255,255,255,.03)}
.ar-lh{display:flex;align-items:center;gap:8px;min-height:56px;padding:0 6px 0 10px}
.ar-ln{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:1px;background:none;border:0;color:inherit;font:inherit;text-align:left;cursor:pointer;min-height:48px;justify-content:center;padding:0}
.ar-ln b{font-size:16px;overflow-wrap:anywhere}.ar-ln small{font-size:11.5px;color:var(--mu,#8f9a94)}
.ar-pt{flex:none;padding:3px 9px;border-radius:7px;border:1px solid #3fae5a;color:#7be09a;background:rgba(63,174,90,.12);font-size:13px;font-weight:700}
.ar-dot{flex:none;width:44px;height:48px;border:0;background:none;color:#f2c744;cursor:pointer;display:grid;place-items:center}
.ar-la{display:flex;flex-wrap:wrap;gap:6px;padding:0 10px 10px}.ar-la .b{min-height:42px;flex:1 1 30%}
.ar-uw{display:flex;gap:6px;align-items:stretch}.ar-uw .ar-u{flex:1;min-width:0}.ar-ux{flex:none;width:44px;border:1px solid rgba(216,90,80,.5);border-radius:12px;background:rgba(216,90,80,.12);color:#ff9b90;font:inherit;font-size:16px;cursor:pointer}
.ar-ul{display:flex;flex-direction:column;gap:6px}.ar-u{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:52px;padding:8px 12px;border:1px solid rgba(216,180,94,.3);border-radius:12px;background:rgba(255,255,255,.03);color:inherit;font:inherit;text-align:left;cursor:pointer}.ar-u span{color:var(--mu,#8f9a94);font-size:13px;white-space:nowrap}
.ar-cr2{display:flex;flex-wrap:wrap;justify-content:center;gap:2px 14px;margin:2px 0 8px}.ar-cr2 button{white-space:nowrap;background:none;border:0;color:var(--mu,#8f9a94);font:inherit;font-size:13px;text-decoration:underline;cursor:pointer;min-height:40px}
.ar-d{margin:0 0 6px}
/* écran 1 ↔ écran 2 : un seul affiché sur téléphone */
.ar-grid.det .ar-l{display:none}
@media(min-width:900px){
 .ar-grid{display:grid;grid-template-columns:360px minmax(0,1fr);gap:18px;align-items:start}
 .ar-grid .ar-l,.ar-grid.det .ar-l{display:block;position:sticky;top:8px}
 .ar-back{display:none}.ar-hero{min-height:120px}.ar-fc.act{box-shadow:0 0 0 3px var(--c)}
}
`;
document.head.appendChild(css);
/* ----- en-tête : menu à gauche, logo au centre, notifications à droite ----- */
function header(){const h=document.querySelector("header");if(!h)return;
 if(!document.getElementById("gbell")){const b=document.createElement("button");b.id="gbell";b.type="button";b.setAttribute("aria-label","Notifications et nouveautés");b.dataset.tab="news";b.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7"/><path d="M10 20a2 2 0 0 0 4 0"/></svg><i></i>';h.appendChild(b)}
 const n=(()=>{let k=0;try{if(window.__enc&&__enc.nvList)k+=__enc.nvList().length}catch(_){}return k})();
 const i=document.querySelector("#gbell i");if(i){i.textContent=n?String(Math.min(n,99)):"";i.style.display=n?"":"none"}}
const hcss=document.createElement("style");hcss.textContent=`
@media(max-width:899px){
 header{display:flex!important;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 12px!important}
 header h1{order:1;flex:1 1 0;min-width:0;justify-content:center!important;text-align:center;margin:0!important;padding:0!important;font-size:22px!important;letter-spacing:.06em;text-transform:uppercase;flex-wrap:nowrap!important}
 header h1 .v11{font-size:.6em;color:#f2c744;margin-left:2px;text-transform:none}
 header h1 small,header h1 #cl{display:none}
 #gmore{order:0;position:static!important;left:auto!important;right:auto!important;transform:none!important}
 #gbell{order:2;position:relative;width:46px;height:46px;border-radius:14px;border:1px solid rgba(216,180,94,.4);background:#1b1d21;color:#f2c744;display:grid;place-items:center;padding:0;cursor:pointer}
 #gbell i{position:absolute;top:2px;right:2px;min-width:16px;height:16px;border-radius:8px;background:#e0563f;color:#fff;font-style:normal;font-size:10px;line-height:16px;text-align:center;padding:0 3px}
 header #nav{order:5;flex:1 0 100%}
 header .hbn{display:none}
}
@media(min-width:900px){#gbell{display:none}}`;
document.head.appendChild(hcss);


/* ----- navigation fluide sur téléphone : retour système, glissement, position de défilement, animation courte ----- */
let listY=0,pushed=false;
const rd=()=>{try{return matchMedia("(prefers-reduced-motion:reduce)").matches}catch(_){return false}};
function openDet(id){listY=window.pageYOffset||0;A.fid=id;A.ft="apercu";A.menu=null;A.anim="in";sync();try{window.scrollTo(0,0)}catch(_){}
 if(!wide()&&!pushed){try{history.pushState({ar:1},"");pushed=true}catch(_){}}}
function closeDet(fromPop){if(A.uref){A.uref=null;sync();try{window.scrollTo(0,0)}catch(_){}if(fromPop){try{history.pushState({ar:1},"");pushed=true}catch(_){}}return}if(A.fid==null)return;A.fid=null;A.menu=null;A.anim="out";sync();try{window.scrollTo(0,listY)}catch(_){}
 if(pushed&&!fromPop){pushed=false;try{history.back()}catch(_){}}else pushed=false}
window.addEventListener("popstate",()=>{if(pushed&&A.fid!=null){pushed=false;closeDet(true)}else pushed=false});
/* barre du bas : toucher « Armées » dans une fiche ramène à la liste des armées */
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest('#gbn [data-tab="lists"]');if(b&&tabNow()==="lists"&&A.fid!=null&&A.sub==="fac"){e.stopPropagation();e.preventDefault();closeDet()}},true);
/* glissement depuis le bord gauche = retour */
let tx=0,ty=0,tt=0,te=false;
document.addEventListener("touchstart",e=>{const t=e.touches[0];te=A.fid!=null&&t.clientX<28&&tabNow()==="lists";tx=t.clientX;ty=t.clientY;tt=Date.now()},{passive:true});
document.addEventListener("touchend",e=>{if(!te)return;te=false;const t=e.changedTouches[0];if(t.clientX-tx>70&&Math.abs(t.clientY-ty)<60&&Date.now()-tt<700)closeDet()},{passive:true});
const fcss=document.createElement("style");fcss.textContent=`
.ar button,.ar .ar-s,#gbn button,#arpick button{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.ar button:active,#gbn button:active,#arpick .it:active{transform:scale(.97);transition:transform .06s}
@keyframes arin{from{opacity:0;transform:translateX(18px)}to{opacity:1;transform:none}}
@keyframes arout{from{opacity:0;transform:translateX(-18px)}to{opacity:1;transform:none}}
.ar-grid[data-anim=in] .ar-r{animation:arin .18s ease-out}.ar-grid[data-anim=out] .ar-l{animation:arout .18s ease-out}
@media(prefers-reduced-motion:reduce){.ar-grid .ar-r,.ar-grid .ar-l{animation:none!important}}
.ar-rmb{color:#e0786a!important}.ar-rm{color:#e0786a!important}
.ar-d .ar-dh .ar-ed+.ar-ed{margin-left:6px}
#m,.ar{overscroll-behavior-y:contain}
`;document.head.appendChild(fcss);
/* ----- « + Ajouter une armée » : choisir parmi toutes les armées de la bibliothèque (ou saisir un nom libre) ----- */
const PCSS=document.createElement("style");PCSS.textContent=`
#arpick{position:fixed;inset:0;z-index:99990;background:rgba(0,0,0,.72);display:flex;align-items:flex-end;justify-content:center}
#arpick .pk{width:100%;max-width:560px;max-height:88vh;display:flex;flex-direction:column;background:#14161a;border:1px solid rgba(216,180,94,.45);border-radius:18px 18px 0 0;padding:14px 12px calc(12px + env(safe-area-inset-bottom))}
@media(min-width:900px){#arpick{align-items:center}#arpick .pk{border-radius:18px}}
#arpick h3{margin:0 0 8px;font-size:20px;display:flex;justify-content:space-between;align-items:center}
#arpick h3 button{width:44px;height:44px;border-radius:12px;border:1px solid rgba(216,180,94,.4);background:#1b1d21;color:#f2c744;font-size:18px;cursor:pointer}
#arpick input{width:100%;box-sizing:border-box;min-height:46px;margin:0 0 8px;border-radius:12px;border:1px solid rgba(216,180,94,.4);background:#0d0f12;color:inherit;padding:0 12px;font:inherit}
#arpick .ls{overflow:auto;flex:1;display:flex;flex-direction:column;gap:6px;min-height:120px}
#arpick .it{display:flex;align-items:center;gap:10px;min-height:56px;padding:4px 10px 4px 4px;border-radius:12px;border:1px solid rgba(216,180,94,.3);background:rgba(255,255,255,.04);color:inherit;font:inherit;text-align:left;cursor:pointer;width:100%}
#arpick .it i{flex:none;width:76px;height:48px;border-radius:9px;background:#0b0d10 center/cover no-repeat;display:grid;place-items:center;font-style:normal;font-weight:800;font-size:20px}
#arpick .it b{flex:1;min-width:0;overflow-wrap:anywhere;font-size:15px}#arpick .it small{color:var(--mu,#8f9a94);white-space:nowrap}
#arpick .it.dj{opacity:.55}
#arpick .fr{margin-top:8px;min-height:50px;border-radius:12px;border:1px dashed rgba(216,180,94,.55);background:none;color:#f2c744;font:inherit;font-weight:700;cursor:pointer}`;
document.head.appendChild(PCSS);
const nk2=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
async function pickArmy(){
 const s=SS();if(!s)return;document.getElementById("arpick")&&document.getElementById("arpick").remove();
 let L=[];try{await window.BIB.init();L=window.BIB.facList().filter(x=>!String(x[0]).startsWith("__"))}catch(_){}
 const ov=document.createElement("div");ov.id="arpick";
 const have=n=>(s.fac||[]).some(f=>nk2(f.name)===nk2(n));
 const draw=q=>{const k=nk2(q||"");const rows=L.filter(x=>!k||nk2(x[1]).includes(k));
  ov.querySelector(".ls").innerHTML=rows.map(x=>{const i=facInfo(x[1]),im=FIMG[i.id],d=have(x[1]);
   return`<button type="button" class="it${d?" dj":""}" data-g="${e2(x[0])}" data-n="${e2(x[1])}"><i style="${im?`background-image:url(${im});`:`color:${i.c};`}">${im?"":e2(String(x[1]).charAt(0))}</i><b>${e2(x[1])}</b><small>${d?"✓ déjà ajoutée":x[2]+" fiches"}</small></button>`}).join("")||'<p class="ar-empty">Aucune armée ne correspond.</p>'};
 ov.innerHTML=`<div class="pk" role="dialog" aria-label="Ajouter une armée"><h3>Ajouter une armée<button type="button" data-pk="x" aria-label="Fermer">✕</button></h3><input type="search" placeholder="Chercher une armée…" autocomplete="off"><div class="ls"></div><button type="button" class="fr" data-pk="free">✎ Autre armée (saisir un nom)</button></div>`;
 document.body.appendChild(ov);draw("");
 ov.addEventListener("input",e=>{if(e.target.matches("input"))draw(e.target.value)});
 ov.addEventListener("click",e=>{
  if(e.target===ov){ov.remove();return}
  const x=e.target.closest("[data-pk]");
  if(x){if(x.dataset.pk==="x")ov.remove();
   else{ov.remove();const t=document.createElement("button");t.dataset.act="fnew";t.style.display="none";document.body.appendChild(t);t.click();t.remove()}return}
  const it=e.target.closest(".it");if(!it)return;
  const nm=it.dataset.n;let f=(s.fac||[]).find(f=>nk2(f.name)===nk2(nm));
  if(!f){f={id:(typeof rid==="function"?rid():"f"+Date.now().toString(36)),name:nm,banner:""};s.fac=s.fac||[];s.fac.push(f);try{save()}catch(_){}try{render()}catch(_){}}
  ov.remove();A.sub="fac";A.fid=f.id;A.ft="apercu";A.menu=null;try{sync()}catch(_){}try{window.scrollTo(0,0)}catch(_){}});
 setTimeout(()=>{const i=ov.querySelector("input");i&&!wide()&&0&&i.focus()},50)}
/* « + Créer une liste » depuis une armée : la faction est présélectionnée */
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest(".ar-add[data-tab=bld]");if(!b)return;const f=data().fs.find(x=>x.id===A.fid);if(!f)return;let n=0;
 const t=setInterval(()=>{const s=document.getElementById("bldfac");if(s&&!s.dataset.pre){const k=nk2(f.name),o=[...s.options].find(o=>o.value&&nk2(o.text)===k)||[...s.options].find(o=>o.value&&k.length>3&&nk2(o.text).length>3&&(nk2(o.text).includes(k)||k.includes(nk2(o.text))));
  if(o){s.value=o.value;s.dispatchEvent(new Event("change",{bubbles:true}))}s.dataset.pre=1;clearInterval(t)}if(++n>25)clearInterval(t)},100)});
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest(".ar-add[data-act=fnew]");if(!b)return;e.stopPropagation();e.preventDefault();pickArmy()},true);
const start=()=>{const m=document.getElementById("m")||document.querySelector("main");if(!m){setTimeout(start,300);return}
 header();let busy=false;const run=()=>{if(busy)return;busy=true;try{sync();header()}catch(_){}busy=false};
 new MutationObserver(run).observe(m,{childList:true});
 const nav=document.getElementById("nav");nav&&new MutationObserver(run).observe(nav,{childList:true});
 window.addEventListener("resize",run);run()};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
window.ARMEES={sync,data,A,pickArmy};
})();
