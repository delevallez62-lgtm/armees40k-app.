/* ===== L'Administratum : correction des options d'équipement =====
   Associations « nom lu dans le texte de la fiche » → « arme existante de la fiche » et restrictions entre armes.
   Source de vérité unique : LB().cx.eq[<groupe de fiches identiques>] (même sauvegarde, même historique que le reste de L'Administratum).
   Le moteur EQE (equip.js) lit ces corrections à chaque calcul : configurateur, modification d'unité, listes, validateur…
   Rien n'est inventé ni modifié automatiquement : le texte officiel, les profils, les points et les armes restent intacts. */
const EQR={inc:"Incompatible avec",req:"Obligatoirement avec",rep:"Remplace",exc:"Choix exclusif",cnd:"Conditionnel",qty:"Quantité minimale / maximale"};
const EQRH={inc:"Les deux armes ne peuvent pas être portées par la même figurine.",req:"Si la première arme est portée, les autres doivent l'être aussi.",rep:"La première arme prend la place des autres : elle ne s'ajoute pas.",exc:"Parmi ces armes, une seule peut être portée par une figurine.",cnd:"La première arme n'est possible que si une condition d'équipement est remplie.",qty:"Nombre minimal et maximal d'exemplaires dans l'unité."};
const eqHash=s=>{let a=5381,b=52711;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=((a<<5)+a+c)|0;b=((b<<5)^b)+c|0}return (a>>>0).toString(36)+(b>>>0).toString(36)};
const EQGM=new WeakMap();
/* groupe de fiches identiques : même équipement de base et mêmes options (texte officiel) → mêmes corrections partout */
function eqGid(u){if(!u)return"";let g=EQGM.get(u);if(g)return g;const w=u.wp||{};g="q"+eqHash(nk(String(w.loadout||""))+"|"+(w.opt||[]).map(x=>nk(String(x||""))).join("|"));EQGM.set(u,g);return g}
function eqTwins(u){const g=eqGid(u);return D.units.filter(x=>x!==u&&x.wp&&((x.wp.opt||[]).length||x.wp.loadout)&&eqGid(x)===g)}
const eqHas=u=>!!(u&&u.wp&&((u.wp.opt||[]).length||u.wp.loadout));
function eqData(u){const e=cx().eq;return(e&&e[eqGid(u)])||null}
/* armes existantes de la fiche : une entrée par équipement (profils d'une même arme regroupés) ; identifiant unique = « e| » + nom normalisé */
function eqWeapons(u){const m=new Map();[["rw","t"],["mw","m"]].forEach(([f,k])=>(u[f]||[]).forEach(w=>{const raw=cxWn(w),base=wgk(raw),key=nk(base);if(!key)return;let e=m.get(key);if(!e){e={id:"e|"+key,name:base,ws:[],kinds:new Set()};m.set(key,e)}e.ws.push({k,n:raw,key:cxWk(w,k)});e.kinds.add(k)}));return[...m.values()]}
const eqDisp=n=>{try{return tName(n).t||n}catch(_){return n}};
const eqKind=e=>e.kinds.size===2?"🎯⚔":e.kinds.has("m")?"⚔":"🎯";
/* fournisseur du moteur d'équipement : appelé par EQE.model pour chaque fiche */
const EQC=new Map();
function eqAdm(lib){if(!lib)return null;const e=(LB().cx||{}).eq;if(!e)return null;const d=e[eqGid(lib)];if(!d)return null;
 const ent=eqWeapons(lib),s=JSON.stringify(d),ws=ent.map(x=>x.id+x.name).join(","),hit=EQC.get(lib.id);if(hit&&hit.s===s&&hit.w===ws)return hit.adm;
 const by=new Map(ent.map(x=>[x.id,x])),assoc=new Map(),assoc2=new Map(),known=new Set(),st=n=>nk(String(n||"").replace(/^(?:up to\s+)?\d+\s*[x×]?\s*/i,"").replace(/^(?:an?|one|the)\s+/i,""));
 Object.keys(d.assoc||{}).forEach(k=>{const a=d.assoc[k];if(!a)return;try{known.add(lckBase(a.n||k))}catch(_){}if(a.w){const x=by.get(a.w);if(x){assoc.set(k,x.name);const s2=st(a.n||k);if(s2&&!assoc2.has(s2))assoc2.set(s2,x.name)}}});
 Object.keys(d.names||{}).forEach(k=>{const x=d.names[k];if(x&&x.n){try{known.add(lckBase(x.n))}catch(_){}}});
 const rel=[];(d.rel||[]).forEach(r=>{const nm=id=>{const x=by.get(id);return x?x.name:null},A=(r.a||[]).map(nm),B=(r.b||[]).map(nm);if(A.some(x=>!x)||B.some(x=>!x))return;
  const cds=[];let bad=false;(r.conds||[]).forEach(c=>{if(c.t==="size"){cds.push({t:"size",op:c.op==="<="?"<=":">=",n:+c.n})}else{const x=nm(c.w);if(!x)bad=true;else cds.push({t:"w",has:!!c.has,w:c.w,cn:x})}});if(bad)return;
  const o={id:r.id,t:r.t,a:A,b:B,ak:A.map(x=>lckBase(x)),bk:B.map(x=>lckBase(x)),any:!!r.any,conds:cds,min:r.min==null||r.min===""?null:+r.min,max:r.max==null||r.max===""?null:+r.max,per:r.per?+r.per:null};
  if(r.t==="exc"){o.g=[...A,...B];o.gk=o.g.map(x=>lckBase(x))}rel.push(o)});
 const adm={gid:eqGid(lib),sig:eqHash(s+"|"+ws),canon:n=>{const k=nk(n);if(assoc.has(k))return assoc.get(k);const s2=st(n);return s2&&assoc2.has(s2)?assoc2.get(s2):null},known,rel,names:d.names||{}};EQC.set(lib.id,{s,w:ws,adm});return adm}
/* contrôle par totaux (listes importées sans équipement figurine par figurine) : quantités ; les autres relations seulement pour une figurine seule */
function eqTotalsCheck(lib,size,g,out,nm){try{const M=EQE.model(lib),rel=(M&&M.adm&&M.adm.rel)||[];if(!rel.length)return;
 const items=Object.keys(g).map(k=>({n:g[k].name,q:g[k].n})),use=size===1?rel:rel.filter(r=>r.t==="qty"),errs=[];EQE.rel({adm:{rel:use}},size,[items],errs);
 errs.forEach(e=>out.push({lv:"bad",u:nm,t:e.msg,d:"Restriction ajoutée dans L'Administratum"}));
 if(size>1&&rel.some(r=>r.t!=="qty"))out.push({lv:"info",u:nm,t:"Restrictions personnalisées vérifiables seulement avec l'équipement figurine par figurine"})}catch(_){}}
/* ----- analyse d'une fiche : noms lus, état d'association, problèmes ----- */
const eqTok=s=>nk(String(s||"").replace(/^➤\s*/,"").replace(/\(.*?\)/g,"")).split(" ").map(w=>w.length>3&&/[sx]$/.test(w)?w.slice(0,-1):w).filter(w=>w&&!/^(?:de|du|des|la|le|les|d|l|a|au|aux|et|the|of|and|or|with|weapon|weapons)$/.test(w));
function eqCands(name,ent){const A=eqTok(name);if(!A.length)return[];return ent.map(e=>{const B=eqTok(e.name);if(!B.length)return null;const as=new Set(A),bs=new Set(B);let i=0;as.forEach(x=>{if(bs.has(x))i++});const sc=i/Math.min(as.size,bs.size)*0.7+i/Math.max(as.size,bs.size)*0.3;return i?{e,sc}:null}).filter(Boolean).sort((x,y)=>y.sc-x.sc)}
function eqStatus(u,x,d,ent){const a=(d.assoc||{})[x.key];
 if(a){if(a.none)return{st:"nowpn"};const e=ent.find(z=>z.id===a.w);return e?{st:"assoc",e}:{st:"missing",id:a.w}}
 const ex=ent.find(z=>{try{return lckBase(z.name)===lckBase(x.n)}catch(_){return false}});if(ex)return{st:"auto",e:ex};
 try{const pw=((pcOf(u)||{}).wg)||[];if(pw.some(w=>lckBase(w.n)===lckBase(x.n)))return{st:"paid"}}catch(_){}
 try{if(eqfx({lib:u},x.n).length)return{st:"fx"}}catch(_){}
 const cs=eqCands(x.n,ent);let al=null;try{al=EQE.alias(x.n,ent.map(z=>z.name))}catch(_){}
 const top=cs[0];if(al){const e=ent.find(z=>z.name===al);if(e)return{st:"maybe",e,cands:cs}}
 if(top&&top.sc>=0.66&&(!cs[1]||cs[1].sc<top.sc))return{st:"maybe",e:top.e,cands:cs};
 return{st:"none",cands:cs}}
/* relations contradictoires ou qui visent une arme absente de la fiche */
function eqRelProblems(d,ent){const by=new Map(ent.map(e=>[e.id,e])),out=[],R=d.rel||[];
 R.forEach(r=>{const ids=[...(r.a||[]),...(r.b||[]),...(r.conds||[]).filter(c=>c.t==="w").map(c=>c.w)];[...new Set(ids)].forEach(id=>{if(!by.has(id))out.push({k:"dangling",rel:r.id,msg:"Une arme de cette restriction n'existe plus dans la fiche",id})});
  if(r.t==="qty"&&r.min!=null&&r.min!==""&&r.max!=null&&r.max!==""&&+r.min>+r.max)out.push({k:"contra",rel:r.id,msg:"le minimum est supérieur au maximum"});
  if((r.a||[]).some(x=>(r.b||[]).includes(x)))out.push({k:"contra",rel:r.id,msg:"la même arme apparaît des deux côtés"})});
 const pr=(a,b)=>a+"|"+b,inc=new Set(),req=new Set(),rep=new Set();
 R.forEach(r=>{(r.b||[]).forEach(b=>{(r.a||[]).forEach(a=>{if(r.t==="inc"){inc.add(pr(a,b));inc.add(pr(b,a))}else if(r.t==="req"&&!r.any)req.add(pr(a,b));else if(r.t==="rep")rep.add(pr(a,b))})})});
 const nm=id=>{const e=by.get(id);return e?eqDisp(e.name):id};
 req.forEach(k=>{if(inc.has(k)){const[a,b]=k.split("|");out.push({k:"contra",msg:"« "+nm(a)+" » est à la fois incompatible avec « "+nm(b)+" » et obligatoirement avec elle"})}});
 rep.forEach(k=>{const[a,b]=k.split("|");if(req.has(k))out.push({k:"contra",msg:"« "+nm(a)+" » remplace « "+nm(b)+" » mais exige aussi de la porter"});if(rep.has(pr(b,a))&&a<b)out.push({k:"contra",msg:"« "+nm(a)+" » et « "+nm(b)+" » se remplacent l'une l'autre"})});
 R.forEach(r=>{if(r.t==="exc"){const g=[...(r.a||[]),...(r.b||[])];g.forEach(a=>g.forEach(b=>{if(a!==b&&req.has(pr(a,b)))out.push({k:"contra",rel:r.id,msg:"choix exclusif entre « "+nm(a)+" » et « "+nm(b)+" » alors que l'une exige l'autre"})}))}
  if(r.t==="cnd"){(r.conds||[]).forEach(c=>{if(c.t==="w"&&c.has)(r.a||[]).forEach(a=>{if(inc.has(pr(a,c.w)))out.push({k:"contra",rel:r.id,msg:"« "+nm(a)+" » exige « "+nm(c.w)+" » alors qu'elles sont incompatibles"})})})}});
 const seen=new Set();return out.filter(x=>{const k=x.k+"|"+(x.rel||"")+"|"+x.msg;if(seen.has(k))return false;seen.add(k);return true})}
/* analyse complète d'une fiche pour L'Administratum */
function eqAnalyse(u){if(!eqHas(u))return null;const N=EQE.names(u);if(!N||!N.M)return null;const d=eqData(u)||{},ent=eqWeapons(u);
 const names=N.names.map(x=>Object.assign({},x,eqStatus(u,x,d,ent)));const P=[];
 names.forEach(x=>{if(x.st==="none")P.push({k:"none",name:x.n,key:x.key});else if(x.st==="maybe")P.push({k:"maybe",name:x.n,key:x.key});else if(x.st==="missing")P.push({k:"missing",name:x.n,key:x.key})});
 N.unread.forEach(x=>P.push({k:/^restriction/.test(x.msg)?"restr":"unread",idx:x.idx,msg:x.msg}));
 eqRelProblems(d,ent).forEach(x=>P.push(x));
 return{u,gid:eqGid(u),M:N.M,opts:N.opts,unread:N.unread,names,ent,d,P}}
/* analyse mise en cache par groupe de fiches (la liste des alertes ne recalcule que ce qui a changé) */
const EQIC=new Map();
function eqCached(u){const g=eqGid(u),k=g+"|"+JSON.stringify(eqData(u)||0)+"|"+eqWeapons(u).map(e=>e.id).join(",")+"|"+((D.man&&D.man.version)||"")+"|"+Object.keys((LB().tr)||{}).length+"|"+D.units.length,h=EQIC.get(g);if(h&&h.k===k)return h.A;const A=eqAnalyse(u);EQIC.set(g,{k,A});return A}
/* phrases lisibles */
function eqRelName(id,ent){const e=ent.find(z=>z.id===id);return e?eqDisp(e.name):"(arme absente)"}
function eqRelText(r,ent){const n=id=>"« "+eqRelName(id,ent)+" »",L=a=>(a||[]).map(n).join(", ");
 if(r.t==="inc")return n(r.a[0])+" ne peut pas être portée avec "+L(r.b);
 if(r.t==="req")return n(r.a[0])+" doit être portée avec "+(r.any?"au moins une de : ":"")+L(r.b);
 if(r.t==="rep")return n(r.a[0])+" remplace "+L(r.b)+" (elle ne s'ajoute pas)";
 if(r.t==="exc")return"Une seule arme parmi : "+L([...(r.a||[]),...(r.b||[])]);
 if(r.t==="cnd")return n(r.a[0])+" seulement "+(r.conds||[]).map(c=>c.t==="size"?"si l'unité compte "+(c.op==="<="?"au plus ":"au moins ")+c.n+" figurines":"si la figurine "+(c.has?"porte":"ne porte pas")+" "+n(c.w)).join(" et ");
 if(r.t==="qty"){const p=r.per?" pour chaque "+r.per+" figurines":" dans l'unité";return n(r.a[0])+" : "+(r.min!=null&&r.min!==""?"minimum "+r.min:"")+(r.min!=null&&r.min!==""&&r.max!=null&&r.max!==""?", ":"")+(r.max!=null&&r.max!==""?"maximum "+r.max:"")+p}
 return""}
/* ----- enregistrement (historique : valeur précédente, nouvelle valeur, fiche, date ; annulable) ----- */
function eqChanged(){try{WGM.clear();LKM.clear()}catch(_){}try{EQE.reset()}catch(_){}EQC.clear();CXI=null;SI=null;try{Object.keys(AM).forEach(k=>delete AM[k])}catch(_){}}
function eqSet(u,label,fn){const gid=eqGid(u),c=cx();let res;cxEdit(label,{unit:u.id,eq:gid},[["cx","eq",gid]],()=>{const d=c.eq[gid]=c.eq[gid]||{v:1,ids:[],assoc:{},names:{},rel:[]};d.assoc=d.assoc||{};d.names=d.names||{};d.rel=d.rel||[];if(!(d.ids||[]).includes(u.id))(d.ids=d.ids||[]).push(u.id);res=fn(d)});eqChanged();return res}
function eqAssoc(u,key,name,wid,none){const ent=eqWeapons(u),e=wid?ent.find(x=>x.id===wid):null;if(wid&&!e)return"Cette arme n'existe pas dans la fiche.";
 eqSet(u,none?"« "+name+" » : équipement sans profil":"Association « "+name+" » → « "+(e?e.name:"")+" »",d=>{d.assoc[key]={n:name,w:none?null:wid,none:!!none,at:Date.now()}});return""}
function eqUnassoc(u,key){const d=eqData(u),a=d&&d.assoc&&d.assoc[key];if(!a)return"";eqSet(u,"Association supprimée : « "+a.n+" »",d=>{delete d.assoc[key]});return""}
/* nom saisi à partir du texte : doit se trouver réellement dans la phrase choisie */
function eqAddName(u,frag,o){frag=String(frag||"").replace(/\s+/g," ").trim().replace(/^[\s,;:.()]+|[\s,;:.()]+$/g,"");if(!frag)return"Sélectionne un nom dans le texte.";
 const t=String(((u.wp||{}).opt||[])[o]||"").replace(/\*\*/g,"").replace(/\s+/g," ");if(!t||!t.toLowerCase().includes(frag.toLowerCase()))return"Ce nom ne figure pas dans la phrase choisie.";
 const key=nk(frag);if(!key)return"Nom invalide.";const N=EQE.names(u);if(N&&N.names.some(x=>x.key===key&&!x.man))return"Ce nom est déjà détecté dans le texte.";
 eqSet(u,"Nom ajouté depuis le texte : « "+frag+" »",d=>{d.names[key]={n:frag,o,at:Date.now()}});return""}
function eqDelName(u,key){const d=eqData(u);if(!d||!d.names||!d.names[key])return"";eqSet(u,"Nom retiré : « "+d.names[key].n+" »",d=>{delete d.names[key];delete d.assoc[key]});return""}
const eqRid=()=>"r"+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
function eqCheckRel(u,r){const ent=eqWeapons(u),ids=new Set(ent.map(x=>x.id)),A=(r.a||[]).filter(Boolean),B=(r.b||[]).filter(Boolean);
 if(!r.t||!EQR[r.t])return"Choisis le type de restriction.";if(!A.length)return"Choisis la première arme.";
 if([...A,...B].some(x=>!ids.has(x)))return"Une arme choisie n'existe pas dans la fiche.";
 if(A.some(x=>B.includes(x)))return"Une arme ne peut pas être dans les deux listes.";
 if(["inc","req","rep","exc"].includes(r.t)&&!B.length)return r.t==="exc"?"Choisis au moins une autre arme pour le choix exclusif.":"Choisis au moins une autre arme concernée.";
 if(r.t==="cnd"){const cs=r.conds||[];if(!cs.length)return"Ajoute au moins une condition.";for(const c of cs){if(c.t==="size"){if(!(+c.n>0))return"L'effectif de la condition doit être un nombre."}else if(!c.w||!ids.has(c.w))return"Choisis l'arme de chaque condition.";else if(c.w===A[0])return"Une condition ne peut pas viser l'arme elle-même."}}
 if(r.t==="qty"){const mn=r.min===""||r.min==null?null:+r.min,mx=r.max===""||r.max==null?null:+r.max;if(mn==null&&mx==null)return"Indique un minimum ou un maximum.";if((mn!=null&&!(mn>=0))||(mx!=null&&!(mx>=0)))return"Les quantités doivent être des nombres.";if(mn!=null&&mx!=null&&mn>mx)return"Le minimum ne peut pas dépasser le maximum.";if(r.per&&!(+r.per>0))return"Le nombre de figurines doit être un nombre."}
 const d=eqData(u);const same=((d&&d.rel)||[]).find(x=>x.id!==r.id&&x.t===r.t&&JSON.stringify([x.a||[],x.b||[],x.conds||[],!!x.any,x.min==null?null:x.min,x.max==null?null:x.max,x.per||null])===JSON.stringify([r.a||[],r.b||[],r.conds||[],!!r.any,r.min===""||r.min==null?null:+r.min,r.max===""||r.max==null?null:+r.max,r.per?+r.per:null]));if(same)return"Cette restriction existe déjà.";return""}
function eqSaveRel(u,r){const m=eqCheckRel(u,r);if(m)return m;const ent=eqWeapons(u);const rec={id:r.id||eqRid(),t:r.t,a:[r.a[0]],b:(r.b||[]).slice(),any:r.t==="req"?!!r.any:false,conds:r.t==="cnd"?(r.conds||[]).map(c=>c.t==="size"?{t:"size",op:c.op==="<="?"<=":">=",n:+c.n}:{t:"w",has:!!c.has,w:c.w}):[],min:r.t==="qty"&&r.min!==""&&r.min!=null?+r.min:null,max:r.t==="qty"&&r.max!==""&&r.max!=null?+r.max:null,per:r.t==="qty"&&r.per?+r.per:null,o:r.o==null||r.o===""?null:+r.o,note:String(r.note||"").trim(),at:Date.now()};
 eqSet(u,(r.id?"Restriction modifiée : ":"Restriction ajoutée : ")+eqRelText(rec,ent),d=>{const i=d.rel.findIndex(x=>x.id===rec.id);if(i>=0)d.rel[i]=rec;else d.rel.push(rec)});return""}
function eqDelRel(u,id){const d=eqData(u),r=d&&(d.rel||[]).find(x=>x.id===id);if(!r)return"";eqSet(u,"Restriction supprimée : "+eqRelText(r,eqWeapons(u)),d=>{d.rel=d.rel.filter(x=>x.id!==id)});return""}
/* bloc lisible pour les fiches (bibliothèque, configurateur) : ce que l'administrateur a corrigé */
function eqSummaryHtml(lib){try{const d=eqData(lib);if(!d||!(Object.keys(d.assoc||{}).length||(d.rel||[]).length))return"";const ent=eqWeapons(lib),as=Object.keys(d.assoc||{}).map(k=>d.assoc[k]).filter(a=>a&&a.w),rs=d.rel||[];
 return`<div class="bib-nw" style="margin-top:8px"><b>🛠 Équipement corrigé dans L'Administratum</b>${as.length?`<div class="bib-meta">Noms reliés : ${as.map(a=>E(eqDisp(a.n))+" → "+E(eqRelName(a.w,ent))).join(" · ")}</div>`:""}${rs.map(r=>`<div class="bib-meta">• ${E(eqRelText(r,ent))}</div>`).join("")}</div>`}catch(_){return""}}
/* outils de test */
window.EQADM={sz:u=>(sizesOf(u,1)[0]||{}).n,lb:lckBase,gid:eqGid,twins:eqTwins,weapons:eqWeapons,analyse:eqAnalyse,assoc:eqAssoc,unassoc:eqUnassoc,addName:eqAddName,delName:eqDelName,saveRel:eqSaveRel,delRel:eqDelRel,relText:eqRelText,data:eqData,problems:eqRelProblems,undo:u=>cxUndo(u),hist:()=>cx().hist};

/* ===== interface : Administratum → Recherche → fiche d'unité → Options d'équipement ===== */
function eqCss(){if(document.getElementById("eqcss"))return;const s=document.createElement("style");s.id="eqcss";s.textContent=`.eqt{white-space:pre-wrap;line-height:1.5;padding:6px 8px;border-left:3px solid #b8902f;background:#8881;border-radius:4px}.eqt.wo{line-height:2.1}.eqw{display:inline-block;padding:2px 5px;margin:1px;border:1px dashed #8888;border-radius:6px;cursor:pointer;min-height:28px}.eqw.on{background:#c9a227;color:#17120a;border-style:solid}
.eqo{border:1px solid #8884;border-radius:10px;padding:8px;margin:8px 0}.eqn{border:1px solid #8884;border-radius:10px;padding:8px;margin:6px 0}.eqn.ok{border-color:#55c46e88}.eqn.warn{border-color:#e0a030}.eqn.bad{border-color:#e05555}
.eqs{font-size:13px;margin:2px 0 4px}.eqs.ok{color:#55c46e}.eqs.warn{color:#e0a030}.eqs.bad{color:#e05555}.eqch{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.eqch .b{min-height:36px;padding:2px 10px;font-size:14px}.eqch .b.ok{border-color:#55c46e}.eqch .b.warn{border-color:#e0a030}.eqch .b.bad{border-color:#e05555}
.eqr{border:1px solid #b8902f88;border-radius:10px;padding:8px;margin:6px 0}.eqr.bad{border-color:#e05555}.eqf select,.eqf input[type=text],.eqf input[type=number]{width:100%;box-sizing:border-box;font-size:16px;margin-top:2px}.eqf .eqck{display:flex;align-items:center;gap:8px;min-height:40px}.eqf .eqck input{width:22px;height:22px;flex:none}.eqc{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px dotted #8884}.eqsm{min-height:36px!important;padding:2px 10px!important;font-size:14px!important}.eqsec{margin:14px 0 4px;font-weight:700;color:#e8c868}.eqgd{margin:6px 0;padding:8px;border-radius:8px;background:#55c46e18}`;document.head.appendChild(s)}
function eqSt(ed){return ed.eq=ed.eq||{pick:null,wo:null,sel:null,f:null,msg:"",nin:""}}
const eqPillT=(x,ent)=>{const dn=e=>E(eqDisp(e.name));return x.st==="assoc"?["ok","✓ Associé à « "+dn(x.e)+" »"]:x.st==="auto"?["ok","✓ Reconnu : « "+dn(x.e)+" »"]:x.st==="paid"?["ok","✓ Équipement payant connu"]:x.st==="fx"?["ok","✓ Équipement connu (sans profil d'arme)"]:x.st==="nowpn"?["ok","✓ Équipement sans profil (confirmé)"]:x.st==="maybe"?["warn","? Incertain : « "+dn(x.e)+" » proposée"]:x.st==="missing"?["bad","⚠ L'arme choisie n'existe plus dans la fiche"]:["bad","⚠ Non associé"]};
function eqOptText(u,i){return String(((u.wp||{}).opt||[])[i]||"")}
function eqTokens(raw){return raw.split(/(\s+)/).filter(x=>x!==""&&!/^\s+$/.test(x))}
function eqTextHtml(u,i,s){const raw=eqOptText(u,i).replace(/\*\*/g,"");if(s.wo!==i)return`<div class="eqt">${E(raw)}</div>`;let k=0;const sel=s.sel&&s.sel.o===i?s.sel:null;
 const html=raw.split(/(\s+)/).map(tok=>{if(!tok)return"";if(/^\s+$/.test(tok))return tok.indexOf("\n")>=0?"<br>":" ";const idx=k++,on=sel&&idx>=Math.min(sel.a,sel.b)&&idx<=Math.max(sel.a,sel.b);return`<span class="eqw${on?" on":""}" data-cx="eqw" data-i="${idx}">${E(tok)}</span>`}).join("");return`<div class="eqt wo">${html}</div>`}
function eqSelFrag(u,s){if(!s.sel)return"";const t=eqTokens(eqOptText(u,s.sel.o).replace(/\*\*/g,"")),a=Math.min(s.sel.a,s.sel.b),b=Math.max(s.sel.a,s.sel.b);return t.slice(a,b+1).join(" ").replace(/^[\s,;:.()]+|[\s,;:.()]+$/g,"")}
function eqNameCompact(u,x,A,s){const[cls,txt]=eqPillT(x,A.ent),fr=eqDisp(x.n);let pick="";if(s.pick===x.key)pick=eqNameRow(u,x,A,s,true);
 return`<div class="eqc"><span><b>${E(x.n)}</b>${fr&&fr!==x.n?` <small class="bib-meta">(${E(fr)})</small>`:""}<br><span class="eqs ${cls}">${txt}</span></span><button class="b eqsm" data-cx="eqpick" data-k="${E(x.key)}">Changer</button></div>${pick}`}
function eqNameRow(u,x,A,s,inner){const[cls,txt]=eqPillT(x,A.ent),fr=eqDisp(x.n),ctx=[...new Set(x.where.map(w=>w.t==="base"?"équipement de base":w.o!=null?"option "+(w.o+1):""))].filter(Boolean).join(" · "),dn=e=>E(eqDisp(e.name));
 let btn="";if(x.st==="none"||x.st==="missing")btn=`<button class="b p" data-cx="eqpick" data-k="${E(x.key)}">Associer une arme</button>`;
 else if(x.st==="maybe")btn=`<button class="b p" data-cx="eqas" data-k="${E(x.key)}" data-e="${E(x.e.id)}">Confirmer « ${dn(x.e)} »</button><button class="b" data-cx="eqpick" data-k="${E(x.key)}">Choisir une autre arme</button>`;
 else if(x.st==="assoc"||x.st==="nowpn")btn=`<button class="b" data-cx="eqpick" data-k="${E(x.key)}">Modifier l'association</button><button class="b" data-cx="equn" data-k="${E(x.key)}">Supprimer l'association</button>`;
 else btn=`<button class="b" data-cx="eqpick" data-k="${E(x.key)}">Choisir une autre arme</button>`;
 if(x.man)btn+=`<button class="b" data-cx="eqndel" data-k="${E(x.key)}">Retirer ce nom</button>`;
 let pick="";if(s.pick===x.key){const cs=(x.cands||eqCands(x.n,A.ent)).map(z=>z.e.id),ord=[...A.ent].sort((p,q)=>{const i=cs.indexOf(p.id),j=cs.indexOf(q.id);return(i<0?99:i)-(j<0?99:j)||p.name.localeCompare(q.name)});
  pick=`<div class="eqgd"><b>Choisis l'arme existante de la fiche :</b><div class="eqch">${ord.map(e=>`<button class="b" data-cx="eqas" data-k="${E(x.key)}" data-e="${E(e.id)}" title="Identifiant de l'arme : ${E(e.id)}">${eqKind(e)} ${E(eqDisp(e.name))}${e.ws.length>1?" <small>("+e.ws.length+" profils)</small>":""}${cs.includes(e.id)?" ★":""}</button>`).join("")||'<span class="bib-meta">Cette fiche n\'a aucune arme enregistrée.</span>'}</div><div class="cxbt"><button class="b" data-cx="eqnone" data-k="${E(x.key)}">Équipement sans profil (pas une arme de la fiche)</button><button class="b" data-cx="eqpickx">Annuler</button></div><p class="bib-meta">★ = proposition d'après le nom. Aucune arme n'est créée ni modifiée.</p></div>`}
 if(inner)return pick;
 return`<div class="eqn ${cls}"${s.pick===x.key?' id="eqpk"':""}><div><b>${E(x.n)}</b>${fr&&fr!==x.n?` <small class="bib-meta">(${E(fr)})</small>`:""}${x.man?' <small class="bib-meta">· ajouté par toi</small>':""}</div><div class="bib-meta">${E(ctx)}</div><div class="eqs ${cls}">${txt}</div><div class="cxbt">${btn}</div>${pick}</div>`}
function eqRelForm(u,A,s){const f=s.f,ent=A.ent,sw=(()=>{const set=new Set();if(f.o!=null&&f.o!==""){A.names.forEach(x=>{if(x.e&&x.where.some(w=>w.o===+f.o))set.add(x.e.id)})}return set})();
 const opts=sel=>`<option value="">— choisir une arme —</option>`+[...ent].sort((p,q)=>(sw.has(q.id)?1:0)-(sw.has(p.id)?1:0)).map(e=>`<option value="${E(e.id)}"${sel===e.id?" selected":""}>${sw.has(e.id)?"★ ":""}${E(eqKind(e)+" "+eqDisp(e.name))}</option>`).join("");
 const t=f.t;let h=`<div class="cxpv eqf" id="eqf"><b>${f.id?"Modifier la restriction":"Ajouter une restriction"}</b>${f.err?`<div class="cxer">⚠ ${E(f.err)}</div>`:""}`;
 h+=`<label class="cxl">1. ${t==="exc"?"Première arme du choix":t==="qty"?"Arme concernée":"Première arme"}<select data-cxf="a">${opts(f.a)}</select></label><div class="cxl">2. Relation</div><div class="eqch">${Object.keys(EQR).map(k=>`<button class="b ${t===k?"p":""}" data-cx="eqft" data-k="${k}">${EQR[k]}</button>`).join("")}</div><p class="bib-meta">${E(EQRH[t])}</p>`;
 if(["inc","req","rep","exc"].includes(t))h+=`<div class="cxl">3. ${t==="exc"?"Autres armes du choix":"Une ou plusieurs autres armes concernées"}</div>`+ent.filter(e=>e.id!==f.a).map(e=>`<label class="eqck"><input type="checkbox" data-cxf="b:${E(e.id)}"${(f.b||[]).includes(e.id)?" checked":""}><span>${sw.has(e.id)?"★ ":""}${E(eqKind(e)+" "+eqDisp(e.name))}</span></label>`).join("");
 if(t==="req")h+=`<label class="eqck"><input type="checkbox" data-cxf="any"${f.any?" checked":""}><span>Une seule de ces armes suffit</span></label>`;
 if(t==="cnd"){h+=`<div class="cxl">Conditions (toutes doivent être remplies)</div>`+(f.conds||[]).map((c,i)=>`<div class="eqr">${c.t==="size"?`<div class="row" style="gap:6px"><select data-cxf="co:${i}" style="flex:1"><option value=">="${c.op!=="<="?" selected":""}>L'unité compte au moins</option><option value="<="${c.op==="<="?" selected":""}>L'unité compte au plus</option></select><input type="number" inputmode="numeric" data-cxf="cn:${i}" value="${E(c.n==null?"":c.n)}" placeholder="figurines" style="width:110px"></div>`:`<div class="bib-meta">${c.has?"La figurine porte :":"La figurine ne porte pas :"}</div><select data-cxf="cw:${i}">${opts(c.w)}</select>`}<button class="b" data-cx="eqfcd" data-i="${i}">Retirer cette condition</button></div>`).join("")+`<div class="cxbt"><button class="b" data-cx="eqfcw" data-h="1">＋ Si la figurine porte…</button><button class="b" data-cx="eqfcw" data-h="0">＋ Si la figurine ne porte pas…</button><button class="b" data-cx="eqfcs">＋ Selon l'effectif</button></div>`}
 if(t==="qty")h+=`<div class="cxg" style="grid-template-columns:repeat(3,1fr)"><label class="cxl">Minimum<input type="number" inputmode="numeric" data-cxf="min" value="${E(f.min==null?"":f.min)}"></label><label class="cxl">Maximum<input type="number" inputmode="numeric" data-cxf="max" value="${E(f.max==null?"":f.max)}"></label><label class="cxl">Pour chaque N fig.<input type="number" inputmode="numeric" data-cxf="per" value="${E(f.per==null?"":f.per)}" placeholder="unité"></label></div><p class="bib-meta">Laisse « Pour chaque N fig. » vide pour une quantité sur toute l'unité.</p>`;
 h+=`<label class="cxl">Phrase d'origine (facultatif)<select data-cxf="o"><option value="">— aucune —</option>${A.opts.filter(o=>o.t.trim()).map(o=>`<option value="${o.i}"${f.o!=null&&f.o!==""&&+f.o===o.i?" selected":""}>Option ${o.i+1} : ${E(o.t.replace(/\*\*/g,"").slice(0,48))}…</option>`).join("")}</select></label><label class="cxl">Note (facultative)<input type="text" data-cxf="note" value="${E(f.note||"")}"></label>`;
 return h+`<div class="cxbt"><button class="b p" data-cx="eqfsave">Enregistrer la restriction</button><button class="b" data-cx="eqfcancel">Annuler</button></div></div>`}
function eqFormRead(s){const f=s.f;if(!f)return;const q=n=>document.querySelector('#eqf [data-cxf="'+n+'"]');const a=q("a");if(a)f.a=a.value||"";
 f.b=[...document.querySelectorAll('#eqf [data-cxf^="b:"]')].filter(x=>x.checked).map(x=>x.dataset.cxf.slice(2));const an=q("any");if(an)f.any=an.checked;
 ["min","max","per","note"].forEach(k=>{const x=q(k);if(x)f[k]=x.value});const o=q("o");if(o)f.o=o.value;
 (f.conds||[]).forEach((c,i)=>{if(c.t==="size"){const n=q("cn:"+i),p=q("co:"+i);if(n)c.n=n.value;if(p)c.op=p.value}else{const w=q("cw:"+i);if(w)c.w=w.value}})}
function eqHistHtml(u){const g=eqGid(u),L=(cx().hist||[]).filter(h=>h.ref&&h.ref.eq===g).slice(0,12);if(!L.length)return"";
 return`<details class="eqo"><summary><b>Historique des corrections de cette fiche (${L.length})</b></summary>${L.map(h=>`<div class="eqc"><span>${E(h.label)}<br><small class="bib-meta">${E(new Date(h.at).toLocaleString("fr-FR"))}${h.undone?" · annulée":""}</small></span>${h.undone?"":`<button class="b eqsm" data-cx="equndo" data-i="${E(h.id)}">Annuler</button>`}</div>`).join("")}</details>`}
function eqPanelHtml(u,ed){eqCss();const s=eqSt(ed),A=eqAnalyse(u);if(!A)return`<p class="bib-meta">Cette fiche n'a pas d'options d'équipement.</p><div class="cxbt"><button class="b" data-cx="eqback">← Retour à la fiche</button></div>`;
 const tw=eqTwins(u),sel=eqSelFrag(u,s),pc=k=>A.P.filter(x=>x.k===k).length;
 let h=`<p class="bib-meta">Relie les noms écrits dans le texte officiel aux armes déjà enregistrées dans la fiche, puis définis les restrictions. Le texte, les profils, les points et les armes ne sont jamais modifiés.</p>${tw.length?`<p class="bib-meta">🔗 Ces corrections valent aussi pour ${tw.length} fiche${tw.length>1?"s":""} identique${tw.length>1?"s":""} : ${E(tw.slice(0,4).map(x=>tName(x.n).t+" ("+facLbl(x)+")").join(" · "))}${tw.length>4?"…":""}</p>`:""}`;
 if(s.msg)h+=`<div class="cxok">${E(s.msg)}</div>`;
 const bad=A.P.length;h+=bad?`<div class="cxban"><b>À vérifier (${bad})</b>${pc("none")?`<div>• ${pc("none")} nom${pc("none")>1?"s":""} non associé${pc("none")>1?"s":""}</div>`:""}${pc("maybe")?`<div>• ${pc("maybe")} association${pc("maybe")>1?"s":""} incertaine${pc("maybe")>1?"s":""}</div>`:""}${pc("missing")?`<div>• ${pc("missing")} arme${pc("missing")>1?"s":""} absente${pc("missing")>1?"s":""} de la fiche</div>`:""}${pc("restr")?`<div>• ${pc("restr")} restriction${pc("restr")>1?"s":""} du texte à définir (l'appli ne la comprend pas : utilise « Ajouter une restriction »)</div>`:""}${pc("unread")?`<div>• ${pc("unread")} option${pc("unread")>1?"s":""} que l'appli ne comprend pas (relis le texte)</div>`:""}${pc("contra")?`<div>• ${pc("contra")} restriction${pc("contra")>1?"s":""} contradictoire${pc("contra")>1?"s":""}</div>`:""}${pc("dangling")?`<div>• ${pc("dangling")} restriction${pc("dangling")>1?"s":""} visant une arme absente</div>`:""}</div>`:`<div class="eqgd">✅ Tous les noms sont reconnus ou associés.</div>`;
 /* armes de la fiche */
 h+=`<div class="eqsec">Armes enregistrées dans la fiche (${A.ent.length})</div><div class="eqch">${A.ent.map(e=>`<span class="b" style="pointer-events:none" title="Identifiant de l'arme : ${E(e.id)}">${eqKind(e)} ${E(eqDisp(e.name))}${e.ws.length>1?" <small>("+e.ws.length+" profils)</small>":""}</span>`).join("")||'<span class="bib-meta">Aucune arme dans cette fiche.</span>'}</div>`;
 /* texte original */
 const w=u.wp||{};h+=`<div class="eqsec">Texte original des options d'équipement</div>`;
 if(w.loadout)h+=`<details class="eqo"><summary><b>Équipement de base</b></summary><div class="eqt">${E(String(w.loadout).replace(/\*\*/g,""))}</div></details>`;
 const nbyo={};A.names.forEach(x=>x.where.forEach(wh=>{if(wh.o!=null)(nbyo[wh.o]=nbyo[wh.o]||new Map()).set(x.key,x)}));
 h+=A.opts.filter(o=>o.t.trim()).map(o=>{const un=A.unread.find(z=>z.idx===o.i),names=[...((nbyo[o.i])||new Map()).values()];let fr="";try{fr=frItem(o.t,"option d'équipement").html}catch(_){}
  return`<div class="eqo"><div class="row" style="justify-content:space-between"><b>Option ${o.i+1}</b>${un?`<span class="eqs bad">⚠ ${/^restriction/.test(un.msg)?"restriction à définir":"non comprise par l'appli"}</span>`:""}</div>${eqTextHtml(u,o.i,s)}${s.wo===o.i?`<div class="eqgd">${sel&&s.sel.o===o.i?`Nom choisi : <b>« ${E(sel)} »</b>`:"Touche le premier mot du nom, puis le dernier."}<div class="cxbt"><button class="b p" data-cx="eqwuse"${sel&&s.sel.o===o.i?"":" disabled"}>Utiliser ce nom</button><button class="b" data-cx="eqwclr">Effacer</button><button class="b" data-cx="eqwo" data-o="${o.i}">Fermer</button></div><label class="cxl">Ou écris le nom exactement comme dans le texte<input type="text" id="eqnin" value="${E(s.nin||"")}" autocomplete="off"></label><div class="cxbt"><button class="b" data-cx="eqnadd" data-o="${o.i}">Ajouter ce nom</button></div></div>`:""}${fr?`<div class="bib-meta" style="margin-top:4px">${fr}</div>`:""}${un?`<div class="bib-meta">${E(un.msg)}</div>`:""}<div class="eqch">${names.map(x=>{const cl=(eqPillT(x,A.ent)[0]);return`<button class="b ${cl}" data-cx="eqpick" data-k="${E(x.key)}">${E(x.n)}</button>`}).join("")}</div><div class="cxbt"><button class="b eqsm" data-cx="eqwo" data-o="${o.i}">Choisir un nom dans ce texte</button><button class="b eqsm" data-cx="eqrnew" data-o="${o.i}">＋ Restriction depuis cette phrase</button></div></div>`}).join("")||`<p class="bib-meta">Cette fiche n'a pas de phrase d'option.</p>`;
 /* noms et associations */
 const byN=sts=>A.names.filter(x=>sts.includes(x.st)).sort((p,q)=>p.n.localeCompare(q.n)),fixN=byN(["none","missing","maybe"]),admN=byN(["assoc","nowpn"]),autoN=byN(["auto","paid","fx"]);
 h+=`<div class="eqsec">Noms à relier à une arme (${fixN.length})</div>`+(fixN.map(x=>eqNameRow(u,x,A,s)).join("")||'<p class="bib-meta">Aucun nom à relier : tout est reconnu ou associé.</p>');
 if(admN.length)h+=`<div class="eqsec">Associations enregistrées (${admN.length})</div>`+admN.map(x=>eqNameRow(u,x,A,s)).join("");
 if(autoN.length)h+=`<details class="eqo" data-eqo="auto"${s.openAuto||autoN.some(x=>x.key===s.pick)?" open":""}><summary><b>Noms reconnus automatiquement (${autoN.length})</b></summary>${autoN.map(x=>eqNameCompact(u,x,A,s)).join("")}</details>`;
 /* restrictions */
 const rels=(A.d.rel||[]);const rp=eqRelProblems(A.d,A.ent);
 h+=`<div class="eqsec">Restrictions entre les armes (${rels.length})</div>`+rels.map(r=>{const pr=rp.filter(x=>x.rel===r.id);return`<div class="eqr${pr.length?" bad":""}"><div><b>${EQR[r.t]}</b> · ${E(eqRelText(r,A.ent))}</div>${r.o!=null?`<div class="bib-meta">Phrase d'origine : option ${r.o+1}</div>`:""}${r.note?`<div class="bib-meta">${E(r.note)}</div>`:""}${pr.map(x=>`<div class="eqs bad">⚠ ${E(x.msg)}</div>`).join("")}<div class="cxbt"><button class="b" data-cx="eqredit" data-id="${E(r.id)}">Modifier la restriction</button><button class="b" data-cx="eqrdel" data-id="${E(r.id)}">Supprimer la restriction</button></div></div>`}).join("")+(rels.length?"":`<p class="bib-meta">Aucune restriction ajoutée. Les règles du texte officiel que l'appli comprend déjà restent actives.</p>`);
 rp.filter(x=>!x.rel).forEach(x=>{h+=`<div class="eqs bad">⚠ ${E(x.msg)}</div>`});
 if(s.f)h+=eqRelForm(u,A,s);else h+=`<div class="cxbt"><button class="b p" data-cx="eqrnew">＋ Ajouter une restriction</button></div>`;
 /* historique des corrections de cette fiche */
 h+=eqHistHtml(u);
 /* règles déjà comprises */
 h+=`<details class="eqo"><summary><b>Règles déjà comprises depuis le texte officiel (${A.M.rules.length})</b></summary>${A.M.rules.map(r=>{const fm=(r.from||[]).map(n=>eqDisp(typeof n==="string"?n:n.n)).join(" + ")||"—",al=(r.alts||[]).map(a=>a.map(x=>(x.q>1?x.q+" × ":"")+eqDisp(x.n)).join(" + ")).join(" / ");return`<div class="bib-meta" style="margin:6px 0">• Option ${r.idx+1} : ${r.add?"ajouter":"remplacer « "+E(fm)+" » par"} ${E(al)} ${r.kind==="any"?"(autant que voulu)":r.kind==="per"?"("+r.k+" pour "+r.per+" figurines)":"(jusqu'à "+(r.k||1)+")"}</div>`}).join("")||'<p class="bib-meta">Aucune règle comprise.</p>'}</details>`;
 h+=`<div class="cxbt" style="margin-top:12px"><button class="b p" data-cx="eqsave">✔ Enregistrer les modifications</button><button class="b" data-cx="eqback">← Retour à la fiche</button></div><p class="bib-meta">Chaque changement est enregistré tout de suite, appliqué partout (configurateur, listes, validateur) et peut être annulé dans l'historique.</p>`;
 return h}
/* actions */
function eqClick(a,b,ed){const u=D.byId[ed.ref.id||ed.ref.unit];if(!u)return;const s=eqSt(ed),d=b.dataset;let m="";s.msg="";ed.err="";
 const A=()=>eqAnalyse(u),nameOf=k=>{const x=A().names.find(z=>z.key===k);return x?x.n:k};
 if(a==="eqopen"){ed.sub="eq"}
 else if(a==="eqback"){eqFormRead(s);ed.sub=null;s.f=null;s.pick=null;s.wo=null;s.sel=null}
 else if(a==="eqsave"){const x=A(),n=Object.keys(x.d.assoc||{}).length,r=(x.d.rel||[]).length;ed.note="✓ Options d'équipement enregistrées : "+n+" association"+(n>1?"s":"")+", "+r+" restriction"+(r>1?"s":"")+", appliquées partout (configurateur, listes, validateur).";CXS.msg=ed.note;ed.sub=null;s.f=null;s.pick=null;s.wo=null;s.sel=null}
 else if(a==="eqpick"){s.pick=s.pick===d.k?null:d.k}
 else if(a==="eqpickx"){s.pick=null}
 else if(a==="equndo"){if(cxUndo(d.i))s.msg="✓ Modification annulée."}
 else if(a==="eqas"){m=eqAssoc(u,d.k,nameOf(d.k),d.e,false);if(!m){s.pick=null;s.msg="✓ Association enregistrée et appliquée à toutes les fiches liées."}}
 else if(a==="eqnone"){m=eqAssoc(u,d.k,nameOf(d.k),null,true);if(!m){s.pick=null;s.msg="✓ Noté comme équipement sans profil."}}
 else if(a==="equn"){m=eqUnassoc(u,d.k);if(!m)s.msg="✓ Association supprimée."}
 else if(a==="eqwo"){s.wo=s.wo===+d.o?null:+d.o;s.sel=null;s.nin=""}
 else if(a==="eqw"){const i=+d.i,o=s.wo;if(!s.sel||s.sel.o!==o||s.sel.a!==s.sel.b)s.sel={o,a:i,b:i};else s.sel.b=i}
 else if(a==="eqwclr"){s.sel=null}
 else if(a==="eqwuse"){const frag=eqSelFrag(u,s);m=eqAddName(u,frag,s.sel?s.sel.o:s.wo);if(!m){s.msg="✓ Nom ajouté : « "+frag+" ». Associe-le maintenant à une arme.";s.pick=nk(frag);s.sel=null;s.wo=null}}
 else if(a==="eqnadd"){const i=document.getElementById("eqnin"),frag=i?i.value:"";m=eqAddName(u,frag,+d.o);if(!m){s.msg="✓ Nom ajouté : « "+frag.trim()+" ». Associe-le maintenant à une arme.";s.pick=nk(frag);s.wo=null;s.nin=""}else s.nin=frag}
 else if(a==="eqndel"){m=eqDelName(u,d.k);if(!m)s.msg="✓ Nom retiré."}
 else if(a==="eqrnew"){s.f={t:"inc",a:"",b:[],any:false,conds:[],min:"",max:"",per:"",o:d.o==null?"":d.o,note:""}}
 else if(a==="eqredit"){const r=((eqData(u)||{}).rel||[]).find(x=>x.id===d.id);if(r)s.f={id:r.id,t:r.t,a:(r.a||[])[0]||"",b:(r.b||[]).slice(),any:!!r.any,conds:JSON.parse(JSON.stringify(r.conds||[])),min:r.min==null?"":r.min,max:r.max==null?"":r.max,per:r.per==null?"":r.per,o:r.o==null?"":r.o,note:r.note||""}}
 else if(a==="eqrdel"){if(confirm("Supprimer cette restriction ?")){m=eqDelRel(u,d.id);if(!m){s.msg="✓ Restriction supprimée.";if(s.f&&s.f.id===d.id)s.f=null}}}
 else if(a==="eqft"){eqFormRead(s);s.f.t=d.k;s.f.err=""}
 else if(a==="eqfcw"){eqFormRead(s);s.f.conds.push({t:"w",has:d.h==="1",w:""})}
 else if(a==="eqfcs"){eqFormRead(s);s.f.conds.push({t:"size",op:">=",n:""})}
 else if(a==="eqfcd"){eqFormRead(s);s.f.conds.splice(+d.i,1)}
 else if(a==="eqfcancel"){s.f=null}
 else if(a==="eqfsave"){eqFormRead(s);const f=s.f;m=eqSaveRel(u,Object.assign({},f,{a:f.a?[f.a]:[]}));if(m)f.err=m;else{s.msg="✓ Restriction enregistrée et appliquée partout.";s.f=null}}
 if(m)ed.err=m}

