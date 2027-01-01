/* ===== Cartes d'équipement (affichage uniquement) =====
   Remplace seulement la section « Que veux-tu changer ? » de la fiche d'une figurine par 4 tiroirs de petites cartes.
   AUCUNE règle ici : les options, les blocages et leurs raisons viennent de EQE.options / EQE.validate ; un clic sur une carte
   déclenche exactement les mêmes gestionnaires qu'avant (figo / figbase / figall). Le mode « liste » reste disponible. */
const CDK=(()=>{
const MK="hammer-cdk-force",DRW=[["r","Armes à distance","🎯"],["s","Armes spéciales","💥"],["m","Armes de mêlée","⚔️"],["o","Options d'équipement","🎒"]];
const IMG=new Map();let ILOAD=0,CDB=null;
const on=()=>{try{return localStorage.getItem(MK)!=="list"}catch(_){return true}};
/* identifiant stable d'une arme : le même pour le nom anglais et le nom français (jamais une simple ressemblance de nom) */
const wid=n=>"w:"+lckBase(String(n||"").replace(/^➤\s*/,"").replace(/^(?:up to\s+)?\d+\s*[x×]?\s+/i,""));
const cdb=()=>CDB||(CDB=new Promise((ok,ko)=>{try{const r=indexedDB.open("hammer-wimg",1);r.onupgradeneeded=()=>r.result.createObjectStore("i");r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)}catch(x){ko(x)}}));
async function iload(){if(ILOAD)return;ILOAD=1;try{const d=await cdb();await new Promise(res=>{const tx=d.transaction("i","readonly"),s=tx.objectStore("i"),q=s.openCursor();q.onsuccess=()=>{const c=q.result;if(c){IMG.set(c.key,c.value);c.continue()}else res()};q.onerror=()=>res()});if(IMG.size&&BLD&&BLD.figSheet&&on())try{render()}catch(_){}}catch(_){}}
async function iput(id,url){const o={u:url,at:Date.now(),src:"Importée par l'utilisateur"};IMG.set(id,o);try{const d=await cdb();await new Promise(r=>{const tx=d.transaction("i","readwrite");tx.objectStore("i").put(o,id);tx.oncomplete=r;tx.onerror=r})}catch(_){}}
async function idel(id){IMG.delete(id);try{const d=await cdb();await new Promise(r=>{const tx=d.transaction("i","readwrite");tx.objectStore("i").delete(id);tx.oncomplete=r;tx.onerror=r})}catch(_){}}
/* ----- catalogue d'illustrations -----
   Priorité : image importée par l'utilisateur > dessin représentatif de la famille de l'arme > icône générique du type.
   Les dessins ci-dessous sont des créations originales pour HAMMER (aucune image Games Workshop ni d'un autre site n'est incluse).
   La famille se déduit de l'identifiant canonique de l'arme par des règles explicites (mots entiers) : jamais par ressemblance approximative. */
const FAM=[
["plasmacannon",/\bplasma cannon\b/,"Canon à plasma"],
["hkmissile",/\bhunter killer missile\b/,"Missile chasseur-tueur"],
["multimelta",/\bmulti melta\b|\bmultimelta\b/,"Multi-fuseur"],
["heavyflamer",/\b(twin )?heavy flamer\b/,"Lance-flammes lourd"],
["combibolter",/\bcombi bolter\b/,"Bolter combiné"],
["combiweapon",/\bcombi ?(weapon|plasma|melta|flamer|grenade launcher)\b/,"Arme combinée"],
["stormbolter",/\bstorm bolter\b/,"Bolter d'assaut"],
["twinheavybolter",/\btwin heavy bolter\b/,"Bolter lourd jumelé"],
["stubber",/\b(heavy stubber|twin heavy stubber|stubber|autogun)\b/,"Mitrailleuse lourde"],
["tracks",/\barmou?red tracks?\b|\btank tracks?\b/,"Chenilles blindées"],
["hull",/\barmou?red hull\b/,"Coque blindée"],
["plasmapistol",/\bplasma pistol\b|\bplasma blaster\b/,"Pistolet à plasma"],
["plasma",/\bplasma\b/,"Arme à plasma"],
["melta",/\b(meltagun|melta rifle|melta cannon|meltacutter|melta lance|melta)\b/,"Arme à fusion"],
["flamer",/\b(heavy flamer|hand flamer|flamer|incinerator|flamestorm|torrent|burna)\b/,"Lance-flammes"],
["lascannon",/\blascannon\b|\blas cannon\b/,"Canon laser"],
["lasgun",/\b(lasgun|laspistol|lascarbine)\b/,"Fusil laser"],
["missile",/\b(missile launcher|krak missile|frag missile|missile|rokkit launcha)\b/,"Lance-missiles"],
["grenade",/\bgrenade launcher\b/,"Lance-grenades"],
["autocannon",/\b(autocannon|auto cannon|battle cannon)\b/,"Autocanon"],
["heavybolter",/\b(heavy bolter|hurricane bolter|assault cannon)\b/,"Arme lourde à tir soutenu"],
["boltpistol",/\bbolt pistol\b/,"Pistolet bolter"],
["bolter",/\b(boltgun|bolt rifle|bolt carbine|stalker bolt rifle|bolt sniper rifle|assault bolter|bolter)\b/,"Arme bolter"],
["sniper",/\b(sniper rifle|long rifle|longrifle|rail rifle)\b/,"Fusil de précision"],
["shotgun",/\b(combat shotgun|shotgun|scattergun)\b/,"Fusil à pompe"],
["chainsword",/\bchain ?sword\b|\bchainaxe\b/,"Épée tronçonneuse"],
["powerfist",/\b(power fist|power klaw)\b/,"Poing énergétique"],
["thunderhammer",/\bthunder hammer\b/,"Marteau tonnerre"],
["lightningclaw",/\blightning claw\b/,"Griffe électrique"],
["poweraxe",/\bpower axe\b|\bchoppa\b/,"Hache"],
["powersword",/\b(power sword|power weapon|power blade|power maul|power lance|power rapier)\b/,"Arme énergétique"],
["knife",/\b(combat knife|knives)\b/,"Couteau de combat"],
["shuriken",/\b(shuriken (catapult|pistol|cannon)|starcannon|avenger shuriken)\b/,"Arme à shuriken"],
["gauss",/\bgaus+\b/,"Arme gauss"],
["shoota",/\b(shoota|slugga|big shoota|kustom shoota)\b/,"Arme orque à balles"],
["ccw",/\bclose combat weapons?\b|\bcorps a corps\b/,"Arme de corps à corps"],
["talons",/\b(scything talons?|rending claws?|raking claws?|crushing claws?)\b/,"Griffes"]];
const SV={
 rifle:'<path d="M4 24h70l6-3h30v4H80l-4 3H40l-4 8h-8l3-8H4z"/><rect x="58" y="15" width="16" height="6" rx="1"/>',
 pistol:'<path d="M30 14h50v8H64l-4 14H48l3-14H30z"/><path d="M80 16h14"/>',
 heavy:'<path d="M4 20h86v8H4z"/><path d="M90 17h22v14H90z"/><path d="M22 28l-8 10M44 28l8 10"/><rect x="40" y="12" width="20" height="8" rx="1"/>',
 blade:'<path d="M14 36L96 8l8 4-72 28z"/><path d="M8 40l14-8M20 30l8 8"/>',
 box:'<rect x="34" y="8" width="52" height="30" rx="4"/><path d="M34 18h52M60 18v20"/>',
 bolter:'<path d="M4 22h70l6-4h30v5H80l-3 2H48l-3 8h-8l2-8H4z"/><rect x="54" y="12" width="16" height="6" rx="1"/><rect x="52" y="25" width="9" height="12" rx="1"/>',
 boltpistol:'<path d="M32 14h54v10H66l-5 16H49l4-16H32z"/><path d="M86 17h14M44 14v-4h14v4"/>',
 heavybolter:'<path d="M4 20h84v7H4z"/><path d="M88 17h14v13H88z"/><path d="M102 20h8v7h-8z"/><rect x="34" y="27" width="18" height="12" rx="1"/><path d="M18 27l-7 13M64 27l7 13M10 20v-5h8v5"/>',
 plasma:'<path d="M6 24h62l6-4h34v8H74l-4 4H38l-4 8h-8l3-8H6z"/><path d="M78 20v8M86 20v8M94 20v8"/><circle cx="52" cy="16" r="4"/>',
 plasmapistol:'<path d="M28 14h52v10H64l-4 14H48l4-14H28z"/><path d="M68 14v10M74 14v10"/><circle cx="90" cy="19" r="4"/>',
 melta:'<path d="M6 24h60l6-3h20l12-7v20l-12-7H72l-6-3H44l-4 10h-8l3-10H6z"/>',
 flamer:'<rect x="6" y="13" width="30" height="18" rx="9"/><path d="M36 22h38v6H36M60 28l-4 10"/><path d="M74 20l10-5 7 6 11-4-5 9 5 9-11-4-7 6-10-5z"/>',
 lascannon:'<path d="M4 17h78v11H4z"/><path d="M82 14h8v17h-8zM90 19h20v7H90z"/><path d="M30 28l-9 12M58 28l9 12M12 13h14v4"/>',
 lasgun:'<path d="M4 20h20l4 4h50v5H30l-3 5h-6l-2-10H4z"/><path d="M78 26h28"/><path d="M52 24v-6h14v6"/>',
 missile:'<rect x="6" y="14" width="66" height="18" rx="4"/><path d="M72 18l28 5-28 5z"/><path d="M18 32l-5 8M58 32l5 8M6 20h-4M6 26h-4"/>',
 grenade:'<path d="M20 18h50l6-3h18v10H76l-6-3H20z"/><circle cx="44" cy="31" r="9"/><path d="M20 18l-10 18"/>',
 autocannon:'<path d="M4 22h58l4-8h14v22H66l-4-8H4z"/><path d="M80 18h26v5H80zM80 27h26v5H80z"/>',
 sniper:'<path d="M2 25h34l4-3h66v4H42l-4 5H26l-3 9h-7l3-9H2z"/><rect x="42" y="11" width="28" height="8" rx="4"/><path d="M50 19v3M62 19v3"/>',
 shotgun:'<path d="M4 25h26l4 4h62v4H36l-3 3H24l-3 7h-7l3-7H4z"/><path d="M62 25h40v4"/><rect x="50" y="29" width="22" height="6" rx="2"/>',
 chainsword:'<path d="M4 30h22v5H4z"/><path d="M26 27v11M26 32h5"/><path d="M31 28h68l9 4-9 4H31z"/><path d="M40 28v-4M50 28v-4M60 28v-4M70 28v-4M80 28v-4M90 28v-4M40 36v4M55 36v4M70 36v4M85 36v4"/>',
 powersword:'<path d="M26 26h72l12 6-12 6H26z"/><path d="M20 20v24M8 32h12"/><path d="M36 32h54"/><path d="M62 12v8M57 16h10"/>',
 powerfist:'<path d="M16 14h46a14 14 0 0 1 0 28H38a14 14 0 0 1-8-3l-14-6z"/><path d="M42 14v28M54 14v28"/><path d="M88 18l9 5-9 5 9 5"/>',
 thunderhammer:'<rect x="74" y="8" width="28" height="28" rx="3"/><path d="M10 40l64-14M84 16v16M94 16v16"/>',
 lightningclaw:'<path d="M4 15h24v24H4z"/><path d="M28 18l78-7M28 27h82M28 36l78 7"/>',
 poweraxe:'<path d="M10 40L92 12"/><path d="M86 5c18 2 24 14 12 26-3-7-9-12-16-13z"/>',
 shuriken:'<path d="M6 26h60l8-5h26l6 5-6 5H72l-5 3H40l-4 7h-7l2-7H6z"/><circle cx="52" cy="19" r="6"/>',
 gauss:'<path d="M4 20h92l12 6-12 6H4z"/><path d="M20 20v12M40 20v12M60 20v12M80 20v12"/><path d="M30 32l-6 8M70 32l6 8"/>',
 shoota:'<path d="M4 20h30l4-4h26v12H38l-4 4h-6l-2 8h-8l2-8H4z"/><path d="M64 18h40v8H64z"/><circle cx="48" cy="30" r="8"/>',
 talons:'<path d="M8 38C20 18 44 10 70 12c-14 2-26 8-34 20M20 40C34 24 56 18 86 22c-16 0-30 6-40 20M34 42C48 30 66 26 100 32c-20-2-34 4-44 14"/>',
 knife:'<path d="M18 28h18v6H18z"/><path d="M36 25h4v12h-4z"/><path d="M40 28h50l13 3-13 3H40z"/>'};
const CAT_META={src:"Dessin original créé pour HAMMER (SVG vectoriel, 2026-12-05)",lic:"Création originale : libre d'usage dans HAMMER. Aucune image de Games Workshop ni d'un autre site n'est incluse."};
const AIMG=/*__AIMG__*/{};
const WIMG=/*__WIMG__*/{};
const ARMUSR=new Set(["ccw","powersword","tracks","hull","combiweapon","combibolter","stormbolter","boltpistol","stubber","twinheavybolter","hkmissile","missile","plasmacannon","multimelta","heavyflamer","grenade","lascannon","powerfist","bolter","heavybolter","flamer","melta","plasma","chainsword"]);
const famOf=id=>{const x=String(id||"").replace(/^w:/,"");const f=FAM.find(([k,re])=>re.test(x));return f?{k:f[0],lab:f[2]}:null};
const ico=k=>`<svg viewBox="0 0 120 46" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${SV[k]||SV.box}</svg>`;
function gclass(ws,fxk){if(!ws||!ws.length)return"box";const w=ws[0],mel=!w.range||/m[êe]l/i.test(w.range);if(mel)return"blade";const caps=String(w.caps||"").toLowerCase();
 if(/pistol|pistolet|rapproch/.test(caps))return"pistol";if(/heavy|lourd|blast|déflagration|torrent|indirect/.test(caps))return"heavy";return"rifle"}
/* statut de l'illustration : custom (importée) | proche (dessin représentatif) | generique */
function imgInfo(id,k){const u=IMG.get(id);if(u){const o=typeof u==="string"?{u,at:0,src:"Importée par l'utilisateur"}:u;return{st:"perso",u:o.u,at:o.at,src:o.src||"Importée par l'utilisateur",lab:"Image personnelle"}}
 if(WIMG[id])return{st:"ia",u:WIMG[id],at:0,src:"Image fournie par l'utilisateur (générée par IA), 2026-12-30",lab:"Image de l'arme",lic:"Illustration générée pour HAMMER, usage personnel. Pas une image officielle."};
 const f=famOf(id);if(f&&AIMG[f.k])return{st:"ia",u:AIMG[f.k],at:0,src:ARMUSR.has(f.k)?"Image fournie par l'utilisateur (générée par IA), 2026-12-07":"Générée par IA (Mammouth AI, gpt-image-2) à partir d'une maquette fournie par l'utilisateur, 2026-12-06",lab:"Image générée par IA : "+f.lab,lic:"Illustration générée pour HAMMER, usage personnel. Pas une image officielle."};
 if(f&&SV[f.k])return{st:"proche",svg:f.k,lab:"Dessin représentatif : "+f.lab,src:CAT_META.src,lic:CAT_META.lic};
 return{st:"generique",svg:k||"box",lab:"Icône générique (aucune image pour cette arme)",src:"Icône générique HAMMER (dessinée d'après le type de profil)",lic:CAT_META.lic}}
const STL={ia:"Générée par IA",perso:"Image personnelle",proche:"Image représentative proche",generique:"Icône générique"};
function pictoOf(id,k){const i=imgInfo(id,k);if(i.u)return`<span class="cdi has" title="${E(i.lab)}"><img src="${i.u}" alt=""></span>`;
 return`<span class="cdi ${i.st==="proche"?"rep":"gen"}" title="${E(i.lab)}">${ico(i.svg)}${i.st==="proche"?'<i class="cdst">≈</i>':""}</span>`}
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
 const KO=(()=>{try{return cx().wc||{}}catch(_){return{}}})(),rows=[],cov=new Set(),pw=((pcOf(e.lib)||{}).wg)||[],lines=[];let costSel=0;
 const KD={r:"Arme de tir",s:"Arme de tir",m:"Arme de mêlée",o:"Équipement"};
 opts.forEach(o=>{const d=drawerOf(e,o),r=o.rule,selA=o.alts.find(x=>x.sel),hasFrom=!!(r.from&&r.from.length),gone=hasFrom&&!selA&&!r.from.every(hasIt);
  (r.from||[]).forEach(n=>cov.add(lckBase(n)));if(selA)(r.alts[selA.ai]||[]).forEach(x=>cov.add(lckBase(x.n)));
  const used=c.figs.filter(g=>((g.c||{})[r.id]||[]).length).length,cap=(typeof o.cap==="number"&&o.cap>0)?o.cap:null;
  if(cap!=null)lines.push({ok:used<=cap,t:`${E(hasFrom?o.from:"Option")} : ${used} / ${cap} dans l'unité`});
  if(hasFrom&&!rows.some(x=>x.base&&x.id===wid(r.from[0]))){const items=r.from.map(n=>({n})),st=stat(e,items);
   rows.push({base:1,id:wid(r.from[0]),name:o.from,st,d:KO[wid(r.from[0])]||d,on:!selA&&!gone,off:gone,why:gone?"Remplacé par un autre choix.":"",state:gone?"lock":selA?"add":"eq",attr:`data-bld="figbase" data-r="${r.id}"`,line:"Arme de base de la figurine",act:selA?"Sélectionner cette arme":"",rule:r,cap,used})}
  o.alts.slice().sort((x,y)=>(y.ok||y.sel?1:0)-(x.ok||x.sel?1:0)).forEach(a=>{const items=r.alts[a.ai]||[],st=stat(e,items);let pts=0;items.forEach(x=>{const m=pw.find(w=>lckBase(w.n)===lckBase(x.n));if(m)pts+=(x.q||1)*m.pts});
   const lock=!a.ok&&!a.sel;if(a.sel)costSel+=pts;
   rows.push({id:wid((items[0]||{}).n),name:a.txt,st,d:KO[wid((items[0]||{}).n)]||d,on:a.sel,off:lock,why:lock?a.why:"",pts,state:a.sel?"eq":lock?"lock":"add",attr:`data-bld="figo" data-r="${r.id}" data-a="${a.ai}"`,line:hasFrom?"Remplace : "+o.from:"Option ajoutée",act:a.sel?"Retirer cette arme":"Sélectionner cette arme",all:a.ok&&r.kind==="any"?`<button type="button" class="c2all" data-bld="figall" data-r="${r.id}" data-a="${a.ai}">Appliquer à toutes les figurines possibles</button>`:"",rule:r,cap,used})})});
 fin.filter(x=>x.q>0&&!cov.has(lckBase(x.n))).forEach(x=>{const st=stat(e,[{n:x.n}]);let d="o";if(st)d=st.m?"m":"r";
  rows.unshift({id:wid(x.n),name:EQE.itemTxt(x.n)+(x.q>1?" ×"+x.q:""),st,d:KO[wid(x.n)]||d,on:true,fix:true,state:"inc",line:"Inclus avec la figurine (non modifiable)"})});
 const ST={eq:"✓",back:"✓",add:"+",lock:"🔒",inc:"•"};
 const flt0=BLD.c2f||"all",q0=String(BLD.c2q||"").trim().toLowerCase();
 const rowH=(r,i)=>{const s=r.st,k=s?s.k:"box";const open=BLD.c2o===String(i);
  const stats=s?`<div class="c2st"><span><i>${s.m?"Type":"Portée"}</i><b>${E(s.rg)}</b></span><span><i>A</i><b>${E(g1(s.a))}</b></span><span><i>F</i><b>${E(g1(s.f))}</b></span><span><i>PA</i><b>${E(g1(s.pa))}</b></span><span><i>D</i><b>${E(g1(s.d))}</b></span></div><p class="c2ln"><b>Règles :</b> ${s.caps.length?E(s.caps.join(", ")):'<span class="c2mu">Aucune règle spéciale.</span>'}${s.more>0?` <span class="c2mu">(+${s.more} autre${s.more>1?"s":""} profil${s.more>1?"s":""})</span>`:""}</p>`:`<p class="c2ln c2mu">Pas de profil dans les données.</p>`;
  const rl=[];rl.push(`<div class="c2rl ok">${E(r.line)}</div>`);
  if(r.cap!=null)rl.push(`<div class="c2rl ${r.used<=r.cap?"ok":"no"}">Maximum ${r.cap} dans l'unité (actuellement ${r.used})</div>`);
  if(r.why)rl.push(`<div class="c2rl no">${E(r.why)}</div>`);else if(!r.fix&&!r.off)rl.push(`<div class="c2rl ok">Peut être choisie par cette figurine</div>`);
  if(r.pts)rl.push(`<div class="c2rl ok">+${r.pts} pts</div>`);
  const btn=r.fix?"":r.off?"":(r.act?`<button type="button" class="c2go ${r.on?"alt":""}" ${r.attr}>${E(r.act)}</button>`:"");
  const hid=!(flt0==="all"||(flt0==="r"?(r.d==="r"||r.d==="s"):r.d===flt0))||(q0&&String(r.name).toLowerCase().indexOf(q0)<0);
  return`<div class="c2r${open?" open":""}${r.on?" on":""}${r.off?" off":""}"${hid?' style="display:none"':""} data-k="${r.d}" data-t="${E(String(r.name).toLowerCase())}" data-i="${i}"><button type="button" class="c2rh" data-bld="c2o" data-i="${i}" aria-expanded="${open}"><span class="c2im">${pictoOf(r.id,k)}</span><span class="c2nm"><b>${E(r.name)}</b><small>${KD[r.d]}${r.pts?` · +${r.pts} pts`:""}</small></span><span class="c2s ${r.state}">${ST[r.state]}</span><span class="c2ch">▾</span></button><div class="c2bd"><div class="c2bi">${stats}<div class="c2rls"><b>Restrictions :</b>${rl.join("")}</div><div class="c2ac">${btn}${r.all||""}<button type="button" class="c2img" data-bld="cimg" data-w="${E(r.id)}" data-n="${E(r.name)}">${IMG.has(r.id)?"🖼 Changer l'image":"📷 Ajouter une image"}</button></div></div></div></div>`};
 const flt=BLD.c2f||"all",hard=v.errors.filter(x=>!x.soft),soft=v.errors.filter(x=>x.soft),ok=!hard.length;
 /* équipement sélectionné : somme sur toute l'unité */
 const tot={};(v.final||[]).forEach(L=>(L||[]).forEach(x=>{if(x.q>0){const k=lckBase(x.n);(tot[k]=tot[k]||{n:x.n,q:0}).q+=x.q}}));
 const sel2=Object.values(tot).map(x=>{const st=stat(e,[{n:x.n}]);return`<div class="c2sl"><span class="c2im s">${pictoOf(wid(x.n),st?st.k:"box")}</span><b>${E(EQE.itemTxt(x.n))}</b><em>×${x.q}</em></div>`}).join("")||'<p class="c2mu">Aucun équipement connu.</p>';
 const glob=lines.map(l=>`<div class="c2rl ${l.ok?"ok":"no"}">${l.t}</div>`).join("")+hard.map(x=>`<div class="c2rl no">${E(x.msg)}</div>`).join("")+soft.slice(0,3).map(x=>`<div class="c2rl warn">${E(x.msg)}</div>`).join("")+(ok&&!lines.length?`<div class="c2rl ok">${M.reliable?"Aucun choix obligatoire ne manque.":"Aucune erreur détectée (vérification partielle)."}</div>`:"");
 const chips=[["all","Toutes"],["r","Tir"],["m","Mêlée"],["o","Équip."]].map(([k,t])=>`<button type="button" class="c2f${flt===k?" on":""}" data-bld="c2f" data-f="${k}">${t}</button>`).join("");
 let h=`<div class="cdk cdk2"><div class="cdkh"><span>Équipement de la figurine</span></div><div class="c2grid"><section class="c2cat"><div class="c2h"><b>Catalogue des armes</b><small>${rows.length} disponible${rows.length>1?"s":""}</small></div><input class="c2q" type="search" placeholder="Rechercher une arme…" value="${E(BLD.c2q||"")}" aria-label="Rechercher une arme"><div class="c2fl">${chips}</div><div class="c2list">${rows.map(rowH).join("")||'<p class="c2mu">Cette figurine n\'a aucun équipement connu.</p>'}</div></section><aside class="c2side"><section class="c2box"><div class="c2h"><b>Équipement sélectionné</b></div>${sel2}</section><section class="c2box"><div class="c2h"><b>Restrictions globales</b></div>${glob}${costSel?`<div class="c2cost"><span>Coût des options</span><b>+${costSel} pts</b></div>`:""}</section><div class="c2val ${ok?(M.reliable?"ok":"part"):"bad"}"><b>${ok?(M.reliable?"✔ Équipement valide":"Aucune erreur — vérification partielle"):"Équipement à corriger"}</b></div><button type="button" class="cdok" data-bld="figback" ${ok?"":"disabled"}>CONFIRMER L'ÉQUIPEMENT</button></aside></div></div>`;
 try{h+=fxBlockHtml(FX)}catch(_){}
 return h}
/* ----- fenêtre « image de l'arme » : aperçu, validation, remplacement, suppression ----- */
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

function imgModal(id,name){document.getElementById("cdim")&&document.getElementById("cdim").remove();
 const ov=document.createElement("div");ov.id="cdim";ov.className="ov na";let pend=null,pendAuto=false,orig="",auto="";
 const q="https://www.google.com/search?tbm=isch&q="+encodeURIComponent(name+" Warhammer 40000");
 const draw=()=>{const inf=imgInfo(id),cur=pend||inf.u,d=inf.at?new Date(inf.at).toLocaleDateString("fr-FR"):"";
  ov.innerHTML=`<div class="pn dlgp na cdpn"><h3 style="margin:0 0 6px">Image de « ${E(name)} »</h3><div class="cdprev">${cur?`<img src="${cur}" alt="">`:`<span class="cdi ${inf.st==="proche"?"rep":"gen"}">${ico(inf.svg)}</span>`}</div>
  <div class="cdprov"><b>${pend?"Nouvelle image (aperçu)":E(STL[inf.st])}</b><br>${pend?(pendAuto?"Fond uni et taille ajustés automatiquement. À valider pour l'enregistrer.":"À valider pour l'enregistrer."):`${E(inf.lab)}<br>Source : ${E(inf.src)}${d?" · "+d:""}${inf.lic?"<br>Licence : "+E(inf.lic):""}`}<br><small>Identifiant de l'arme : ${E(id)}</small></div>
  <p class="mu" style="font-size:12px;margin:8px 0">Une image importée reste prioritaire sur l'image automatique et n'est jamais remplacée sans ta confirmation. Utilise seulement une image dont tu as le droit de te servir.</p>
  <div class="cdbtn"><button type="button" class="b p" data-a="pick">📁 ${inf.st==="perso"?"Remplacer par une image du téléphone":"Importer une image du téléphone"}</button><a class="b" download="fond-armes-hammer.png" href="${AIMG.fond}" style="text-align:center;text-decoration:none">⬇ Télécharger le fond des armes</a><a class="b" href="${q}" target="_blank" rel="noopener noreferrer" style="text-align:center;text-decoration:none">🔎 Rechercher une autre illustration</a>${pend&&pendAuto?`<button type="button" class="b" data-a="orig">↩ Garder l'image telle quelle</button>`:""}${pend&&!pendAuto&&auto&&auto!==pend?`<button type="button" class="b" data-a="auto2">✨ Ajuster fond et taille</button>`:""}${pend?`<button type="button" class="b p" data-a="ok">✔ Valider cette image</button>`:""}${!pend&&inf.st==="perso"?`<button type="button" class="b" data-a="auto">↩ Rétablir l'association automatique</button><button type="button" class="b x" data-a="del">🗑 Supprimer mon image</button>`:""}<button type="button" class="b" data-a="no">Fermer</button></div></div>`};
 draw();document.body.appendChild(ov);
 const hasOwn=()=>{const u=IMG.get(id);return !!u};
 ov.addEventListener("click",async ev=>{if(ev.target===ov){ov.remove();return}const b=ev.target.closest("[data-a]");if(!b)return;const a=b.dataset.a;
  if(a==="no"){ov.remove();return}
  if(a==="auto"||a==="del"){if(!confirm(a==="auto"?"Rétablir l'image automatique ? Ton image personnelle sera supprimée de ce téléphone.":"Supprimer ton image personnelle de cette arme ?"))return;await idel(id);ov.remove();try{render()}catch(_){}return}
  if(a==="orig"){pend=orig;pendAuto=false;draw();return}
  if(a==="auto2"){pend=auto;pendAuto=true;draw();return}
  if(a==="ok"){if(hasOwn()&&!confirm("Remplacer ton image personnelle actuelle par la nouvelle ?"))return;await iput(id,pend);ov.remove();try{toast("Image enregistrée")}catch(_){}try{render()}catch(_){}return}
  if(a==="pick"){const inp=document.createElement("input");inp.type="file";inp.accept="image/*";inp.onchange=()=>{const fl=inp.files&&inp.files[0];if(!fl)return;const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>{const M=360,s=Math.min(1,M/Math.max(im.width,im.height)),cv=document.createElement("canvas");cv.width=Math.max(1,Math.round(im.width*s));cv.height=Math.max(1,Math.round(im.height*s));cv.getContext("2d").drawImage(im,0,0,cv.width,cv.height);let u="",nm=null,u0="";try{u0=cv.toDataURL("image/webp",.85);if(!/^data:image\/webp/.test(u0))u0=cv.toDataURL("image/jpeg",.85)}catch(_){u0=rd.result}try{nm=cdkNorm(im)}catch(_){nm=null}if(nm){try{u=nm.toDataURL("image/png")}catch(_){u=""}}if(!u)u=u0;orig=u0;auto=u;pendAuto=!!nm&&u!==u0;pend=u;draw()};im.onerror=()=>{try{toast("Image illisible")}catch(_){}};im.src=rd.result};rd.readAsDataURL(fl)};inp.click()}})}
/* ----- actions (appelées par le gestionnaire de clics existant) : true = traité ici ----- */
function act(a,b,c){
 if(a==="fig"||a==="fignav"||a==="figback"||a==="figo"||a==="figbase"||a==="figall"){BLD.cdr=null;BLD.c2o=null;return false}
 if(a==="cdr"){const k=b.dataset.k,was=BLD.cdr===k;BLD.cdr=was?null:k;const root=b.closest(".cdk");if(root){root.querySelectorAll(".cdd").forEach(s=>{const o=!was&&s.dataset.cd===k;s.classList.toggle("open",o);const h=s.querySelector(".cdh");h&&h.setAttribute("aria-expanded",o)});if(!was){const s=root.querySelector('.cdd[data-cd="'+k+'"]');try{setTimeout(()=>s&&s.scrollIntoView({block:"nearest",behavior:"smooth"}),180)}catch(_){}}}return true}
 if(a==="c2o"){const i=b.dataset.i,was=BLD.c2o===i;BLD.c2o=was?null:i;const root=b.closest(".c2list");if(root){root.querySelectorAll(".c2r").forEach(r=>{const o=!was&&r.dataset.i===i;r.classList.toggle("open",o);const h=r.querySelector(".c2rh");h&&h.setAttribute("aria-expanded",o)})}return true}
 if(a==="c2f"){BLD.c2f=b.dataset.f;const root=b.closest(".c2cat");if(root){root.querySelectorAll(".c2f").forEach(x=>x.classList.toggle("on",x===b));c2apply(root)}return true}
 if(a==="cmode"){try{localStorage.setItem(MK,on()?"list":"cards")}catch(_){}render();return true}
 if(a==="cimg"){imgModal(b.dataset.w,b.dataset.n||"");return true}
 return false}
function c2apply(root){const q=(BLD.c2q||"").trim().toLowerCase(),f=BLD.c2f||"all";root.querySelectorAll(".c2r").forEach(r=>{const k=r.dataset.k,okf=f==="all"||(f==="r"?(k==="r"||k==="s"):k===f),okq=!q||r.dataset.t.indexOf(q)>=0;r.style.display=okf&&okq?"":"none"})}
try{document.addEventListener("input",e=>{const t=e.target;if(t&&t.classList&&t.classList.contains("c2q")){BLD.c2q=t.value;c2apply(t.closest(".c2cat"))}})}catch(_){}

/* ===== L'Administratum : catalogue des armes et équipements (nom, catégorie, image) ===== */
let WCAT=null;const WS={q:"",f:"all"};
function wcatBuild(){const m=new Map(),wr=new Set(),wm=new Set();
 const add=(n,k,u)=>{if(String(n).replace(/[^A-Za-zÀ-ÿ0-9]/g,"").length<3)return;const id=wid(n);let o=m.get(id);if(!o){o={id,en:n,k:{},u:new Set()};m.set(id,o)}o.k[k]=1;if(u)o.u.add(u.id)};
 (D.units||[]).forEach(u=>{(u.rw||[]).forEach(w=>{const n=String(w.n||"").replace(/^➤\s*/,"").trim();if(n){add(n,"r",u);wr.add(lckBase(n))}});(u.mw||[]).forEach(w=>{const n=String(w.n||"").replace(/^➤\s*/,"").trim();if(n){add(n,"m",u);wm.add(lckBase(n))}})});
 (D.units||[]).forEach(u=>{let M;try{M=EQE.model(u)}catch(_){return}if(!M||!M.usable)return;(M.rules||[]).forEach(r=>{[].concat((r.from||[]).map(n=>({n})),...(r.alts||[])).forEach(x=>{const n=x&&x.n;if(!n)return;const id=wid(n);let st=null;try{st=stat({lib:u},[{n}])}catch(_){}add(n,st?(st.m?"m":"r"):"o",u);const o2=m.get(id);if(o2&&!o2.pref){o2.pref=1;o2.en=n}})})});
 return m}
const wdef=o=>o.k.m&&!o.k.r?"m":(o.k.r?"r":(o.k.m?"m":"o"));
const wkind=o=>{try{return (cx().wc||{})[o.id]||wdef(o)}catch(_){return wdef(o)}};
const WKL={r:"Distance",m:"Mêlée",o:"Équipement"};
function admList(){if(!WCAT)WCAT=wcatBuild();const q=nk(WS.q||"");let l=[...WCAT.values()].map(o=>({o,t:EQE.itemTxt(o.en).replace(/^➤\s*/,""),k:wkind(o)})).filter(x=>(WS.f==="all"||x.k===WS.f)&&(!q||nk(x.t).includes(q)||nk(x.o.en).includes(q)));
 l.sort((a,b)=>a.t.localeCompare(b.t,"fr"));const tot=l.length;l=l.slice(0,150);
 return(l.map(x=>{const i=imgInfo(x.o.id);return`<button type="button" class="wal-r" data-cx="waopen" data-id="${E(x.o.id)}"><span class="wal-i">${pictoOf(x.o.id,"box")}</span><span class="wal-n"><b>${E(x.t)}</b><small>${E(x.o.en)} · ${x.o.u.size} fiche${x.o.u.size>1?"s":""}</small></span><span class="wal-k ${x.k}">${WKL[x.k]}</span><span class="wal-e">✎</span></button>`}).join("")||'<p class="mu">Aucun résultat.</p>')+(tot>150?`<p class="mu">${tot-150} autres : précise la recherche.</p>`:"")}
function admHtml(){iload();if(!WCAT)WCAT=wcatBuild();const chip=(k,t)=>`<button type="button" class="b ${WS.f===k?"on":""}" data-cx="waf" data-k="${k}">${t}</button>`;
 return`<h3 style="margin:10px 0 6px">Armes et équipements (${WCAT.size})</h3><p class="bib-meta">Corrige le nom, choisis la catégorie (distance, mêlée ou équipement) et ajoute une image. Le changement apparaît tout de suite dans le catalogue d'armes et dans les fiches.</p><div class="card"><input class="wal-q" data-cx-q="wa" type="search" placeholder="Rechercher une arme ou un équipement…" value="${E(WS.q)}"><div class="cxch" style="margin-top:8px">${chip("all","Toutes")}${chip("r","Distance")}${chip("m","Mêlée")}${chip("o","Équipement")}</div></div><a class="b" download="fond-armes-hammer.png" href="${AIMG.fond}" style="display:block;text-align:center;text-decoration:none;margin:8px 0">⬇ Télécharger le fond des armes (uni #16181b, 1024 × 1024)</a><div id="wal">${admList()}</div>`}
function admOpen(id){if(!WCAT)WCAT=wcatBuild();const o=WCAT.get(id);if(!o)return;document.getElementById("wam")&&document.getElementById("wam").remove();const k=wkind(o),i=imgInfo(id);
 const ov=document.createElement("div");ov.id="wam";ov.className="ov na";ov.innerHTML=`<div class="pn dlgp na cdpn"><h3 style="margin:0 0 8px">${E(EQE.itemTxt(o.en))}</h3><div class="cdprev" style="min-height:90px">${i.u?`<img src="${i.u}" alt="">`:`<span class="cdi gen" style="width:140px;height:70px">${ico(i.svg||"box")}</span>`}</div>
 <label class="cxl">Nom affiché<input data-f="n" value="${E(EQE.itemTxt(o.en))}" autocomplete="off"></label><div class="bib-meta">Nom d'origine : ${E(o.en)}</div>
 <div class="wam-k">${["r","m","o"].map(c=>`<label class="${k===c?"on":""}"><input type="radio" name="wk" value="${c}" ${k===c?"checked":""}>${WKL[c]}</label>`).join("")}</div>
 <div class="cdbtn" style="margin-top:10px"><button type="button" class="b" data-cx="waimg" data-id="${E(id)}">🖼 Image…</button><button type="button" class="b p" data-cx="wasave" data-id="${E(id)}">Enregistrer</button><button type="button" class="b" data-cx="waclose">Annuler</button></div></div>`;
 document.body.appendChild(ov)}
function admAct(a,b){if(a==="waf"){WS.f=b.dataset.k;return true}
 if(a==="waopen"){admOpen(b.dataset.id);return true}
 if(a==="waclose"){const m=document.getElementById("wam");m&&m.remove();return true}
 if(a==="waimg"){imgModal(b.dataset.id,(WCAT&&WCAT.get(b.dataset.id)?EQE.itemTxt(WCAT.get(b.dataset.id).en):""));return true}
 if(a==="wasave"){const id=b.dataset.id,o=WCAT&&WCAT.get(id),m=document.getElementById("wam");if(!o||!m)return true;
  const nm=(m.querySelector("[data-f=n]").value||"").trim(),k=(m.querySelector("input[name=wk]:checked")||{}).value||wkind(o);let msg=[];
  if(nm&&nk(nm)!==nk(EQE.itemTxt(o.en))){cxSetTr(o.en,nm,"Nom de l'arme « "+o.en+" »");msg.push("nom")}
  if(k!==wkind(o)){cxEdit("Catégorie de « "+o.en+" »",{wid:id},[["cx","wc",id]],()=>{cx().wc[id]=k});msg.push("catégorie")}
  m.remove();try{CXS.msg="✓ Enregistré"+(msg.length?" ("+msg.join(", ")+")":"")+" : visible tout de suite dans le catalogue d'armes et les fiches."}catch(_){}
  try{EQE.reset()}catch(_){}return true}
 return false}
try{document.addEventListener("input",e=>{const t=e.target;if(t&&t.dataset&&t.dataset.cxQ==="wa"){WS.q=t.value;const l=document.getElementById("wal");if(l)l.innerHTML=admList()}})}catch(_){}
/* vignette d'image à côté du nom de l'arme dans les tableaux d'armes des fiches */
function wzEnrich(){try{document.querySelectorAll("td.wzn:not([data-wi])").forEach(td=>{td.dataset.wi="1";const c=td.cloneNode(true);c.querySelectorAll(".wti,.wzim").forEach(x=>x.remove());const n=c.textContent.trim();if(!n)return;const i=imgInfo(wid(n));if(i&&i.u){const s=document.createElement("span");s.className="wzim";s.innerHTML='<img alt="" src="'+i.u+'">';td.insertBefore(s,td.firstChild)}})}catch(_){}}
try{let tm=0;new MutationObserver(()=>{if(tm)return;tm=requestAnimationFrame(()=>{tm=0;wzEnrich()})}).observe(document.documentElement,{childList:true,subtree:true})}catch(_){}
/* bouton pour revenir aux cartes depuis la liste */
function toggleHtml(){return""}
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
.cdi-w{display:block;height:44px;margin:0 0 4px}.cdi{display:flex;align-items:center;justify-content:center;width:100%;height:44px;color:#8d9b93;overflow:hidden;border-radius:8px}.cdc.on .cdi{color:#C89B3C}.cdi.rep{color:#b7c4bc;position:relative}.cdc.on .cdi.rep{color:#C89B3C}.cdst{position:absolute;left:4px;bottom:1px;font-style:normal;font-size:10px;color:#8d9b93}.cdprov{font-size:12.5px;line-height:1.4;margin-top:8px;padding:8px 10px;border-left:3px solid #C89B3C;background:#0b0f0d;border-radius:8px;overflow-wrap:anywhere}.cdi svg{width:100%;height:100%}.cdi img{max-width:100%;max-height:100%;object-fit:contain}
.cdn{font-size:12.5px;letter-spacing:.04em;text-transform:uppercase;line-height:1.2;overflow-wrap:anywhere}.cds{font-size:11px;color:#8d9b93;line-height:1.25;overflow-wrap:anywhere;min-height:13px}
.cdr{display:flex;flex-direction:column;border-top:1px solid #2b3631;margin-top:3px;padding-top:3px}.cdr i{font-style:normal;font-size:9px;letter-spacing:.1em;color:#8d9b93}.cdr b{font-size:16px}.cdf{font-size:10.5px;color:#8d9b93;overflow-wrap:anywhere}.cdp{font-size:11px;color:#F1CC67;font-weight:700}
.cdt{margin-top:4px;font-size:11px;font-weight:800;letter-spacing:.07em;color:#e8efe9}.cdt.eq{display:inline-block;align-self:flex-start;border:1px solid #2f7a52;background:#10261b;color:#7ee2a4;border-radius:12px;padding:2px 9px}.cdt.inc{color:#9fb0a6}.cdt.no{color:#e58a8a}
.cdc-im{position:absolute;top:5px;right:5px;width:28px;height:28px;border-radius:50%;border:1px solid #2b3631;background:rgba(7,10,9,.8);color:#e8efe9;font-size:13px;padding:0;cursor:pointer;line-height:1}
.cdw{display:block;color:#e58a8a;font-size:11px;line-height:1.25;padding:3px 4px 0;overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}
.cdall{margin-top:4px;align-self:flex-start;background:none;border:1px solid #2b3631;color:#C89B3C;border-radius:10px;font:inherit;font-size:11px;padding:3px 9px;cursor:pointer}
.cdsum{border:1px solid #2b3631;border-radius:14px;background:#10161a;padding:10px 12px;margin-top:10px}.cdsh{font-size:11px;letter-spacing:.1em;color:#C89B3C;font-weight:800;margin-bottom:6px}.cdsl{display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid #1f2924;font-size:14px}.cdsl b{color:#7ee2a4;white-space:nowrap}
.cdsv{margin:8px 0;font-size:13px}.cdsv span{display:block;color:#9fb0a6;margin-top:2px}.cdsv.ok b{color:#7ee2a4}.cdsv.part b{color:#e6c46a}.cdsv.bad b{color:#ff9c9c}.cdsv.bad span{color:#ffb3b3}
.cdok{display:block;width:100%;min-height:48px;border:0;border-radius:12px;background:#C89B3C;color:#1b1405;font:inherit;font-weight:800;letter-spacing:.07em;font-size:14px;cursor:pointer}.cdok[disabled]{background:#2b3631;color:#7d8a83;cursor:not-allowed}
.cdnone{color:#8d9b93;font-size:13px;margin:6px 2px}.cdpn{background:#10161a;color:#e8efe9}.cdprev{background-image:var(--fda);background-size:cover;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:140px;background-color:#16181b;border-radius:12px;padding:8px}.cdprev img{max-width:100%;max-height:220px;object-fit:contain}.cdprev .cdi{width:140px;height:70px}.cdbtn{display:grid;gap:8px}
.wal-q{width:100%;box-sizing:border-box;font-size:15px}.wal-r{display:flex;align-items:center;gap:10px;width:100%;min-height:54px;padding:6px 8px;margin:4px 0;border:1px solid var(--bd,#2b3631);border-radius:12px;background:var(--card,#10161a);color:inherit;font:inherit;text-align:left;cursor:pointer}
.wal-i{flex:none;width:64px;height:34px;display:flex;align-items:center;justify-content:center;border-radius:8px;background:#161d19;overflow:hidden}.wal-i .cdi{width:100%;height:100%;background:none}.wal-i .cdi img{width:100%;height:100%;object-fit:contain}
.wal-n{flex:1;min-width:0;display:flex;flex-direction:column}.wal-n b{font-size:14px}.wal-n small{font-size:11px;opacity:.7;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wal-k{flex:none;font-size:11px;font-weight:700;border-radius:8px;padding:2px 8px;background:#2b3631;color:#e8efe9}.wal-k.r{background:#4a1f1f}.wal-k.m{background:#1f3350}.wal-k.o{background:#3a3315}.wal-e{opacity:.6}
.wam-k{display:flex;gap:6px;margin-top:10px}.wam-k label{font-size:12px!important;flex:1;display:flex;align-items:center;justify-content:center;gap:6px;border:1px solid #2b3631;border-radius:10px;padding:10px 4px;font-size:13px;margin:0;color:#e8efe9;cursor:pointer}.wam-k label.on{border-color:#C89B3C;background:#2a210d}
.wzim{display:inline-block;width:38px;height:20px;vertical-align:middle;margin-right:5px}.wzim img{width:100%;height:100%;object-fit:contain;display:block}

/* écran « catalogue des armes » (d'après la maquette) */
.cdk2 .c2grid{display:grid;gap:12px}@media(min-width:900px){.cdk2 .c2grid{grid-template-columns:1.6fr 1fr;align-items:start}}
.c2cat,.c2box{border:1px solid #2b3631;border-radius:14px;background:#10161a;padding:10px}.c2box{margin-bottom:10px}
.c2h{display:flex;align-items:baseline;gap:8px;margin:0 0 8px}.c2h b{font-size:16px;color:#F1CC67}.c2h small{color:#8d9b93;font-size:12px}
.c2q{width:100%;box-sizing:border-box;background:#0b0f0d;border:1px solid #2b3631;border-radius:10px;color:#e8efe9;padding:10px 12px;font:inherit;font-size:15px;margin:0 0 8px}
.c2fl{display:flex;gap:6px;overflow-x:auto;margin:0 0 8px}.c2f{flex:1;white-space:nowrap;border:1px solid #2b3631;background:#161d19;color:#e8efe9;border-radius:10px;padding:8px 10px;font:inherit;font-size:13px;cursor:pointer;min-height:40px}.c2f.on{border-color:#C89B3C;background:#2a210d;color:#F1CC67;font-weight:700}
.c2list{display:flex;flex-direction:column;gap:6px}
.c2r{border:1px solid #2b3631;border-radius:12px;background:#161d19;overflow:hidden}.c2r.on{border:1.5px solid #C89B3C}.c2r.off .c2rh{opacity:.5}.c2r.open{border-color:#C89B3C;background:#1b1a13}
.c2rh{display:flex;align-items:center;gap:10px;width:100%;min-height:58px;padding:6px 10px;background:none;border:0;color:#e8efe9;font:inherit;text-align:left;cursor:pointer;touch-action:manipulation}
.c2im{background-image:var(--fda);background-size:cover;flex:none;width:78px;height:40px;display:flex;align-items:center;justify-content:center;border-radius:8px;overflow:hidden;background-color:#16181b}.c2im .cdi{width:100%;height:100%;background:none;border-radius:0}.c2im .cdi img{width:100%;height:100%;object-fit:contain}.c2im.s{width:56px;height:30px}
.c2nm{flex:1;min-width:0;display:flex;flex-direction:column}.c2nm b{font-size:15px;line-height:1.2}.c2nm small{font-size:12px;color:#9fb0a6}
.c2s{flex:none;width:26px;text-align:center;font-weight:800;color:#8d9b93}.c2s.eq,.c2s.back{color:#7ee2a4;font-size:20px}.c2s.lock{font-size:14px}.c2s.add{color:#C89B3C;font-size:20px}
.c2ch{color:#9fb0a6;transition:transform .2s}.c2r.open .c2ch{transform:rotate(180deg)}
.c2bd{display:grid;grid-template-rows:0fr;transition:grid-template-rows .25s}.c2r.open .c2bd{grid-template-rows:1fr}.c2bi{min-height:0;overflow:hidden;padding:0 12px}.c2r.open .c2bi{padding:0 12px 12px}
.c2st{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin:4px 0 8px}.c2st span{background:#0b0f0d;border-radius:8px;padding:4px 0;text-align:center}.c2st i{display:block;font-style:normal;font-size:10px;color:#8d9b93;letter-spacing:.06em}.c2st b{font-size:16px}
.c2ln{margin:4px 0;font-size:13px}.c2mu{color:#8d9b93}
.c2rls{margin:8px 0 6px;font-size:13px}.c2rl{padding:3px 0 3px 22px;position:relative;font-size:13px;line-height:1.3}.c2rl::before{content:"✔";position:absolute;left:2px;color:#7ee2a4}.c2rl.no{color:#ffb3b3}.c2rl.no::before{content:"✖";color:#ff7d7d}.c2rl.warn{color:#e6c46a}.c2rl.warn::before{content:"!";color:#e6c46a}
.c2ac{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.c2go{flex:1;min-height:44px;border:0;border-radius:10px;background:#C89B3C;color:#1b1405;font:inherit;font-weight:800;cursor:pointer}.c2go.alt{background:#2b3631;color:#e8efe9}
.c2all,.c2img{flex:1 1 100%;min-height:38px;border:1px solid #2b3631;border-radius:10px;background:none;color:#C89B3C;font:inherit;font-size:13px;cursor:pointer}
.c2sl{display:flex;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid #1f2924}.c2sl b{flex:1;font-size:15px}.c2sl em{font-style:normal;font-weight:800;color:#F1CC67}
.c2cost{display:flex;justify-content:space-between;margin-top:8px;padding-top:8px;border-top:1px solid #2b3631}.c2cost b{color:#F1CC67}
.c2val{border:1.5px solid #2f7a52;background:#10261b;color:#7ee2a4;border-radius:12px;text-align:center;padding:12px;margin:0 0 10px;font-size:16px}.c2val.bad{border-color:#a33;background:#2a1010;color:#ff9c9c}.c2val.part{border-color:#8a6d1f;background:#2a210d;color:#e6c46a}
`;
const st=document.createElement("style");st.id="cdk-css";st.textContent=css;(document.head||document.documentElement).appendChild(st);
try{if(AIMG.fond)document.documentElement.style.setProperty("--fda","url("+AIMG.fond+")")}catch(_){}
return{on,html,act,toggleHtml,wid,imgs:IMG,stat,drawerOf,iload,iput,idel,famOf,imgInfo,FAM,admHtml,admAct,admOpen,imgModal,wcatBuild}})();
try{window.CDK=CDK}catch(_){}
