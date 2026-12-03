/* ===== L'Administratum : correction des options d'équipement =====
   Associations « nom lu dans le texte de la fiche » → « arme existante de la fiche » et restrictions entre armes.
   Source de vérité unique : LB().cx.eq[<groupe de fiches identiques>] (même sauvegarde, même historique que le reste de L'Administratum).
   Le moteur EQE (equip.js) lit ces corrections à chaque calcul : configurateur, modification d'unité, listes, validateur…
   Rien n'est inventé ni modifié automatiquement : le texte officiel, les profils, les points et les armes restent intacts. */
const EQR={inc:"Incompatible avec",req:"Obligatoirement avec",rep:"Remplace",exc:"Choix exclusif",cnd:"Conditionnel",qty:"Quantité minimale / maximale",fbd:"Combinaison interdite",alw:"Combinaisons autorisées"};
const EQRH={inc:"Les deux armes ne peuvent pas être portées par la même figurine.",req:"Si la première arme est portée, les autres doivent l'être aussi.",rep:"La première arme prend la place des autres : elle ne s'ajoute pas.",exc:"Parmi ces armes, une seule peut être portée par une figurine.",cnd:"La première arme n'est possible que si une condition d'équipement est remplie.",qty:"Nombre minimal et maximal d'exemplaires dans l'unité.",fbd:"La figurine ne peut pas porter toutes ces armes ensemble (même si chaque paire reste permise).",alw:"Parmi ces armes, la figurine ne peut porter que l'une des combinaisons listées."};
const eqHash=s=>{let a=5381,b=52711;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=((a<<5)+a+c)|0;b=((b<<5)^b)+c|0}return (a>>>0).toString(36)+(b>>>0).toString(36)};
const EQGM=new WeakMap();
/* groupe de fiches identiques : même équipement de base et mêmes options (texte officiel) → mêmes corrections partout */
function eqGid(u){if(!u)return"";let g=EQGM.get(u);if(g)return g;const w=u.wp||{};g="q"+eqHash(nk(String(w.loadout||""))+"|"+(w.opt||[]).map(x=>nk(String(x||""))).join("|"));EQGM.set(u,g);return g}
function eqTwins(u){const g=eqGid(u);return D.units.filter(x=>x!==u&&x.wp&&((x.wp.opt||[]).length||x.wp.loadout)&&eqGid(x)===g)}
const eqHas=u=>!!(u&&u.wp&&((u.wp.opt||[]).length||u.wp.loadout));
const eqGrp=u=>[u.id].concat(eqTwins(u).map(x=>x.id));/* fiches au texte identique : elles partagent les corrections locales, donc se détachent ensemble */
function eqData(u){const e=cx().eq;return(e&&e[eqGid(u)])||null}
/* armes existantes de la fiche : une entrée par équipement (profils d'une même arme regroupés) ; identifiant = « e| » + nom normalisé (stable, sert à relier les corrections)
   signature = nom + profil (portée, attaques, force, PA, dégâts, mots-clés ; sans la CT/CC qui dépend de la figurine) : deux fiches ne partagent une arme que si identifiant ET signature sont identiques */
const eqNorm=x=>String(x==null?"":x).replace(/["\s]/g,"").toLowerCase();
const eqProf=w=>[eqNorm(w.r),eqNorm(w.a),eqNorm(w.s),eqNorm(w.ap),eqNorm(w.d),(w.kw||[]).map(eqNorm).sort().join(",")].join("/");
const EQWM=new WeakMap();
function eqWeapons(u){const h=EQWM.get(u);if(h&&h.rw===u.rw&&h.mw===u.mw)return h.ent;const m=new Map();[["rw","t"],["mw","m"]].forEach(([f,k])=>(u[f]||[]).forEach(w=>{const raw=cxWn(w),base=wgk(raw),key=nk(base);if(!key)return;let e=m.get(key);if(!e){e={id:"e|"+key,name:base,ws:[],kinds:new Set()};m.set(key,e)}e.ws.push({k,n:raw,key:cxWk(w,k),w});e.kinds.add(k)}));
 const ent=[...m.values()];ent.forEach(e=>{e.sig=eqHash(e.ws.map(x=>x.k+"|"+nk(x.n)+"|"+eqProf(x.w)).sort().join(";"))});EQWM.set(u,{rw:u.rw,mw:u.mw,ent});return ent}
/* phrases d'option : identité d'une règle = empreinte du texte officiel normalisé (« None » et phrases vides exclues) */
const EQSM=new WeakMap();
function eqSents(u){const o=(u.wp||{}).opt,h=EQSM.get(u);if(h&&h.o===o)return h.l;const l=[];(o||[]).forEach((t,i)=>{const s=String(t||"").replace(/\*\*/g,""),n=nk(s);if(!n||n==="none")return;l.push({i,k:"s"+eqHash(n),t:s})});EQSM.set(u,{o,l});return l}
const eqDisp=n=>{try{return tName(n).t||n}catch(_){return n}};
const eqKind=e=>e.kinds.size===2?"🎯⚔":e.kinds.has("m")?"⚔":"🎯";
/* ----- règles communes : une correction partagée entre toutes les fiches qui ont la MÊME phrase d'option et la MÊME arme (identifiant + signature vérifiés) ----- */
let EQV=0;const EQSI={sig:"",map:new Map()};
function eqSIndex(){const eqs=cx().eqs||{},ids=Object.keys(eqs),sig=ids.length+"|"+EQV;if(EQSI.sig===sig)return EQSI.map;const m=new Map();ids.forEach(id=>{const S=eqs[id];if(!S||!S.sh)return;(m.get(S.sh)||m.set(S.sh,[]).get(S.sh)).push(S)});EQSI.sig=sig;EQSI.map=m;return m}
const eqRelIds=r=>[...new Set([...(r.a||[]),...(r.b||[]),...(r.conds||[]).filter(c=>c.t==="w").map(c=>c.w),...((r.sets||[]).flat())])];
/* état d'une règle commune pour une fiche : ok (arme et signature vérifiées) · diff (même nom, profil différent) · miss (arme absente) · ex (fiche exclue) */
function eqSharedFor(lib){const eqs=cx().eqs;if(!eqs||!Object.keys(eqs).length)return[];const idx=eqSIndex(),out=[],seen=new Set();let by=null;
 eqSents(lib).forEach(s=>(idx.get(s.k)||[]).forEach(S=>{if(seen.has(S.id))return;seen.add(S.id);by=by||new Map(eqWeapons(lib).map(e=>[e.id,e]));const miss=[],diff=[];
  eqRelIds(S).forEach(w=>{const e=by.get(w);if(!e)miss.push(w);else if(S.sg&&S.sg[w]&&e.sig!==S.sg[w])diff.push(w)});
  const ex=(S.ex||[]).includes(lib.id),forced=(S.force||[]).includes(lib.id);let st="ok";if(ex)st="ex";else if(miss.length)st="miss";else if(diff.length)st="diff";
  out.push({S,st,miss,diff,o:s.i,forced,ap:!ex&&!miss.length&&(!diff.length||forced)})}));return out}
/* enregistrement → forme lue par le moteur (null si une arme n'existe pas dans la fiche : jamais appliquée à l'aveugle) */
function eqRelOut(r,by,origin,sid){const nm=id=>{const x=by.get(id);return x?x.name:null},A=(r.a||[]).map(nm),B=(r.b||[]).map(nm);if(A.some(x=>!x)||B.some(x=>!x))return null;
 const cds=[];for(const c of (r.conds||[])){if(c.t==="size")cds.push({t:"size",op:c.op==="<="?"<=":">=",n:+c.n});else{const x=nm(c.w);if(!x)return null;cds.push({t:"w",has:!!c.has,w:c.w,cn:x})}}
 let sets=null;if(r.t==="alw"){sets=[];for(const s of (r.sets||[])){const ns=s.map(nm);if(ns.some(x=>!x))return null;sets.push(ns)}}
 const o={id:r.id,t:r.t,a:A,b:B,any:!!r.any,conds:cds,min:r.min==null||r.min===""?null:+r.min,max:r.max==null||r.max===""?null:+r.max,per:r.per?+r.per:null,ty:r.sc==="model"&&r.ty&&r.ty.length?r.ty.slice():null,sc:r.sc||null,origin,sid:sid||r.sid||null,sets};
 if(r.t==="exc"||r.t==="fbd")o.g=[...A,...B];return o}
/* fournisseur du moteur d'équipement : appelé par EQE.model pour chaque fiche. Corrections de la fiche (groupe de textes identiques) + règles communes vérifiées. Rien n'est lu si aucune correction n'existe. */
const EQC=new Map();
function eqAdm(lib){if(!lib)return null;const c=cx(),e=c.eq,d=(e&&e[eqGid(lib)])||null,sh=(c.eqs&&Object.keys(c.eqs).length)?eqSharedFor(lib).filter(x=>x.ap):[];if(!d&&!sh.length)return null;
 const ent=eqWeapons(lib),s=JSON.stringify([d,sh.map(x=>x.S)]),ws=ent.map(x=>x.id+x.name+x.sig).join(","),hit=EQC.get(lib.id);if(hit&&hit.s===s&&hit.w===ws)return hit.adm;
 const by=new Map(ent.map(x=>[x.id,x])),assoc=new Map(),assoc2=new Map(),known=new Set(),st=n=>nk(String(n||"").replace(/^(?:up to\s+)?\d+\s*[x×]?\s*/i,"").replace(/^(?:an?|one|the)\s+/i,""));
 if(d){Object.keys(d.assoc||{}).forEach(k=>{const a=d.assoc[k];if(!a)return;try{known.add(lckBase(a.n||k))}catch(_){}if(a.w){const x=by.get(a.w);if(x){assoc.set(k,x.name);const s2=st(a.n||k);if(s2&&!assoc2.has(s2))assoc2.set(s2,x.name)}}});
  Object.keys(d.names||{}).forEach(k=>{const x=d.names[k];if(x&&x.n){try{known.add(lckBase(x.n))}catch(_){}}})}
 const rel=[],seen=new Set(),add=o=>{if(!o)return;const k=JSON.stringify([o.t,o.a,o.b,o.conds,o.any,o.min,o.max,o.per,o.ty,o.sets]);if(seen.has(k))return;seen.add(k);rel.push(o)},applied=new Set(sh.map(x=>x.S.id));
 /* la copie locale d'une restriction devenue commune est conservée telle quelle ; elle est remplacée sur place (même rang) par la règle commune, jamais comptée deux fois */
 const used=new Set();
 if(d)(d.rel||[]).forEach(r=>{if(r.sid&&applied.has(r.sid)){const x=sh.find(z=>z.S.id===r.sid);used.add(r.sid);add(eqRelOut(x.S,by,"common",x.S.id));return}add(eqRelOut(r,by,"local",null))});
 sh.forEach(x=>{if(!used.has(x.S.id))add(eqRelOut(x.S,by,"common",x.S.id))});
 const adm={gid:eqGid(lib),sig:eqHash(s+"|"+ws),canon:n=>{const k=nk(n);if(assoc.has(k))return assoc.get(k);const s2=st(n);return s2&&assoc2.has(s2)?assoc2.get(s2):null},known,rel,names:(d&&d.names)||{}};EQC.set(lib.id,{s,w:ws,adm});return adm}
/* contrôle par totaux (listes sans équipement détaillé figurine par figurine) : les quantités seulement, plus tout pour une figurine seule.
   Retourne ce qui n'a PAS pu être contrôlé : jamais compté comme vérifié. */
function eqRelOutText(r){const n=a=>(a||[]).map(x=>"« "+eqDisp(x)+" »").join(", ");
 if(r.t==="inc")return n(r.a)+" ne peut pas être portée avec "+n(r.b);if(r.t==="req")return n(r.a)+" doit être portée avec "+n(r.b);if(r.t==="rep")return n(r.a)+" remplace "+n(r.b);
 if(r.t==="exc")return"Une seule arme parmi : "+n([...r.a,...r.b]);if(r.t==="fbd")return"Combinaison interdite : "+n([...r.a,...r.b]);if(r.t==="alw")return"Combinaisons autorisées : "+(r.sets||[]).map(s=>s.map(x=>eqDisp(x)).join(" + ")).join(" ; ");
 if(r.t==="cnd")return n(r.a)+" sous condition";return n(r.a)+" : quantité"+(r.ty&&r.ty.length?" (figurines concernées)":"")}
function eqTotalsCheck(lib,size,g,out,nm){const res={unchecked:[],checked:0};try{const M=EQE.model(lib),rel=(M&&M.adm&&M.adm.rel)||[];if(!rel.length)return res;
 const items=Object.keys(g).map(k=>({n:g[k].name,q:g[k].n})),single=size===1&&M.types.length===1,figs=single?[{t:0,c:{}}]:null,use=[];
 rel.forEach(r=>{if(r.t==="qty"&&!(r.ty&&r.ty.length)||single)use.push(r);else res.unchecked.push(eqRelOutText(r))});
 const errs=[];EQE.rel({adm:{rel:use},types:M.types},size,[items],errs,figs);res.checked=use.length;
 errs.forEach(e=>out.push({lv:"bad",u:nm,t:e.msg,d:"Restriction ajoutée dans L'Administratum"}))}catch(_){}return res}
/* ----- analyse d'une fiche : noms lus, état d'association, problèmes ----- */
const eqTok=s=>nk(String(s||"").replace(/^➤\s*/,"").replace(/\(.*?\)/g,"")).split(" ").map(w=>w.length>3&&/[sx]$/.test(w)?w.slice(0,-1):w).filter(w=>w&&!/^(?:de|du|des|la|le|les|d|l|a|au|aux|et|the|of|and|or|with|weapon|weapons)$/.test(w));
/* matériel sans profil d'arme (bouclier, étendard, drone…) : un nom de ce genre n'est jamais proposé comme une arme d'un autre genre (« Relic Shield » ≠ « Relic Weapon ») ; seule une arme qui porte le même mot de matériel reste proposable. Les noms composés ou en phrase ne sont pas concernés. */
const eqGearWords0=n=>{try{return eqPlainName(n)&&fxGearWords(n).length>0}catch(_){return false}};
const eqPlainName=n=>{n=String(n||"");return!/[,;]/.test(n)&&!eqSentenceLike(n)};
function eqGearOk(name,wname){try{if(!eqPlainName(name))return true;const g=fxGearWords(name);if(!g.length)return true;const w=fxGearWords(wname);return g.some(x=>w.includes(x))}catch(_){return true}}
function eqCands(name,ent){const A=eqTok(name);if(!A.length)return[];return ent.map(e=>{if(!eqGearOk(name,e.name))return null;const B=eqTok(e.name);if(!B.length)return null;const as=new Set(A),bs=new Set(B);let i=0;as.forEach(x=>{if(bs.has(x))i++});const sc=i/Math.min(as.size,bs.size)*0.7+i/Math.max(as.size,bs.size)*0.3;return i?{e,sc}:null}).filter(Boolean).sort((x,y)=>y.sc-x.sc)}
/* provenance d'une reconnaissance automatique : même nom, pluriel/singulier, ou variante de nom connue (article « the », traduction…) */
const eqSing=s=>nk(s).split(" ").map(w=>w.length>3&&/[sx]$/.test(w)?w.slice(0,-1):w).join(" ");
function eqProv(a,b){const x=nk(a),y=nk(b);return x===y?"same":eqSing(x)===eqSing(y)?"plural":"alias"}
/* un « nom » extrait du texte qui est en réalité une phrase entière (« … can be equipped with 1 … ») ne peut pas être proposé comme une arme : jamais de confirmation en un clic */
const eqSentenceLike=n=>{n=String(n||"");return /\b(?:can be|can replace|can have|cannot|may be|is replaced|are replaced|be replaced|replaced with|equipped with|equipped \d|or)\b/i.test(n)||n.trim().split(/\s+/).length>7};
function eqStatus(u,x,d,ent){const a=(d.assoc||{})[x.key];
 if(a){if(a.none)return{st:"nowpn"};const e=ent.find(z=>z.id===a.w);return e?{st:"assoc",e,gear:!a.gk&&!eqGearOk(x.n,e.name)}:{st:"missing",id:a.w}}
 const ex=ent.find(z=>{try{return lckBase(z.name)===lckBase(x.n)}catch(_){return false}});if(ex)return{st:"auto",e:ex,prov:eqProv(x.n,ex.name)};
 try{const pw=((pcOf(u)||{}).wg)||[];if(pw.some(w=>lckBase(w.n)===lckBase(x.n)))return{st:"paid"}}catch(_){}
 try{if(eqfx({lib:u},x.n).length)return{st:"fx"}}catch(_){}
 /* effets d'équipement : seulement pour un nom simple ; un nom en forme de phrase reste « non associé » (c'est d'abord le nom qu'il faut corriger) */
 try{if(eqPlainName(x.n)){const fi=fxNameInfo(u,x.n);if(fi)return{st:fi.st,fx:fi}}}catch(_){}
 const cs=eqCands(x.n,ent);if(eqSentenceLike(x.n))return{st:"none",cands:cs,sentence:true};let al=null;try{al=EQE.alias(x.n,ent.map(z=>z.name))}catch(_){}
 const top=cs[0];if(al){const e=ent.find(z=>z.name===al);if(e&&eqGearOk(x.n,e.name))return{st:"maybe",e,cands:cs}}
 if(top&&top.sc>=0.66&&(!cs[1]||cs[1].sc<top.sc))return{st:"maybe",e:top.e,cands:cs};
 return{st:"none",cands:cs}}
/* relations contradictoires ou qui visent une arme (ou une figurine) absente de la fiche */
function eqRelProblems(d,ent,M){const by=new Map(ent.map(e=>[e.id,e])),out=[],R=(d&&d.rel)||[],tk=M?new Set((M.types||[]).map(t=>t.k)):null;
 R.forEach(r=>{[...new Set(eqRelIds(r))].forEach(id=>{if(!by.has(id))out.push({k:"dangling",rel:r.id,msg:"Une arme de cette restriction n'existe plus dans la fiche",id})});
  if(tk&&r.sc==="model"&&(r.ty||[]).length&&!r.ty.some(k=>tk.has(k)))out.push({k:"dangling",rel:r.id,msg:"La figurine visée par cette restriction n'existe plus dans la fiche"});
  if(r.t==="qty"&&r.min!=null&&r.min!==""&&r.max!=null&&r.max!==""&&+r.min>+r.max)out.push({k:"contra",rel:r.id,msg:"le minimum est supérieur au maximum"});
  if((r.a||[]).some(x=>(r.b||[]).includes(x)))out.push({k:"contra",rel:r.id,msg:"la même arme apparaît des deux côtés"})});
 const pr=(a,b)=>a+"|"+b,inc=new Set(),req=new Set(),rep=new Set();
 R.forEach(r=>{(r.b||[]).forEach(b=>{(r.a||[]).forEach(a=>{if(r.t==="inc"){inc.add(pr(a,b));inc.add(pr(b,a))}else if(r.t==="req"&&!r.any)req.add(pr(a,b));else if(r.t==="rep")rep.add(pr(a,b))})})});
 const nm=id=>{const e=by.get(id);return e?eqDisp(e.name):id};
 req.forEach(k=>{if(inc.has(k)){const[a,b]=k.split("|");out.push({k:"contra",msg:"« "+nm(a)+" » est à la fois incompatible avec « "+nm(b)+" » et obligatoirement avec elle"})}});
 rep.forEach(k=>{const[a,b]=k.split("|");if(req.has(k))out.push({k:"contra",msg:"« "+nm(a)+" » remplace « "+nm(b)+" » mais exige aussi de la porter"});if(rep.has(pr(b,a))&&a<b)out.push({k:"contra",msg:"« "+nm(a)+" » et « "+nm(b)+" » se remplacent l'une l'autre"})});
 R.forEach(r=>{if(r.t==="exc"){const g=[...(r.a||[]),...(r.b||[])];g.forEach(a=>g.forEach(b=>{if(a!==b&&req.has(pr(a,b)))out.push({k:"contra",rel:r.id,msg:"choix exclusif entre « "+nm(a)+" » et « "+nm(b)+" » alors que l'une exige l'autre"})}))}
  if(r.t==="cnd"){(r.conds||[]).forEach(c=>{if(c.t==="w"&&c.has)(r.a||[]).forEach(a=>{if(inc.has(pr(a,c.w)))out.push({k:"contra",rel:r.id,msg:"« "+nm(a)+" » exige « "+nm(c.w)+" » alors qu'elles sont incompatibles"})})})}
  /* une combinaison autorisée qui contient deux armes incompatibles ne pourra jamais être portée */
  if(r.t==="alw")(r.sets||[]).forEach(s=>s.forEach(a=>s.forEach(b=>{if(a<b&&inc.has(pr(a,b)))out.push({k:"contra",rel:r.id,msg:"la combinaison autorisée « "+nm(a)+" » + « "+nm(b)+" » est contredite par une incompatibilité"})})))});
 const seen=new Set();return out.filter(x=>{const k=x.k+"|"+(x.rel||"")+"|"+x.msg;if(seen.has(k))return false;seen.add(k);return true})}
/* niveau de vérification possible pour la fiche (figurine par figurine) */
function eqLevel(M){if(!M||!M.usable)return{lv:"need",why:["composition ou équipement de base non lus : la fiche n'est pas vérifiable figurine par figurine ; seules les quantités sont contrôlées"]};if(!M.reliable)return{lv:"partial",why:(M.issues||[]).slice(0,3)};return{lv:"full",why:[]}}
/* analyse complète d'une fiche pour L'Administratum */
function eqAnalyse(u){if(!eqHas(u))return null;const N=EQE.names(u);if(!N||!N.M)return null;const d=eqData(u)||{},ent=eqWeapons(u);
 const names=N.names.map(x=>Object.assign({},x,eqStatus(u,x,d,ent)));const P=[];
 names.forEach(x=>{if(x.st==="none")P.push({k:"none",name:x.n,key:x.key});else if(x.st==="maybe")P.push({k:"maybe",name:x.n,key:x.key});else if(x.st==="missing")P.push({k:"missing",name:x.n,key:x.key});else if(x.st==="fxq")P.push({k:"fxchk",name:x.n,key:x.key});else if(x.st==="assoc"&&x.gear)P.push({k:"gearw",name:x.n,key:x.key,w:x.e&&x.e.name})});
 const sk=new Map(eqSents(u).map(z=>[z.i,z.k])),seenM=d.seen||{},relO=new Set((d.rel||[]).filter(r=>r.o!=null&&r.o!=="").map(r=>+r.o)),
  unread=N.unread.map(x=>{const k=sk.get(x.idx)||"";return Object.assign({},x,{sk:k,seen:!!((k&&seenM[k])||relO.has(x.idx)),ruled:relO.has(x.idx)})});
 unread.forEach(x=>{if(!x.seen)P.push({k:/^restriction/.test(x.msg)?"restr":"unread",idx:x.idx,msg:x.msg})});
 eqRelProblems(d,ent,N.M).forEach(x=>P.push(x));
 const commons=eqSharedFor(u);commons.forEach(x=>{if(x.st==="diff"&&!x.forced)P.push({k:"cdiff",sid:x.S.id,msg:"règle commune non appliquée : profil d'arme différent"})});
 (((N.M.adm&&N.M.adm.dead)||[])).forEach(dd=>{const hint=dd.miss.map(w=>names.filter(x=>x.st==="maybe"&&x.e&&lckBase(x.e.name)===lckBase(w)).map(x=>x.n)).flat();P.push({k:"unlinked",rel:dd.id,miss:dd.miss,hint,msg:"cette restriction ne peut pas se déclencher : aucune figurine ne peut porter « "+dd.miss.map(eqDisp).join(" », « ")+" » d'après le texte (nom du texte non relié à l'arme)"+(hint.length?" — un nom incertain pourrait correspondre : « "+hint.join(" », « ")+" », à confirmer":"")})});
 /* fiche non vérifiable figurine par figurine : seules les quantités valables pour toute l'unité sont contrôlées (dans les listes) ; toute autre restriction est enregistrée mais ne s'applique pas */
 if(!N.M.usable){const inert=r=>!(r.t==="qty"&&!(r.ty&&r.ty.length)&&r.sc!=="model");[...(d.rel||[]).filter(r=>!(r.sid&&(cx().eqs||{})[r.sid])),...commons.filter(x=>x.ap).map(x=>x.S)].forEach(r=>{if(inert(r))P.push({k:"inert",rel:r.id,msg:"cette restriction ne peut pas s'appliquer : la fiche n'est pas vérifiable figurine par figurine (seule une quantité valable pour toute l'unité est contrôlée dans les listes)"})})}
 const orphans=eqOrphansFor(u);if(orphans.length)P.push({k:"orphan",msg:"corrections d'une ancienne version du texte de cette fiche"});
 return{u,gid:eqGid(u),M:N.M,opts:N.opts,unread,names,ent,d,P,commons,orphans,level:eqLevel(N.M)}}
/* analyse mise en cache par groupe de fiches (la liste des alertes ne recalcule que ce qui a changé) */
const EQIC=new Map();
function eqFxSuffix(u){try{const R=fxResolve(u);return R.cands.length||R.links.length?"#"+u.id:""}catch(_){return""}}
function eqCached(u){const g=eqGid(u),fk=eqFxSuffix(u),ck=g+fk,k=g+fk+"|"+JSON.stringify(eqData(u)||0)+"|"+eqWeapons(u).map(e=>e.id+e.sig).join(",")+"|"+((D.man&&D.man.version)||"")+"|"+Object.keys((LB().tr)||{}).length+"|"+D.units.length+"|"+EQV,h=EQIC.get(ck);if(h&&h.k===k)return h.A;const A=eqAnalyse(u);EQIC.set(ck,{k,A});return A}
/* phrases lisibles */
function eqRelName(id,ent,nm){const e=ent.find(z=>z.id===id);return e?eqDisp(e.name):nm&&nm[id]?eqDisp(nm[id])+" (absente de cette fiche)":"(arme absente)"}
function eqScopeText(r){return r.sc==="model"?"Figurines : "+((r.tn&&r.tn.length?r.tn:r.ty||[]).join(", ")):r.sc==="common"||r.sid?"Règle commune":(r.t==="fbd"||r.t==="alw")?"Combinaison (cette fiche)":"Cette fiche"}
function eqRelText(r,ent){const n=id=>"« "+eqRelName(id,ent,r.nm)+" »",L=a=>(a||[]).map(n).join(", "),suf=r.sc==="model"?" — pour : "+((r.tn&&r.tn.length?r.tn:r.ty||[]).join(", ")):"";
 if(r.t==="inc")return n(r.a[0])+" ne peut pas être portée avec "+L(r.b)+suf;
 if(r.t==="req")return n(r.a[0])+" doit être portée avec "+(r.any?"au moins une de : ":"")+L(r.b)+suf;
 if(r.t==="rep")return n(r.a[0])+" remplace "+L(r.b)+" (elle ne s'ajoute pas)"+suf;
 if(r.t==="exc")return"Une seule arme parmi : "+L([...(r.a||[]),...(r.b||[])])+suf;
 if(r.t==="fbd")return"Combinaison interdite : "+[...(r.a||[]),...(r.b||[])].map(n).join(" + ")+suf;
 if(r.t==="alw")return"Seules ces combinaisons sont permises : "+(r.sets||[]).map(s=>s.map(n).join(" + ")).join(" ; ")+suf;
 if(r.t==="cnd")return n(r.a[0])+" seulement "+(r.conds||[]).map(c=>c.t==="size"?"si l'unité compte "+(c.op==="<="?"au plus ":"au moins ")+c.n+" figurines":"si la figurine "+(c.has?"porte":"ne porte pas")+" "+n(c.w)).join(" et ")+suf;
 if(r.t==="qty"){const p=r.per?" pour chaque "+r.per+" figurines":r.sc==="model"?"":" dans l'unité";return n(r.a[0])+" : "+(r.min!=null&&r.min!==""?"minimum "+r.min:"")+(r.min!=null&&r.min!==""&&r.max!=null&&r.max!==""?", ":"")+(r.max!=null&&r.max!==""?"maximum "+r.max:"")+p+suf}
 return""}
/* ----- enregistrement (historique : valeur précédente, nouvelle valeur, fiche, date ; annulable) ----- */
function eqChanged(){EQV++;try{fxChanged()}catch(_){}try{WGM.clear();LKM.clear()}catch(_){}try{EQE.reset()}catch(_){}EQC.clear();CXI=null;SI=null;try{Object.keys(AM).forEach(k=>delete AM[k])}catch(_){}}
/* sauvegardes : copie complète des corrections d'équipement avant toute opération sensible ; au plus une automatique toutes les 30 minutes, 8 conservées */
function eqBackup(reason,force,keep){const c=cx();c.eqbak=c.eqbak||[];const eq=JSON.stringify(c.eq||{}),eqs=JSON.stringify(c.eqs||{}),fx=JSON.stringify(c.fx||{}),last=c.eqbak[0];
 if(eq==="{}"&&eqs==="{}"&&fx==="{}")return null;if(last&&JSON.stringify(last.eq||{})===eq&&JSON.stringify(last.eqs||{})===eqs&&JSON.stringify(last.fx||{})===fx){if(keep)last.keep=true;return last}if(!force&&last&&Date.now()-last.at<30*60*1000)return last;
 const snap={id:"b"+Date.now().toString(36)+Math.random().toString(36).slice(2,4),at:Date.now(),reason:reason||"",eq:JSON.parse(eq),eqs:JSON.parse(eqs),fx:JSON.parse(fx),keep:!!keep||!c.eqbak.length};c.eqbak.unshift(snap);
 /* au plus 8 sauvegardes automatiques ; la toute première (état d'origine) et les sauvegardes demandées par l'administrateur ne sont jamais écrasées */
 const auto=c.eqbak.filter(x=>!x.keep);while(auto.length>8){const o=auto.pop();c.eqbak.splice(c.eqbak.indexOf(o),1)}return snap}
function eqExport(){const c=cx();return JSON.stringify({app:"HAMMER",type:"corrections-equipement",v:1,at:new Date().toISOString(),eq:c.eq||{},eqs:c.eqs||{},fx:c.fx||{}},null,1)}
function eqRestore(id){const c=cx(),s=(c.eqbak||[]).find(x=>x.id===id);if(!s)return"Sauvegarde introuvable.";eqBackup("avant restauration",true);
 const wfx=s.fx!==undefined;cxEdit("Sauvegarde du "+new Date(s.at).toLocaleString("fr-FR")+" restaurée",{eqrestore:id},wfx?[["cx","eq"],["cx","eqs"],["cx","fx"]]:[["cx","eq"],["cx","eqs"]],()=>{c.eq=JSON.parse(JSON.stringify(s.eq||{}));c.eqs=JSON.parse(JSON.stringify(s.eqs||{}));if(wfx)c.fx=JSON.parse(JSON.stringify(s.fx||{}))});eqChanged();return""}
/* import d'un fichier exporté : FUSION seulement. Un groupe de fiches déjà corrigé localement n'est jamais remplacé (conflit signalé) ; une sauvegarde est faite avant ; annulable. */
function eqImport(text){let o;try{o=JSON.parse(text)}catch(e){return{err:"Fichier illisible."}}
 if(!o||o.type!=="corrections-equipement"||typeof o.eq!=="object"||o.eq===null)return{err:"Ce fichier n'est pas une sauvegarde de corrections d'équipement HAMMER."};
 const c=cx(),add=[],same=[],conf=[];Object.keys(o.eq).forEach(g=>{const n=o.eq[g];if(!n||typeof n!=="object")return;if(!c.eq||!c.eq[g])add.push(g);else if(JSON.stringify(c.eq[g])===JSON.stringify(n))same.push(g);else conf.push(g)});
 const addS=Object.keys(o.eqs||{}).filter(id=>o.eqs[id]&&typeof o.eqs[id]==="object"&&!(c.eqs||{})[id]);
 const addF=[];Object.keys(o.fx||{}).forEach(id=>{const n=o.fx[id];if(!n||typeof n!=="object")return;if(!c.fx||!c.fx[id])addF.push(id);else if(JSON.stringify(c.fx[id])===JSON.stringify(n))same.push("fx:"+id);else conf.push("fx:"+id)});
 const res={err:"",added:add.length,addedS:addS.length,addedFx:addF.length,same:same.length,conflicts:conf.length};if(!add.length&&!addS.length&&!addF.length)return res;
 eqBackup("avant import d'un fichier",true);
 cxEdit("Import de corrections d'équipement : "+add.length+" groupe"+(add.length>1?"s":"")+" de fiches, "+addS.length+" règle"+(addS.length>1?"s":"")+" commune"+(addS.length>1?"s":"")+", "+addF.length+" fiche"+(addF.length>1?"s":"")+" d'effets d'équipement",{eqimport:1},[["cx","eq"],["cx","eqs"],["cx","fx"]],()=>{c.eq=c.eq||{};c.eqs=c.eqs||{};c.fx=c.fx||{};add.forEach(g=>{c.eq[g]=JSON.parse(JSON.stringify(o.eq[g]))});addS.forEach(id=>{c.eqs[id]=JSON.parse(JSON.stringify(o.eqs[id]))});addF.forEach(id=>{c.fx[id]=JSON.parse(JSON.stringify(o.fx[id]))})});eqChanged();return res}
/* corrections dont le texte officiel a changé (mise à jour de la bibliothèque) : elles ne s'appliquent plus mais ne sont JAMAIS effacées ; l'administrateur les rattache à la nouvelle version */
function eqOrphans(){const c=cx(),out=[];
 Object.keys(c.eq||{}).forEach(g=>{const d=c.eq[g];if(!d||d.moved)return;if(!(Object.keys(d.assoc||{}).length||(d.rel||[]).length||Object.keys(d.names||{}).length))return;
  /* une fiche connue de cet enregistrement dont le texte n'a plus la même empreinte : ses corrections ne s'appliquent plus (même si une fiche jumelle au texte inchangé les utilise toujours) */
  const cands=(d.ids||[]).map(id=>D.byId[id]).filter(u=>u&&eqHas(u)&&eqGid(u)!==g);if(cands.length)out.push({gid:g,d,cands})});return out}
const eqOrphansFor=u=>eqOrphans().filter(o=>o.cands.some(x=>x.id===u.id));
function eqReattach(u,oldGid){const c=cx(),o=(c.eq||{})[oldGid];if(!o)return"Corrections introuvables.";const gid=eqGid(u);if(gid===oldGid)return"";
 const cur=c.eq&&c.eq[gid];if(cur&&(Object.keys(cur.assoc||{}).length||(cur.rel||[]).length||Object.keys(cur.names||{}).length))return"Cette version de la fiche a déjà ses propres corrections : rien n'est remplacé.";
 eqBackup("avant rattachement",true);const w=u.wp||{};
 cxEdit("Corrections rattachées à la version actuelle de « "+tName(u.n).t+" »",{unit:u.id,eq:gid},[["cx","eq",gid],["cx","eq",oldGid]],()=>{const copy=JSON.parse(JSON.stringify(o));copy.ids=[u.id];copy.txt={loadout:w.loadout||"",opt:(w.opt||[]).slice()};copy.from=oldGid;c.eq[gid]=copy;c.eq[oldGid]=Object.assign({},o,{moved:{to:gid,at:Date.now()}})});eqChanged();return""}
/* écriture d'une correction de fiche : sauvegarde, historique (anciennes et nouvelles valeurs), puis moteur rechargé. fn(d,c) peut aussi écrire dans cx.eqs si sid est donné */
function eqSet(u,label,fn,sid,noLocal){const gid=eqGid(u),c=cx(),w=u.wp||{};let res;const paths=noLocal?[]:[["cx","eq",gid]];if(sid)paths.push(["cx","eqs",sid]);eqBackup("avant modification");
 cxEdit(label,{unit:u.id,eq:gid,eqs:sid||null},paths,()=>{let d=null;if(!noLocal){d=c.eq[gid]=c.eq[gid]||{v:1,ids:[],assoc:{},names:{},rel:[]};d.assoc=d.assoc||{};d.names=d.names||{};d.rel=d.rel||[];if(!(d.ids||[]).includes(u.id))(d.ids=d.ids||[]).push(u.id);d.txt={loadout:w.loadout||"",opt:(w.opt||[]).slice()}}if(sid&&!c.eqs)c.eqs={};res=fn(d,c)});eqChanged();return res}
function eqAssoc(u,key,name,wid,none){const ent=eqWeapons(u),e=wid?ent.find(x=>x.id===wid):null;if(wid&&!e)return"Cette arme n'existe pas dans la fiche.";
 eqSet(u,none?"« "+name+" » : équipement sans profil":"Association « "+name+" » → « "+(e?e.name:"")+" »",d=>{d.assoc[key]={n:name,w:none?null:wid,none:!!none,at:Date.now()}});return""}
function eqUnassoc(u,key){const d=eqData(u),a=d&&d.assoc&&d.assoc[key];if(!a)return"";eqSet(u,"Association supprimée : « "+a.n+" »",d=>{delete d.assoc[key]});return""}
/* « laisser comme ça » : l'administrateur a vu la phrase que HAMMER ne lit pas et décide de ne rien écrire (mémorisé pour cette fiche et ses fiches identiques) */
function eqSeen(u,idx,on){const sn=eqSents(u).find(z=>z.i===idx);if(!sn)return"Phrase introuvable.";
 eqSet(u,on?"Phrase laissée telle quelle (option "+(idx+1)+")":"Phrase à revoir (option "+(idx+1)+")",d=>{d.seen=d.seen||{};if(on)d.seen[sn.k]=Date.now();else delete d.seen[sn.k]});return""}
function eqSeenAll(u,A){const ks=(A.unread||[]).filter(z=>!z.seen&&z.sk);if(!ks.length)return 0;
 eqSet(u,"Phrases laissées telles quelles ("+ks.length+")",d=>{d.seen=d.seen||{};ks.forEach(z=>{d.seen[z.sk]=Date.now()})});return ks.length}
/* arme créée à la main pour cette fiche : les fiches au texte identique la reçoivent aussi (référence partagée, sans copie) */
function eqShareWeapon(u,wname){const c=cx(),refs=((c.w||{})[u.id]||{}).ref||[],wid=refs[refs.length-1];if(!wid)return[];const k=nk(wgk(wname)),done=[];
 eqTwins(u).forEach(t=>{if([...(t.rw||[]),...(t.mw||[])].some(w=>nk(wgk(cxWn(w)))===k))return;if((((c.w||{})[t.id]||{}).ref||[]).includes(wid))return;
  cxEdit("Arme « "+wname+" » partagée avec « "+tName(t.n).t+" » (fiche au texte identique)",{unit:t.id,wid},[["cx","w",t.id]],()=>{c.w=c.w||{};c.w[t.id]=c.w[t.id]||{};c.w[t.id].ref=(c.w[t.id].ref||[]).concat([wid])});done.push(t.id)});
 if(done.length){try{cxReapply(done)}catch(_){}}return done}
/* après la création (ou la recherche) d'une arme : le nom du texte est relié à cette arme, et les fiches identiques la reçoivent */
function eqAfterWeapon(u,pre,wname,shared){let msg="";try{EQWM.delete(u);eqTwins(u).forEach(t=>EQWM.delete(t));eqChanged();
  const k=nk(wgk(wname)),e=eqWeapons(u).find(z=>z.id==="e|"+k);if(!e)return"";
  const m=eqAssoc(u,pre.key,pre.n,e.id,false);if(m)return m;
  let n=0;if(!shared){n=eqShareWeapon(u,wname).length}EQWM.delete(u);eqTwins(u).forEach(t=>EQWM.delete(t));eqChanged();
  msg="✓ C'est noté : « "+String(pre.n).replace(/\*+$/,"")+" » = « "+eqDisp(e.name)+" »."+(n?" La fiche d'arme est aussi ajoutée à "+n+" fiche"+(n>1?"s":"")+" identique"+(n>1?"s":"")+".":"")}catch(err){msg="⚠ "+(err&&err.message||"erreur")}return msg}
const eqTwinNote=(u,pl)=>{try{const n=eqTwins(u).length;return n?" Elle vaut aussi pour "+n+" fiche"+(n>1?"s":"")+" au texte identique.":(pl?" Elle s'applique partout (configurateur, listes, validateur).":"")}catch(_){return""}};
/* nom saisi à partir du texte : doit se trouver réellement dans la phrase choisie */
function eqAddName(u,frag,o){frag=String(frag||"").replace(/\s+/g," ").trim().replace(/^[\s,;:.()]+|[\s,;:.()]+$/g,"");if(!frag)return"Sélectionne un nom dans le texte.";
 const t=String(((u.wp||{}).opt||[])[o]||"").replace(/\*\*/g,"").replace(/\s+/g," ");if(!t||!t.toLowerCase().includes(frag.toLowerCase()))return"Ce nom ne figure pas dans la phrase choisie.";
 const key=nk(frag);if(!key)return"Nom invalide.";const N=EQE.names(u);if(N&&N.names.some(x=>x.key===key&&!x.man))return"Ce nom est déjà détecté dans le texte.";
 eqSet(u,"Nom ajouté depuis le texte : « "+frag+" »",d=>{d.names[key]={n:frag,o,at:Date.now()}});return""}
/* l'administrateur confirme qu'une association entre un équipement de type bouclier et une arme est voulue : elle n'est plus signalée */
function eqKeepGear(u,key){const d=eqData(u),a=d&&d.assoc&&d.assoc[key];if(!a)return"Association introuvable.";eqSet(u,"Association conservée (équipement sans profil relié à une arme, confirmé) : « "+a.n+" »",d=>{if(d.assoc[key])d.assoc[key].gk=1});return""}
function eqDelName(u,key){const d=eqData(u);if(!d||!d.names||!d.names[key])return"";eqSet(u,"Nom retiré : « "+d.names[key].n+" »",d=>{delete d.names[key];delete d.assoc[key]});return""}
const eqRid=()=>"r"+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
/* contrôle d'une restriction avant enregistrement (type, armes de la fiche, portée) */
function eqCheckRel(u,r){const ent=eqWeapons(u),ids=new Set(ent.map(x=>x.id)),A=(r.a||[]).filter(Boolean),B=(r.b||[]).filter(Boolean),M=EQE.model(u);
 if(!r.t||!EQR[r.t])return"Choisis le type de restriction.";
 if(r.t==="alw"){const S=(r.sets||[]).map(s=>(s||[]).filter(Boolean)).filter(s=>s.length);if(!S.length)return"Ajoute au moins une combinaison autorisée.";if(S.flat().some(x=>!ids.has(x)))return"Une arme choisie n'existe pas dans la fiche.";if(new Set(S.flat()).size<2)return"Il faut au moins deux armes différentes pour définir des combinaisons.";
  const keys=S.map(s=>[...new Set(s)].sort().join("+"));if(new Set(keys).size!==keys.length)return"Deux combinaisons sont identiques."}
 else{if(!A.length)return"Choisis la première arme.";if([...A,...B].some(x=>!ids.has(x)))return"Une arme choisie n'existe pas dans la fiche.";if(A.some(x=>B.includes(x)))return"Une arme ne peut pas être dans les deux listes."}
 if(["inc","req","rep","exc","fbd"].includes(r.t)&&!B.length)return r.t==="exc"?"Choisis au moins une autre arme pour le choix exclusif.":r.t==="fbd"?"Choisis au moins deux armes pour la combinaison interdite.":"Choisis au moins une autre arme concernée.";
 if(r.t==="cnd"){const cs=r.conds||[];if(!cs.length)return"Ajoute au moins une condition.";for(const c of cs){if(c.t==="size"){if(!(+c.n>0))return"L'effectif de la condition doit être un nombre."}else if(!c.w||!ids.has(c.w))return"Choisis l'arme de chaque condition.";else if(c.w===A[0])return"Une condition ne peut pas viser l'arme elle-même."}}
 if(r.t==="qty"){const mn=r.min===""||r.min==null?null:+r.min,mx=r.max===""||r.max==null?null:+r.max;if(mn==null&&mx==null)return"Indique un minimum ou un maximum.";if((mn!=null&&!(mn>=0))||(mx!=null&&!(mx>=0)))return"Les quantités doivent être des nombres.";if(mn!=null&&mx!=null&&mn>mx)return"Le minimum ne peut pas dépasser le maximum.";if(r.per&&!(+r.per>0))return"Le nombre de figurines doit être un nombre."}
 const sc=r.sc||"unit";
 if(sc==="model"){const tk=new Set(((M&&M.types)||[]).map(t=>t.k)),ty=(r.ty||[]).filter(Boolean);if(!ty.length)return"Choisis au moins une figurine.";if(ty.some(k=>!tk.has(k)))return"Une figurine choisie n'existe pas dans cette fiche."}
 if(sc==="common"){if(r.t==="fbd"||r.t==="alw")return"Une règle sur des combinaisons d'équipements reste propre à la fiche : elle ne peut pas être commune.";if((r.ty||[]).length)return"Une règle propre à une figurine ne peut pas être commune.";if(r.o==null||r.o===""||!eqSents(u).some(s=>s.i===+r.o))return"Pour une règle commune, choisis la phrase d'option d'origine : c'est elle qui prouve que la règle est la même dans les autres fiches."}
 const d=eqData(u),key=x=>JSON.stringify([x.t,x.a||[],x.b||[],x.conds||[],!!x.any,x.min==null||x.min===""?null:+x.min,x.max==null||x.max===""?null:+x.max,x.per?+x.per:null,x.sc==="model"?(x.ty||[]).slice().sort():null,x.sets||null]);
 const me=key(Object.assign({},r,{a:A,b:B,conds:r.conds||[],sc:sc}));const same=((d&&d.rel)||[]).find(x=>x.id!==r.id&&(!r.sid||x.sid!==r.sid)&&x.t===r.t&&key(Object.assign({},x,{sc:x.sc||"unit"}))===me);if(same)return"Cette restriction existe déjà.";return""}
/* enregistrement d'une restriction : locale (cette fiche / certaines figurines / combinaison) ou commune (partagée) */
function eqRecOf(u,r){const ent=eqWeapons(u),M=EQE.model(u),sc=r.sc||"unit",sets=r.t==="alw"?(r.sets||[]).map(s=>[...new Set(s.filter(Boolean))]).filter(s=>s.length):null;
 let A=(r.a||[]).filter(Boolean),B=(r.b||[]).filter(Boolean);if(r.t==="alw"){const un=[...new Set(sets.flat())];A=[un[0]];B=un.slice(1)}
 const ty=sc==="model"?(r.ty||[]).filter(Boolean):[],tn=ty.map(k=>{const t=((M&&M.types)||[]).find(x=>x.k===k);return t?t.name:k});
 const sent=eqSents(u).find(s=>s.i===(r.o==null||r.o===""?-1:+r.o));
 const rec={id:r.id||eqRid(),t:r.t,a:[A[0]],b:B.slice(),any:r.t==="req"?!!r.any:false,conds:r.t==="cnd"?(r.conds||[]).map(c=>c.t==="size"?{t:"size",op:c.op==="<="?"<=":">=",n:+c.n}:{t:"w",has:!!c.has,w:c.w}):[],min:r.t==="qty"&&r.min!==""&&r.min!=null?+r.min:null,max:r.t==="qty"&&r.max!==""&&r.max!=null?+r.max:null,per:r.t==="qty"&&r.per?+r.per:null,o:r.o==null||r.o===""?null:+r.o,note:String(r.note||"").trim(),at:Date.now()};
 if(sets)rec.sets=sets;if(sc!=="unit")rec.sc=sc;if(ty.length){rec.ty=ty;rec.tn=tn}if(sent)rec.sh=sent.k;
 const sg={};eqRelIds(rec).forEach(w=>{const e=ent.find(x=>x.id===w);if(e)sg[w]=e.sig});rec.sg=sg;if(r.sid)rec.sid=r.sid;return rec}
function eqSaveRel(u,r){const m=eqCheckRel(u,r);if(m)return m;const ent=eqWeapons(u),rec=eqRecOf(u,r),sc=r.sc||"unit";
 if(sc==="common"){/* règle commune : un enregistrement partagé (cx.eqs). Une copie locale existante de la fiche est conservée telle quelle (seulement marquée) */
  const sent=eqSents(u).find(s=>s.i===+r.o),sid=r.sid||("s"+Date.now().toString(36)+Math.random().toString(36).slice(2,4)),old=(cx().eqs||{})[sid]||null;eqBackup("avant partage d'une règle commune",true);
  /* la signature de référence d'une arme déjà dans la règle ne change jamais ; seules les armes ajoutées prennent la signature de cette fiche */
  if(old&&old.sg)Object.keys(rec.sg).forEach(w=>{if(old.sg[w])rec.sg[w]=old.sg[w]});
  const S=Object.assign({},rec,{id:sid,sh:sent.k,st:sent.t.slice(0,200),nm:Object.assign({},old&&old.nm||{},Object.fromEntries(eqRelIds(rec).map(w=>[w,eqRelName(w,ent)]))),from:old?old.from:{unit:u.id,gid:eqGid(u),name:u.n},ex:Array.isArray(r.exclude)?r.exclude.slice():old?(old.ex||[]).slice():[],force:Array.isArray(r.force)?r.force.slice():old?(old.force||[]).slice():[],sc:"common"});delete S.sid;
  const dl=eqData(u),hasLocal=!!(dl&&(dl.rel||[]).some(x=>(r.id&&x.id===r.id)||x.sid===sid));/* aucun enregistrement local n'est créé pour la fiche si elle n'a pas de copie à marquer */
  eqSet(u,(old?"Règle commune modifiée : ":"Règle commune créée : ")+eqRelText(rec,ent),(d,c)=>{c.eqs[sid]=S;
   if(d){const i=d.rel.findIndex(x=>(r.id&&x.id===r.id)||x.sid===sid);if(i>=0)d.rel[i]=Object.assign({},d.rel[i],{sid,sc:"common"})}},sid,!hasLocal);return""}
 /* restriction locale (si elle était commune : la fiche s'en détache, les autres fiches la gardent) */
 const wasSid=r.sid||null;if(wasSid){delete rec.sid}
 eqSet(u,(r.id?"Restriction modifiée : ":"Restriction ajoutée : ")+eqRelText(rec,ent),(d,c)=>{const i=d.rel.findIndex(x=>x.id===rec.id);if(i>=0)d.rel[i]=rec;else d.rel.push(rec);if(wasSid&&c.eqs&&c.eqs[wasSid]){const S=c.eqs[wasSid];S.ex=S.ex||[];eqGrp(u).forEach(id=>{if(!S.ex.includes(id))S.ex.push(id)})}},wasSid);return""}
function eqDelRel(u,id){const d=eqData(u),r=d&&(d.rel||[]).find(x=>x.id===id);if(!r)return"";eqSet(u,"Restriction supprimée : "+eqRelText(r,eqWeapons(u)),d=>{d.rel=d.rel.filter(x=>x.id!==id)});return""}
/* fiches concernées par une phrase d'option + des armes : vérifiées (identifiant ET signature), profil différent, arme absente */
function eqCandidates(u,rel){const oi=rel.o==null||rel.o===""?-1:+rel.o,sent=rel.sh||(eqSents(u).find(s=>s.i===oi)||{}).k;if(!sent)return[];const ids=eqRelIds(rel),src=new Map(eqWeapons(u).map(e=>[e.id,e])),sg={};ids.forEach(w=>{if(rel.sg&&rel.sg[w])sg[w]=rel.sg[w];else{const e=src.get(w);if(e)sg[w]=e.sig}});
 return D.units.filter(x=>x!==u&&eqHas(x)&&eqSents(x).some(s=>s.k===sent)).map(x=>{const by=new Map(eqWeapons(x).map(e=>[e.id,e])),miss=[],diff=[];ids.forEach(w=>{const e=by.get(w);if(!e)miss.push(w);else if(sg[w]&&e.sig!==sg[w])diff.push(w)});return{u:x,st:miss.length?"miss":diff.length?"diff":"ok",miss,diff,twin:eqGid(x)===eqGid(u)}})}
/* rendre commune une restriction locale existante (migration progressive : la copie locale est conservée, rien n'est perdu) */
function eqMigrate(u,relId,o){o=o||{};const d=eqData(u),r=d&&(d.rel||[]).find(x=>x.id===relId);if(!r)return"Restriction introuvable.";if(r.sid)return"Cette restriction est déjà commune.";
 return eqSaveRel(u,Object.assign({},r,{sc:"common",exclude:o.exclude||[],force:o.force||[]}))}
function eqSharedSet(u,sid,label,fn){const S=(cx().eqs||{})[sid];if(!S)return"Règle commune introuvable.";eqBackup("avant modification d'une règle commune",true);eqSet(u,label,(d,c)=>fn(c.eqs[sid],c),sid,true);return""}
/* « détacher » = la fiche garde son comportement actuel sous forme d'une copie locale figée, mais ne suit plus les changements de la règle commune */
function eqDetach(u,sid){const S=(cx().eqs||{})[sid];if(!S)return"Règle commune introuvable.";const ent=eqWeapons(u);eqBackup("avant détachement d'une règle commune",true);
 eqSet(u,"Fiche détachée d'une règle commune : « "+tName(u.n).t+" »",(d,c)=>{const T=c.eqs[sid],gp=eqGrp(u);T.ex=T.ex||[];gp.forEach(id=>{if(!T.ex.includes(id))T.ex.push(id)});T.force=(T.force||[]).filter(x=>!gp.includes(x));
  if(!d.rel.some(x=>x.sid===sid||x.detached===sid)){const cp=JSON.parse(JSON.stringify(T));["id","sid","from","ex","force","st","nm"].forEach(k=>delete cp[k]);cp.id=eqRid();cp.detached=sid;cp.at=Date.now();delete cp.sc;const si=eqSents(u).find(z=>z.k===T.sh);cp.o=si?si.i:null;if(!eqRelIds(cp).every(w=>ent.some(e=>e.id===w)))return;d.rel.push(cp)}
  else{const i=d.rel.findIndex(x=>x.sid===sid);if(i>=0){const x=Object.assign({},d.rel[i]);delete x.sid;delete x.sc;x.detached=sid;d.rel[i]=x}}},sid);return""}
/* « ne pas appliquer » : l'administrateur a vu la différence de profil et décide que la règle ne vaut pas pour cette fiche (aucune copie n'est créée) */
const eqExclude=(u,sid)=>eqSharedSet(u,sid,"Règle commune non appliquée à « "+tName(u.n).t+" » (décision de l'administrateur)",S=>{S.ex=S.ex||[];if(!S.ex.includes(u.id))S.ex.push(u.id);S.force=(S.force||[]).filter(x=>x!==u.id)});
const eqReattachShared=(u,sid)=>eqSharedSet(u,sid,"Fiche de nouveau soumise à une règle commune : « "+tName(u.n).t+" »",S=>{const gp=eqGrp(u);S.ex=(S.ex||[]).filter(x=>!gp.includes(x))});
const eqForce=(u,sid,on)=>eqSharedSet(u,sid,(on?"Règle commune appliquée malgré un profil d'arme différent : « ":"Règle commune non appliquée à « ")+tName(u.n).t+" »",S=>{S.force=(S.force||[]).filter(x=>x!==u.id);if(on)S.force.push(u.id)});
/* suppression pour toutes les fiches : la règle partagée disparaît ; une copie locale qui existait déjà sur une fiche (migration d'une restriction existante) est CONSERVÉE comme restriction propre à cette fiche. Sauvegarde + historique : tout est restaurable. */
function eqDelShared(u,sid){const c=cx(),S=(c.eqs||{})[sid];if(!S)return"Règle commune introuvable.";eqBackup("avant suppression d'une règle commune",true);
 const gs=Object.keys(c.eq||{}).filter(g=>((c.eq[g]||{}).rel||[]).some(x=>x.sid===sid)),gid=eqGid(u),paths=[["cx","eqs",sid]];gs.forEach(g=>paths.push(["cx","eq",g]));
 cxEdit("Règle commune supprimée : "+eqRelText(S,eqWeapons(u)),{unit:u.id,eq:gid,eqs:sid},paths,()=>{delete c.eqs[sid];gs.forEach(g=>{const d=c.eq[g];d.rel=(d.rel||[]).map(x=>{if(x.sid!==sid)return x;const y=Object.assign({},x);delete y.sid;delete y.sc;y.fromCommon=sid;return y})})});eqChanged();return""}
/* fiches concernées par une règle commune : vérifiées, profil différent (approuvées ou non), arme absente, détachées */
function eqSharedCount(S){const r={ok:0,diff:0,miss:0,ex:0,forced:0,total:0};D.units.forEach(x=>{if(!eqHas(x)||!eqSents(x).some(s=>s.k===S.sh))return;const by=new Map(eqWeapons(x).map(e=>[e.id,e]));let miss=0,diff=0;eqRelIds(S).forEach(w=>{const e=by.get(w);if(!e)miss++;else if(S.sg&&S.sg[w]&&e.sig!==S.sg[w])diff++});r.total++;if((S.ex||[]).includes(x.id))r.ex++;else if(miss)r.miss++;else if(diff){r.diff++;if((S.force||[]).includes(x.id))r.forced++}else r.ok++});return r}
/* bloc lisible pour les fiches (bibliothèque, configurateur) : ce que l'administrateur a corrigé */
function eqSummaryHtml(lib){try{const d=eqData(lib),sh=eqSharedFor(lib).filter(x=>x.ap),has=d&&(Object.keys(d.assoc||{}).length||(d.rel||[]).length);let fxl=[];try{fxl=fxResolve(lib).cands.filter(c=>c.rec)}catch(_){}if(!has&&!sh.length&&!fxl.length)return"";const ent=eqWeapons(lib),as=Object.keys((d&&d.assoc)||{}).map(k=>d.assoc[k]).filter(a=>a&&a.w),ids=new Set(sh.map(x=>x.S.id)),rs=((d&&d.rel)||[]).filter(r=>!(r.sid&&ids.has(r.sid)));
 const tag=r=>r.sc==="model"?" ["+eqScopeText(r)+"]":"";
 return`<div class="bib-nw" style="margin-top:8px"><b>🛠 Équipement corrigé dans L'Administratum</b>${as.length?`<div class="bib-meta">Noms précisés : ${as.map(a=>E(eqDisp(a.n))+" → "+E(eqRelName(a.w,ent))).join(" · ")}</div>`:""}${rs.map(r=>`<div class="bib-meta">• ${E(eqRelText(r,ent))}${E(tag(r))}</div>`).join("")}${sh.map(x=>`<div class="bib-meta">• ${E(eqRelText(x.S,ent))} <i>(règle commune${x.forced?", approuvée malgré un profil différent":""})</i></div>`).join("")}${fxl.length?`<div class="bib-meta">Effets d'équipement : ${fxl.map(c=>E(eqDisp(c.eq.n))+" → "+E(fxLabel(c.a))+(c.st==="ko"?" (refusé)":"")).join(" · ")}</div>`:""}</div>`}catch(_){return""}}
/* outils de test */
window.EQADM={cands:eqCands,gearOk:eqGearOk,keepGear:eqKeepGear,exclude:eqExclude,importData:eqImport,sig:eqWeapons,sents:eqSents,sharedFor:eqSharedFor,candidates:eqCandidates,migrate:eqMigrate,detach:eqDetach,reattachShared:eqReattachShared,force:eqForce,delShared:eqDelShared,backup:eqBackup,restore:eqRestore,exportData:eqExport,orphans:eqOrphans,reattach:eqReattach,level:eqLevel,sz:u=>(sizesOf(u,1)[0]||{}).n,lb:lckBase,gid:eqGid,twins:eqTwins,weapons:eqWeapons,analyse:eqAnalyse,assoc:eqAssoc,unassoc:eqUnassoc,addName:eqAddName,delName:eqDelName,saveRel:eqSaveRel,delRel:eqDelRel,relText:eqRelText,data:eqData,problems:eqRelProblems,undo:u=>cxUndo(u),hist:()=>cx().hist};

/* ===== interface : Administratum → Recherche → fiche d'unité → Options d'équipement ===== */
function eqCss(){if(document.getElementById("eqcss"))return;const s=document.createElement("style");s.id="eqcss";s.textContent=`.eqt{white-space:pre-wrap;line-height:1.5;padding:6px 8px;border-left:3px solid #b8902f;background:#8881;border-radius:4px}.eqt.wo{line-height:2.1}.eqw{display:inline-block;padding:2px 5px;margin:1px;border:1px dashed #8888;border-radius:6px;cursor:pointer;min-height:28px}.eqw.on{background:#c9a227;color:#17120a;border-style:solid}
.eqo{border:1px solid #8884;border-radius:10px;padding:8px;margin:8px 0}.eqn{border:1px solid #8884;border-radius:10px;padding:8px;margin:6px 0}.eqn.ok{border-color:#55c46e88}.eqn.warn{border-color:#e0a030}.eqn.bad{border-color:#e05555}
.eqs{font-size:13px;margin:2px 0 4px}.eqs.ok{color:#55c46e}.eqs.warn{color:#e0a030}.eqs.bad{color:#e05555}.eqch{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.eqch .b{min-height:36px;padding:2px 10px;font-size:14px}.eqch .b.ok{border-color:#55c46e}.eqch .b.warn{border-color:#e0a030}.eqch .b.bad{border-color:#e05555}
.eqr{border:1px solid #b8902f88;border-radius:10px;padding:8px;margin:6px 0}.eqr.bad{border-color:#e05555}.eqf select,.eqf input[type=text],.eqf input[type=number]{width:100%;box-sizing:border-box;font-size:16px;margin-top:2px}.eqf .eqck{display:flex;align-items:center;gap:8px;min-height:40px}.eqf .eqck input{width:22px;height:22px;flex:none}.eqc{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 0;border-bottom:1px dotted #8884}.eqsm{min-height:36px!important;padding:2px 10px!important;font-size:14px!important}.eqsec{margin:14px 0 4px;font-weight:700;color:#e8c868}.eqgd{margin:6px 0;padding:8px;border-radius:8px;background:#55c46e18}.eqlv{margin:6px 0;padding:8px;border-radius:8px}.eqbd{display:inline-block;font-size:12px;padding:1px 7px;margin-left:6px;border-radius:9px;border:1px solid #8886;vertical-align:middle}.eqbd.c{border-color:#55a0e0;color:#7fb8ec}.eqbd.m{border-color:#c07be0;color:#d2a0ea}.eqcl{max-height:300px;overflow:auto;border:1px solid #8883;border-radius:8px;padding:4px 8px;margin:4px 0}
.eqhd{border-radius:12px;padding:12px 14px;margin:8px 0 12px;border:1px solid #8884}.eqhd.ok{background:#55c46e1f;border-color:#55c46e88}.eqhd.warn{background:#e0a0301f;border-color:#e0a030aa}.eqhd b{display:block;font-size:17px;line-height:1.3}.eqhd span{display:block;font-size:14px;margin-top:3px;opacity:.92}
.eqq{border:1px solid #8884;border-left:5px solid #e0a030;border-radius:14px;padding:12px;margin:10px 0;background:#8881}.eqq.none{border-left-color:#e08a2c}.eqq.fx{border-left-color:#c9a227}.eqq.gear,.eqq.rule{border-left-color:#e05555}.eqq.info{border-left-color:#5a8fd0;background:#5a8fd012}
.eqtag{font-size:11px;letter-spacing:.06em;text-transform:uppercase;opacity:.75;font-weight:700;margin-bottom:5px}.eqh{font-size:17px;line-height:1.3}.eqask{font-size:16px;line-height:1.45;margin:8px 0}.eqquote{font-size:13.5px;line-height:1.45;padding:7px 9px;border-left:3px solid #b8902f;background:#8881;border-radius:4px;margin:8px 0}.eqquote mark{background:#c9a22755;color:inherit;padding:0 2px;border-radius:3px;font-weight:700}
.eqa{display:flex;flex-direction:column;gap:8px;margin-top:10px}.eqa .b{width:100%;min-height:46px;text-align:left;padding:8px 14px;font-size:15px;line-height:1.25}
.eqpick .eqch{flex-direction:column}.eqpick .eqch .b{width:100%;justify-content:flex-start;text-align:left;min-height:44px}.eqbig{margin:12px 0}.eqbig>summary{font-size:16px;padding:6px 2px;cursor:pointer}.eqlv{margin:6px 0;font-size:14px}.eqlv.ok{color:#55c46e}.eqlv.warn{color:#e0a030}.eqlv.bad{color:#e05555}.fxmore>summary,.fxmoreopts>summary{cursor:pointer;padding:4px 0}
.eqsteps{display:flex;gap:6px;margin:6px 0 8px}.eqstp{flex:1;border:1px solid #8886;border-radius:12px;background:transparent;color:inherit;padding:6px 4px;min-height:58px;display:flex;flex-direction:column;align-items:center;gap:1px;font:inherit;cursor:pointer}.eqstp i{font-style:normal;font-weight:700;width:22px;height:22px;line-height:22px;border-radius:50%;background:#8883;text-align:center;font-size:13px}.eqstp span{font-size:13px;font-weight:700}.eqstp small{font-size:11px;opacity:.9}.eqstp.on{border-color:#c9a227;background:#c9a22722}.eqstp.ok small{color:#55c46e}.eqstp.todo small{color:#e0a030}.eqstp.todo i{background:#e0a03055}
.eqsth{font-size:18px;margin:12px 0 4px}.eqint{font-size:15px;line-height:1.5;margin:6px 0}.eqleg{margin:2px 0 8px}
.eqg{border:1px solid #8884;border-radius:14px;padding:10px;margin:10px 0}.eqg.todo{border-color:#e0a030aa}.eqgh{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px}.eqg .eqq{margin:10px 0 0;border-radius:10px}.eqg .eqfr{margin-top:4px}
.eqm{background:#55c46e33;color:inherit;padding:0 2px;border-radius:3px;font-weight:600}.eqm.todo{background:#e0a03066}
.eqchip{min-height:40px;padding:2px 12px;font-size:14px}.eqchip.on{border-color:#c9a227;background:#c9a22722}
.eqalt{margin-top:8px;padding-top:8px;border-top:1px dashed #8886}
.eqnav{position:sticky;bottom:0;background:var(--card,#1b1b20);padding:6px 0;margin-top:14px;z-index:2;border-top:1px solid #8884}.eqnav .b{flex:1;min-height:46px;font-size:16px}
`;document.head.appendChild(s)}
function eqSt(ed){return ed.eq=ed.eq||{pick:null,wo:null,sel:null,f:null,msg:"",nin:"",bk:false}}
const eqPillT=(x,ent)=>{const dn=e=>E(eqDisp(e.name));return x.st==="assoc"&&x.gear?["bad","⚠ Associé à « "+dn(x.e)+" » : un équipement de ce genre (bouclier, étendard, drone…) n'a normalement pas de profil d'arme — vérifie que c'est bien voulu"]:x.st==="assoc"?["ok","✓ Ta réponse : c'est « "+dn(x.e)+" »"]:x.st==="auto"?["ok","✓ Reconnu : « "+dn(x.e)+" »"+(x.prov==="plural"?" (pluriel / singulier)":x.prov==="alias"?" (variante de nom connue)":" (même nom)")]:x.st==="paid"?["ok","✓ Équipement payant connu"]:x.st==="fx"?["ok","✓ Équipement connu (sans profil d'arme)"]:x.st==="nowpn"?["ok","✓ Ta réponse : ce n'est pas une arme"]:x.st==="fxe"?["ok","✓ Équipement sans profil d'arme — effet reconnu : "+E(x.fx.labels.join(" · "))]:x.st==="fxq"?["warn","? Équipement sans profil d'arme — effet à vérifier : "+E(x.fx.labels.join(" · "))+" (rien n'est appliqué tant que tu ne confirmes pas)"]:x.st==="fxk"?["ok","✓ Équipement sans profil d'arme — effet refusé par toi ("+E(x.fx.labels.join(" · "))+") : aucune caractéristique n'est apportée"]:x.st==="fxn"?["ok","✓ Équipement sans profil d'arme — une aptitude de même nom est conservée telle quelle (aucune valeur lisible)"]:x.st==="maybe"?["warn","? Incertain : « "+dn(x.e)+" » proposée (rien n'est appliqué tant que tu ne confirmes pas)"]:x.st==="missing"?["bad","⚠ L'arme choisie n'existe plus dans la fiche"]:x.sentence?["bad","⚠ Non associé — ce texte ressemble à une phrase (ou à plusieurs armes à la fois), pas à un nom d'arme : choisis l'arme toi-même"]:["bad","⚠ Non associé"]};
function eqOptText(u,i){return String(((u.wp||{}).opt||[])[i]||"")}
function eqTokens(raw){return raw.split(/(\s+)/).filter(x=>x!==""&&!/^\s+$/.test(x))}
function eqTextHtml(u,i,s){const raw=eqOptText(u,i).replace(/\*\*/g,"");if(s.wo!==i)return`<div class="eqt">${E(raw)}</div>`;let k=0;const sel=s.sel&&s.sel.o===i?s.sel:null;
 const html=raw.split(/(\s+)/).map(tok=>{if(!tok)return"";if(/^\s+$/.test(tok))return tok.indexOf("\n")>=0?"<br>":" ";const idx=k++,on=sel&&idx>=Math.min(sel.a,sel.b)&&idx<=Math.max(sel.a,sel.b);return`<span class="eqw${on?" on":""}" data-cx="eqw" data-i="${idx}">${E(tok)}</span>`}).join("");return`<div class="eqt wo">${html}</div>`}
function eqSelFrag(u,s){if(!s.sel)return"";const t=eqTokens(eqOptText(u,s.sel.o).replace(/\*\*/g,"")),a=Math.min(s.sel.a,s.sel.b),b=Math.max(s.sel.a,s.sel.b);return t.slice(a,b+1).join(" ").replace(/^[\s,;:.()]+|[\s,;:.()]+$/g,"")}
/* « Quelle arme de la fiche ? » : la liste des armes, les plus probables d'abord */
function eqPickHtml(u,x,A,s){const cs=(x.cands||eqCands(x.n,A.ent)).map(z=>z.e.id),sg=x.e?x.e.id:null,ord=[...A.ent].sort((p,q)=>{const i=cs.indexOf(p.id)>=0||p.id===sg?0:1,j=cs.indexOf(q.id)>=0||q.id===sg?0:1;return i-j||p.name.localeCompare(q.name)}),gear=eqGearWords0(x.n);
 return`<div class="eqgd eqpick">${gear?`<p class="bib-meta">⚠ Un équipement de ce genre (bouclier, étendard, drone…) n'a normalement <b>pas de profil d'arme</b>. Si c'est le cas, réponds « Ce n'est pas une arme » : son effet éventuel (sauvegarde invulnérable…) est géré à part.</p>`:""}<b>Quelle arme de la fiche ?</b> <small class="bib-meta">(pour « ${E(eqClean(x.n))} »)</small><div class="eqch">${ord.map(e=>`<button class="b" data-cx="eqas" data-k="${E(x.key)}" data-e="${E(e.id)}" title="Identifiant de l'arme : ${E(e.id)}">${eqKind(e)} ${E(eqDisp(e.name))}${e.ws.length>1?" <small>("+e.ws.length+" profils)</small>":""}${cs.includes(e.id)||sg===e.id?" ★":""}</button>`).join("")||'<span class="bib-meta">Cette fiche n\'a aucune arme enregistrée.</span>'}</div><div class="cxbt"><button class="b${gear?" p":""}" data-cx="eqnone" data-k="${E(x.key)}">Ce n'est pas une arme</button>${x.st==="assoc"||x.st==="nowpn"?`<button class="b" data-cx="equn" data-k="${E(x.key)}">Retirer ma réponse</button>`:""}<button class="b" data-cx="eqpickx">Annuler</button></div><p class="bib-meta">★ = probable. L'arme n'est pas dans la liste ?</p><div class="cxbt"><button class="b" data-cx="eqsrch" data-k="${E(x.key)}">🔎 La chercher dans les autres fiches</button><button class="b" data-cx="eqnewarm" data-k="${E(x.key)}">➕ Créer la fiche de cette arme</button></div></div>`}
const EQSC={unit:"Cette fiche seulement",model:"Certaines figurines seulement",common:"Partagée avec d'autres fiches"};
const EQSCH={unit:"S'applique à toutes les figurines de cette fiche (et des fiches au texte identique). C'est le comportement habituel.",model:"Ne vise que les figurines choisies (le sergent, par exemple). Elle n'est contrôlée que si la liste précise l'équipement de chaque figurine : sinon la vérification reste partielle.",common:"Partagée avec les fiches qui ont la même phrase d'option et la même arme (identifiant ET profil vérifiés). Tu choisis plus bas les fiches concernées."};
const eqFormOf=(r,sc)=>({id:r.id||null,t:r.t,a:(r.a||[])[0]||"",b:(r.b||[]).slice(),any:!!r.any,conds:JSON.parse(JSON.stringify(r.conds||[])),min:r.min==null?"":r.min,max:r.max==null?"":r.max,per:r.per==null?"":r.per,o:r.o==null?"":r.o,note:r.note||"",sc:sc||r.sc||"unit",ty:(r.ty||[]).slice(),sets:(r.sets||[]).map(x=>x.slice()),sid:r.sid||null,exl:[],fcl:[]});
const eqNewForm=o=>({t:"inc",a:"",b:[],any:false,conds:[],min:"",max:"",per:"",o:o==null?"":o,note:"",sc:"unit",ty:[],sets:[[],[]],sid:null,id:null,exl:[],fcl:[]});
function eqProfTxt(e){return e?e.ws.map(x=>{const w=x.w||{},v=k=>w[k]==null||w[k]===""?"—":w[k];return eqDisp(x.n)+" : "+["portée "+v("r"),"A "+v("a"),"F "+v("s"),"PA "+v("ap"),"D "+v("d")].join(" · ")+((w.kw||[]).length?" · "+w.kw.join(", "):"")}).join(" | "):"—"}
/* tableau des fiches concernées par une règle commune : vérifiées (cochées), profil différent (à approuver une par une), arme absente (non concernées) */
function eqCandHtml(u,A,f){const oi=f.o==null||f.o===""?-1:+f.o,sent=eqSents(u).find(x=>x.i===oi),head=`<div class="eqsec" style="margin-top:10px">Fiches concernées par cette règle commune</div>`,rf=`<div class="cxbt"><button class="b eqsm" data-cx="eqfref">↻ Actualiser la liste</button></div>`;
 if(!sent)return head+`<div class="eqgd">Choisis la phrase d'option d'origine (plus bas) : c'est elle qui permet de retrouver avec certitude les fiches qui ont la même règle. Touche ensuite « Actualiser ».</div>`+rf;
 const old=f.sid?(cx().eqs||{})[f.sid]:null,rel={sh:sent.k,a:f.a?[f.a]:[],b:f.b||[],conds:f.conds||[],sg:old?old.sg:null};if(!eqRelIds(rel).length)return head+`<div class="eqgd">Choisis d'abord les armes de la restriction, puis touche « Actualiser ».</div>`+rf;
 const L=eqCandidates(u,rel),srcBy=new Map(A.ent.map(e=>[e.id,e])),exl=f.exl||[],fcl=f.fcl||[],okL=L.filter(x=>x.st==="ok"),dfL=L.filter(x=>x.st==="diff"),msL=L.filter(x=>x.st==="miss"),pl=(n,a,b)=>n+" "+(n>1?b:a);
 const nm=x=>E(tName(x.u.n).t)+" <small class=\"bib-meta\">("+E(facLbl(x.u))+")"+(x.twin?" · texte identique":"")+"</small>";
 const row=x=>{if(x.st==="ok")return`<label class="eqck"><input type="checkbox" data-cxf="cd:ok:${E(x.u.id)}"${exl.includes(x.u.id)?"":" checked"}><span>${nm(x)}</span></label>`;
  if(x.st==="diff"){const by=new Map(eqWeapons(x.u).map(e=>[e.id,e])),dt=x.diff.map(w=>`« ${E(eqRelName(w,A.ent))} » — cette fiche : ${E(eqProfTxt(srcBy.get(w)))} · l'autre fiche : ${E(eqProfTxt(by.get(w)))}`).join("<br>");return`<label class="eqck"><input type="checkbox" data-cxf="cd:diff:${E(x.u.id)}"${fcl.includes(x.u.id)?" checked":""}><span>${nm(x)}<br><small class="bib-meta">⚠ profil différent — coche pour appliquer quand même<br>${dt}</small></span></label>`}
  return`<div class="bib-meta" style="padding:3px 0">${nm(x)} — arme absente : non concernée</div>`};
 return head+`<p class="bib-meta">Phrase d'origine : « ${E(sent.t.slice(0,100))}${sent.t.length>100?"…":""} ». Une fiche n'est concernée que si elle a la MÊME phrase d'option ET la MÊME arme (même nom et même profil). Aucune autre fiche n'est modifiée.</p><div id="eqcands" data-eqtab="1"><div class="eqs ok">✓ ${pl(okL.length,"fiche vérifiée","fiches vérifiées")} (décoche celles qui ne doivent pas suivre la règle)</div>${okL.length?`<div class="eqcl">${okL.map(row).join("")}</div>`:""}${dfL.length?`<div class="eqs warn">⚠ ${pl(dfL.length,"fiche a","fiches ont")} la même phrase et une arme du même nom mais au profil différent : non concernées tant que tu ne les approuves pas</div><div class="eqcl">${dfL.map(row).join("")}</div>`:""}${msL.length?`<details class="eqo"><summary>${pl(msL.length,"fiche a","fiches ont")} la même phrase sans cette arme : non concernée${msL.length>1?"s":""}</summary><div class="eqcl">${msL.slice(0,120).map(row).join("")}${msL.length>120?`<div class="bib-meta">… et ${msL.length-120} autres</div>`:""}</div></details>`:""}</div>`+rf}
function eqRelForm(u,A,s){const f=s.f,ent=A.ent,t=f.t,sc=f.sc||"unit",canCom=!["fbd","alw"].includes(t),types=A.M.types||[],sw=(()=>{const set=new Set();if(f.o!=null&&f.o!==""){A.names.forEach(x=>{if(x.e&&x.where.some(w=>w.o===+f.o))set.add(x.e.id)})}return set})();
 const opts=sel=>`<option value="">— choisir une arme —</option>`+[...ent].sort((p,q)=>(sw.has(q.id)?1:0)-(sw.has(p.id)?1:0)).map(e=>`<option value="${E(e.id)}"${sel===e.id?" selected":""}>${sw.has(e.id)?"★ ":""}${E(eqKind(e)+" "+eqDisp(e.name))}</option>`).join("");
 let h=`<div class="cxpv eqf" id="eqf"><b>${f.mig?"Rendre commune cette restriction":f.sid&&sc==="common"?"Modifier la règle commune":f.sid?"Modifier pour cette fiche seulement":f.id?"Modifier la règle":"Ajouter une règle"}</b>${f.err?`<div class="cxer">⚠ ${E(f.err)}</div>`:""}`;
 if(t!=="alw")h+=`<label class="cxl">1. ${t==="exc"?"Première arme du choix":t==="qty"?"Arme concernée":t==="fbd"?"Première arme de la combinaison":"Première arme"}<select data-cxf="a">${opts(f.a)}</select></label>`;
 h+=`<div class="cxl">${t==="alw"?"1":"2"}. Relation</div><div class="eqch">${Object.keys(EQR).map(k=>`<button class="b ${t===k?"p":""}" data-cx="eqft" data-k="${k}">${EQR[k]}</button>`).join("")}</div><p class="bib-meta">${E(EQRH[t])}</p>`;
 if(["inc","req","rep","exc","fbd"].includes(t))h+=`<div class="cxl">3. ${t==="exc"?"Autres armes du choix":t==="fbd"?"Autres armes de la combinaison interdite (au moins une)":"Une ou plusieurs autres armes concernées"}</div>`+ent.filter(e=>e.id!==f.a).map(e=>`<label class="eqck"><input type="checkbox" data-cxf="b:${E(e.id)}"${(f.b||[]).includes(e.id)?" checked":""}><span>${sw.has(e.id)?"★ ":""}${E(eqKind(e)+" "+eqDisp(e.name))}</span></label>`).join("");
 if(t==="alw")h+=`<div class="cxl">Combinaisons autorisées (la figurine ne peut porter que l'une d'elles)</div>`+(f.sets||[]).map((S,i)=>`<div class="eqr"><b>Combinaison ${i+1}</b>${ent.map(e=>`<label class="eqck"><input type="checkbox" data-cxf="st:${i}:${E(e.id)}"${S.includes(e.id)?" checked":""}><span>${E(eqKind(e)+" "+eqDisp(e.name))}</span></label>`).join("")}<button class="b eqsm" data-cx="eqfsd" data-i="${i}">Retirer cette combinaison</button></div>`).join("")+`<div class="cxbt"><button class="b" data-cx="eqfsa">＋ Ajouter une combinaison</button></div>`;
 if(t==="req")h+=`<label class="eqck"><input type="checkbox" data-cxf="any"${f.any?" checked":""}><span>Une seule de ces armes suffit</span></label>`;
 if(t==="cnd"){h+=`<div class="cxl">Conditions (toutes doivent être remplies)</div>`+(f.conds||[]).map((c,i)=>`<div class="eqr">${c.t==="size"?`<div class="row" style="gap:6px"><select data-cxf="co:${i}" style="flex:1"><option value=">="${c.op!=="<="?" selected":""}>L'unité compte au moins</option><option value="<="${c.op==="<="?" selected":""}>L'unité compte au plus</option></select><input type="number" inputmode="numeric" data-cxf="cn:${i}" value="${E(c.n==null?"":c.n)}" placeholder="figurines" style="width:110px"></div>`:`<div class="bib-meta">${c.has?"La figurine porte :":"La figurine ne porte pas :"}</div><select data-cxf="cw:${i}">${opts(c.w)}</select>`}<button class="b" data-cx="eqfcd" data-i="${i}">Retirer cette condition</button></div>`).join("")+`<div class="cxbt"><button class="b" data-cx="eqfcw" data-h="1">＋ Si la figurine porte…</button><button class="b" data-cx="eqfcw" data-h="0">＋ Si la figurine ne porte pas…</button><button class="b" data-cx="eqfcs">＋ Selon l'effectif</button></div>`}
 if(t==="qty")h+=`<div class="cxg" style="grid-template-columns:repeat(3,1fr)"><label class="cxl">Minimum<input type="number" inputmode="numeric" data-cxf="min" value="${E(f.min==null?"":f.min)}"></label><label class="cxl">Maximum<input type="number" inputmode="numeric" data-cxf="max" value="${E(f.max==null?"":f.max)}"></label><label class="cxl">Pour chaque N fig.<input type="number" inputmode="numeric" data-cxf="per" value="${E(f.per==null?"":f.per)}" placeholder="unité"></label></div><p class="bib-meta">Laisse « Pour chaque N fig. » vide pour une quantité sur toute l'unité.</p>`;
 /* portée : cette fiche · certaines figurines · règle commune */
 h+=`<div class="cxl">Cette règle vaut pour</div><div class="eqch">${["unit","model"].concat(canCom?["common"]:[]).map(k=>`<button class="b ${sc===k?"p":""}" data-cx="eqfsc" data-k="${k}">${EQSC[k]}</button>`).join("")}</div><p class="bib-meta">${E(EQSCH[sc])}${canCom?"":" Une règle sur des combinaisons d'équipements reste propre à la fiche."}</p>`;
 if(sc==="model")h+=`<div class="cxl">Figurines concernées</div>`+(types.length?types.map(ty=>`<label class="eqck"><input type="checkbox" data-cxf="ty:${E(ty.k)}"${(f.ty||[]).includes(ty.k)?" checked":""}><span>${E(eqDisp(ty.name))} <small class="bib-meta">(${ty.min===ty.max?ty.min:ty.min+" à "+ty.max})</small></span></label>`).join(""):`<p class="bib-meta">La composition de cette fiche n'est pas lue : impossible de viser une figurine précise.</p>`);
 h+=`<label class="cxl">Phrase d'origine ${sc==="common"?"(obligatoire pour une règle commune)":"(facultatif)"}<select data-cxf="o"><option value="">— aucune —</option>${A.opts.filter(o=>o.t.trim()).map(o=>`<option value="${o.i}"${f.o!=null&&f.o!==""&&+f.o===o.i?" selected":""}>Option ${o.i+1} : ${E(o.t.replace(/\*\*/g,"").slice(0,48))}…</option>`).join("")}</select></label>`;
 if(sc==="common")h+=eqCandHtml(u,A,f);
 h+=`<label class="cxl">Note (facultative)<input type="text" data-cxf="note" value="${E(f.note||"")}"></label>`;
 return h+`<div class="cxbt"><button class="b p" data-cx="eqfsave">Enregistrer la règle</button><button class="b" data-cx="eqfcancel">Annuler</button></div></div>`}
function eqFormRead(s){const f=s.f;if(!f)return;const q=n=>document.querySelector('#eqf [data-cxf="'+n+'"]'),qa=p=>[...document.querySelectorAll('#eqf [data-cxf^="'+p+'"]')];if(!document.getElementById("eqf"))return;const a=q("a");if(a)f.a=a.value||"";
 const bs=qa("b:");if(bs.length||f.t!=="alw")f.b=bs.filter(x=>x.checked).map(x=>x.dataset.cxf.slice(2));const an=q("any");if(an)f.any=an.checked;
 ["min","max","per","note"].forEach(k=>{const x=q(k);if(x)f[k]=x.value});const o=q("o");if(o)f.o=o.value;
 (f.conds||[]).forEach((c,i)=>{if(c.t==="size"){const n=q("cn:"+i),p=q("co:"+i);if(n)c.n=n.value;if(p)c.op=p.value}else{const w=q("cw:"+i);if(w)c.w=w.value}});
 if(f.sc==="model"){const ty=qa("ty:");if(ty.length)f.ty=ty.filter(x=>x.checked).map(x=>x.dataset.cxf.slice(3))}
 if(f.t==="alw"){const st=qa("st:"),S=(f.sets||[]).map(()=>[]);st.forEach(x=>{const p=x.dataset.cxf.split(":"),i=+p[1];if(x.checked&&S[i])S[i].push(p.slice(2).join(":"))});if(st.length)f.sets=S}
 if(document.getElementById("eqcands")){const shown=new Set(),exl=[],fcl=[];qa("cd:").forEach(x=>{const p=x.dataset.cxf.split(":"),id=p.slice(2).join(":");shown.add(id);if(p[1]==="ok"&&!x.checked)exl.push(id);if(p[1]==="diff"&&x.checked)fcl.push(id)});
  f.exl=(f.exl||[]).filter(id=>!shown.has(id)).concat(exl);f.fcl=(f.fcl||[]).filter(id=>!shown.has(id)).concat(fcl)}}
function eqHistHtml(u){const g=eqGid(u),L=(cx().hist||[]).filter(h=>h.ref&&h.ref.eq===g).slice(0,12);if(!L.length)return"";
 return`<details class="eqo"><summary><b>Historique des corrections de cette fiche (${L.length})</b></summary>${L.map(h=>`<div class="eqc"><span>${E(h.label)}<br><small class="bib-meta">${E(new Date(h.at).toLocaleString("fr-FR"))}${h.undone?" · annulée":""}</small></span>${h.undone?"":`<button class="b eqsm" data-cx="equndo" data-i="${E(h.id)}">Annuler</button>`}</div>`).join("")}</details>`}
/* niveau de vérification de la fiche (figurine par figurine) : jamais présenté comme plus fort qu'il n'est */
function eqLevelHtml(A){const L=A.level,m={full:["ok","✅ Vérification complète possible","Équipement de base et options lus sans ambiguïté : quand une liste détaille l'équipement figurine par figurine, chaque figurine est contrôlée."],partial:["warn","🟡 Vérification partielle","Certaines règles du texte ne sont pas comprises ou sont incertaines : HAMMER contrôle ce qu'il comprend mais n'affirme pas que tout est conforme."+((L.why||[]).length?" ("+L.why.map(E).join(" · ")+")":"")],need:["bad","❓ Information supplémentaire nécessaire","La composition ou l'équipement de base de la fiche n'est pas lu : seules les quantités sont contrôlées dans les listes."+((L.why||[]).length?" ("+L.why.map(E).join(" · ")+")":"")]}[L.lv]||["warn","",""];
 return`<div class="eqlv" style="background:${L.lv==="full"?"#55c46e18":L.lv==="partial"?"#e0a03018":"#e0555518"}"><b>${m[1]}</b><div class="bib-meta">${m[2]}</div><div class="bib-meta">Quand une liste n'indique pas l'équipement figurine par figurine, les restrictions par figurine (sergent, combinaisons…) ne peuvent pas être contrôlées : HAMMER affiche alors « vérification partielle » et non « conforme ».</div></div>`}
function eqOrphanHtml(u,A){if(!(A.orphans||[]).length)return"";return`<div class="cxban"><b>⚠ Corrections d'une ancienne version du texte (${A.orphans.length})</b><div class="bib-meta">Le texte officiel des options de cette fiche a changé depuis ces corrections : elles ne s'appliquent plus, mais elles sont conservées. Rattache-les à la version actuelle seulement si tu as vérifié qu'elles sont toujours justes.</div>${A.orphans.map(o=>{const d=o.d,na=Object.keys(d.assoc||{}).length,nr=(d.rel||[]).length;return`<div class="eqc"><span>${na} association${na>1?"s":""}, ${nr} restriction${nr>1?"s":""}${d.txt&&d.txt.opt?`<br><small class="bib-meta">Ancien texte : ${E(String((d.txt.opt||[]).find(x=>String(x||"").trim())||d.txt.loadout||"").replace(/\*\*/g,"").slice(0,90))}…</small>`:""}</span><button class="b eqsm" data-cx="eqreat" data-g="${E(o.gid)}">Rattacher à la version actuelle</button></div>`}).join("")}</div>`}
function eqCommonRow(u,A,x){const S=x.S,ent=A.ent,cnt=eqSharedCount(S),org=S.from&&S.from.unit?D.byId[S.from.unit]:null;
 let cls,txt;if(x.st==="ex"){cls="warn";txt=(A.d.rel||[]).some(r=>r.detached===S.id)?"↪ Cette fiche est détachée : elle garde sa propre copie figée et ne suit plus cette règle commune.":"↪ Cette fiche est exclue de cette règle (décision de l'administrateur) : la règle ne s'y applique pas."}else if(x.st==="diff"){if(x.forced){cls="ok";txt="✓ Appliquée à cette fiche malgré un profil d'arme différent (approuvé par toi)."}else{cls="warn";const ref=org?eqWeapons(org):[],by=new Map(ent.map(e=>[e.id,e]));txt="⚠ Non appliquée : le profil de "+x.diff.map(w=>"« "+E(eqRelName(w,ent,S.nm))+" »").join(", ")+" diffère de celui de la fiche d'origine.<br><small class=\"bib-meta\">"+x.diff.map(w=>"Cette fiche : "+E(eqProfTxt(by.get(w)))+"<br>Fiche d'origine : "+E(eqProfTxt(ref.find(e=>e.id===w)))).join("<br>")+"</small>"}}else if(x.st==="miss"){cls="bad";txt="Non concernée : "+x.miss.map(w=>"« "+E(eqRelName(w,ent,S.nm))+" »").join(", ")+" absente de cette fiche."}else{cls="ok";txt="✓ Appliquée à cette fiche."}
 const loc=((A.d.rel)||[]).some(r=>r.sid===S.id),b=[];
 if(x.st==="ok"||x.forced){b.push(`<button class="b" data-cx="eqcedit" data-sid="${E(S.id)}">Modifier pour toutes les fiches concernées</button>`,`<button class="b" data-cx="eqcloc" data-sid="${E(S.id)}">Modifier seulement pour cette fiche</button>`,`<button class="b" data-cx="eqcdet" data-sid="${E(S.id)}">Détacher cette fiche</button>`)}
 if(x.st==="diff"&&!x.forced)b.push(`<button class="b p" data-cx="eqcfor" data-sid="${E(S.id)}" data-on="1">Appliquer quand même à cette fiche</button>`,`<button class="b" data-cx="eqcexc" data-sid="${E(S.id)}">Ne pas appliquer à cette fiche</button>`);if(x.forced)b.push(`<button class="b" data-cx="eqcfor" data-sid="${E(S.id)}" data-on="0">Ne plus appliquer à cette fiche</button>`);
 if(x.st==="ex")b.push(`<button class="b" data-cx="eqcre" data-sid="${E(S.id)}">Soumettre de nouveau à la règle commune</button>`);
 b.push(`<button class="b" data-cx="eqcdel" data-sid="${E(S.id)}">Supprimer pour toutes les fiches</button>`);
 return`<div class="eqr${cls==="bad"?" bad":""}"><div><b>${EQR[S.t]}</b><span class="eqbd c">Partagée</span>${S.sc==="model"?`<span class="eqbd m">${E(eqScopeText(S))}</span>`:""}<br>${E(eqRelText(S,ent))}</div><div class="eqs ${cls}">${txt}</div>${A.P.filter(z=>(z.k==="unlinked"||z.k==="inert")&&z.rel===S.id).map(z=>`<div class="eqs bad">⚠ ${E(z.msg)}</div>`).join("")}<div class="bib-meta">Concerne ${cnt.ok+cnt.forced} fiche${cnt.ok+cnt.forced>1?"s":""} sur ${cnt.total} ayant cette phrase${cnt.diff-cnt.forced?" · "+(cnt.diff-cnt.forced)+" au profil différent (non appliquée"+(cnt.diff-cnt.forced>1?"s":"")+")":""}${cnt.ex?" · "+cnt.ex+" détachée"+(cnt.ex>1?"s":""):""}${cnt.miss?" · "+cnt.miss+" sans l'arme":""}. Créée depuis « ${E(org?tName(org.n).t:(S.from&&S.from.name)||"?")} ».${loc?" Copie locale conservée sur cette fiche.":""}</div>${S.note?`<div class="bib-meta">${E(S.note)}</div>`:""}<div class="cxbt">${b.join("")}</div></div>`}
function eqRestrHtml(u,A,s){const c=cx(),eqs=c.eqs||{},rels=(A.d.rel||[]),local=rels.filter(r=>!(r.sid&&eqs[r.sid])),rp=eqRelProblems(A.d,A.ent,A.M),com=(A.commons||[]).filter(x=>x.st!=="miss"),none=(A.commons||[]).filter(x=>x.st==="miss");let h="";
 h+=`<div class="eqsec">Règles partagées avec d'autres fiches (${com.length})</div>`+(com.map(x=>eqCommonRow(u,A,x)).join("")||`<p class="bib-meta">Aucune règle partagée ne concerne cette fiche. (Une règle devient partagée quand tu la crées avec la portée « Partagée avec d'autres fiches ».)</p>`);
 if(none.length)h+=`<details class="eqo"><summary>${none.length} règle${none.length>1?"s":""} commune${none.length>1?"s":""} non concernant cette fiche (arme absente)</summary>${none.map(x=>eqCommonRow(u,A,x)).join("")}</details>`;
 h+=`<div class="eqsec">Règles de cette fiche (${local.length})</div>`+local.map(r=>{const pr=rp.filter(x=>x.rel===r.id).concat(A.P.filter(x=>(x.k==="unlinked"||x.k==="inert")&&x.rel===r.id)),can=r.o!=null&&r.o!==""&&r.t!=="fbd"&&r.t!=="alw"&&r.sc!=="model"&&!r.sid,cd=can?eqCandidates(u,r):[],nok=cd.filter(x=>x.st==="ok").length,ndf=cd.filter(x=>x.st==="diff").length;
  return`<div class="eqr${pr.length?" bad":""}"><div><b>${EQR[r.t]}</b><span class="eqbd ${r.sc==="model"?"m":""}">${E(eqScopeText(r))}</span><br>${E(eqRelText(r,A.ent))}</div>${r.o!=null?`<div class="bib-meta">Phrase d'origine : option ${r.o+1}</div>`:""}${r.detached?`<div class="bib-meta">Copie locale conservée au détachement d'une règle commune.</div>`:""}${r.fromCommon?`<div class="bib-meta">Ancienne règle commune supprimée : cette copie locale a été conservée.</div>`:""}${r.note?`<div class="bib-meta">${E(r.note)}</div>`:""}${!can&&(r.o==null||r.o==="")&&!r.sid&&r.t!=="fbd"&&r.t!=="alw"&&r.sc!=="model"?`<div class="bib-meta">Pour la partager avec d'autres fiches : « Modifier la règle », choisis la phrase d'origine, puis « Rendre commune… ».</div>`:""}${can?`<div class="bib-meta">${nok?"Peut être partagée avec "+nok+" autre"+(nok>1?"s":"")+" fiche"+(nok>1?"s":"")+" vérifiée"+(nok>1?"s":""):"Aucune autre fiche vérifiée avec cette phrase et cette arme"}${ndf?" ("+ndf+" au profil d'arme différent)":""}.</div>`:""}${pr.map(x=>`<div class="eqs bad">⚠ ${E(x.msg)}</div>`).join("")}<div class="cxbt"><button class="b" data-cx="eqredit" data-id="${E(r.id)}">Modifier la règle</button>${can&&nok+ndf?`<button class="b" data-cx="eqmig" data-id="${E(r.id)}">Rendre commune…</button>`:""}<button class="b" data-cx="eqrdel" data-id="${E(r.id)}">Supprimer la règle</button></div></div>`}).join("")+(local.length?"":`<p class="bib-meta">Aucune règle ajoutée pour cette fiche. Les règles du texte officiel que l'appli comprend déjà restent actives.</p>`);
 rp.filter(x=>!x.rel).forEach(x=>{h+=`<div class="eqs bad">⚠ ${E(x.msg)}</div>`});
 if(s.f)h+=eqRelForm(u,A,s);else h+=`<div class="cxbt"><button class="b p" data-cx="eqrnew">＋ Ajouter une règle</button></div>`;return h}
function eqBackupsHtml(s){const L=cx().eqbak||[],eqn=Object.keys(cx().eq||{}).length,sn=Object.keys(cx().eqs||{}).length,fxn=Object.keys(cx().fx||{}).length;
 return`<details class="eqo"${s.bk?" open":""} data-eqo="bk"><summary><b>Sauvegardes et export (${L.length})</b></summary><p class="bib-meta">Une copie de toutes les corrections d'équipement (${eqn} groupe${eqn>1?"s":""} de fiches, ${sn} règle${sn>1?"s":""} commune${sn>1?"s":""}, ${fxn} fiche${fxn>1?"s":""} d'effets d'équipement) est faite automatiquement avant chaque modification sensible : au plus une toutes les 30 minutes, 8 conservées (la toute première, qui garde l'état d'origine, et celles que tu demandes ne sont jamais effacées). Restaurer ne détruit rien : l'état actuel est lui-même sauvegardé avant.</p>${L.map(b=>{const na=Object.keys(b.eq||{}).length,ns=Object.keys(b.eqs||{}).length,nf=Object.keys(b.fx||{}).length;return`<div class="eqc"><span>${E(new Date(b.at).toLocaleString("fr-FR"))}<br><small class="bib-meta">${E(b.reason||"")} · ${na} groupe${na>1?"s":""} · ${ns} règle${ns>1?"s":""} commune${ns>1?"s":""}${nf?" · "+nf+" fiche"+(nf>1?"s":"")+" d'effets":""}${b.keep?" · conservée en permanence":""}</small></span><button class="b eqsm" data-cx="eqbres" data-i="${E(b.id)}">Restaurer</button></div>`}).join("")||'<p class="bib-meta">Aucune sauvegarde pour l\'instant.</p>'}<div class="cxbt"><button class="b" data-cx="eqbnow">Sauvegarder maintenant</button><button class="b" data-cx="eqbexp">Exporter (fichier)</button></div><label class="cxl">Importer un fichier exporté (fusion : rien de ce qui existe déjà n'est remplacé)<input type="file" accept=".json,application/json" data-eqimp></label></details>`}
document.addEventListener("change",e=>{const i=e.target&&e.target.closest&&e.target.closest("[data-eqimp]");if(!i||!i.files||!i.files[0])return;const f=i.files[0],ed=CXS&&CXS.ed,rd=new FileReader();
 rd.onload=()=>{const r=eqImport(String(rd.result||"")),s=ed?eqSt(ed):null;if(s){s.bk=true;s.msg=r.err?"⚠ "+r.err:"✓ Import terminé : "+r.added+" groupe"+(r.added>1?"s":"")+" de fiches et "+r.addedS+" règle"+(r.addedS>1?"s":"")+" commune"+(r.addedS>1?"s":"")+" ajoutés"+(r.addedFx?" (et "+r.addedFx+" fiche"+(r.addedFx>1?"s":"")+" d'effets d'équipement)":"")+" ; "+r.same+" identique"+(r.same>1?"s":"")+" ; "+r.conflicts+" conflit"+(r.conflicts>1?"s":"")+" (corrections locales conservées, rien n'est remplacé)."}try{cxRedraw()}catch(_){}};rd.readAsText(f)});
/* ===== écran simplifié : des questions claires en haut, le reste replié ===== */
const eqOd=s=>s.od=s.od||{};
function eqDet(s,key,sum,body,force){return`<details class="eqo eqbig" data-eqd="${key}"${eqOd(s)[key]||force?" open":""}><summary>${sum}</summary>${body}</details>`}
document.addEventListener("toggle",e=>{const d=e.target;if(!d||!d.dataset)return;try{const ed=CXS&&CXS.ed;if(d.dataset.eqd!==undefined){if(ed&&ed.eq)eqOd(ed.eq)[d.dataset.eqd]=d.open}}catch(_){}},true);
const eqPlainUnread=m=>/^restriction/.test(m)?"Cette phrase contient une règle (interdit, obligatoire, limité) que HAMMER ne sait pas lire.":/^figurine concern/.test(m)?"HAMMER ne sait pas à quelle figurine s'applique cette phrase.":/^option complexe/.test(m)?"Cette phrase est trop compliquée pour HAMMER.":/^option non lue/.test(m)?"HAMMER n'arrive pas à lire cette phrase.":"HAMMER ne comprend pas cette phrase.";
function eqRulePlain(p){if(p.k==="inert")return"Une de tes règles ne peut pas s'appliquer : cette fiche n'est pas vérifiable figurine par figurine.";
 if(p.k==="unlinked")return"Une de tes règles ne peut pas se déclencher : aucune figurine ne peut porter « "+(p.miss||[]).map(eqDisp).join(" », « ")+" » d'après le texte."+((p.hint||[]).length?" Un nom plus haut pourrait correspondre (« "+p.hint.join(" », « ")+" ») : confirme-le d'abord.":"");
 if(p.k==="cdiff")return"Une règle partagée avec d'autres fiches n'est pas appliquée ici, parce que le profil d'une arme est différent.";
 return"Une de tes règles pose problème : "+(p.msg||"")}
/* la phrase du texte officiel où se trouve un nom, avec le nom en évidence */
function eqQuoteOf(u,x){const w=(x.where||[]).find(z=>z.o!=null)||(x.where||[])[0];let txt="",lab="",o=null;
 if(w&&w.o!=null){txt=eqOptText(u,w.o);lab="l'option "+(w.o+1);o=w.o}else if(w){txt=String((u.wp||{}).loadout||"");lab="l'équipement de base"}
 txt=String(txt).replace(/\*\*/g,"").replace(/\s+/g," ").trim();if(!txt)return{lab,o,html:""};
 const nz=t=>String(t).replace(/[’`]/g,"'"),T=nz(txt).toLowerCase(),n=nz(x.n||"").toLowerCase().replace(/\*+$/,"").trim(),i=n?T.indexOf(n):-1,clip=(t,left)=>{if(t.length<=72)return t;if(left){let c=t.slice(-64);const k=c.indexOf(" ");return"… "+(k>=0&&k<20?c.slice(k+1):c)}let c=t.slice(0,64);const k=c.lastIndexOf(" ");return(k>40?c.slice(0,k):c)+" …"};
 return{lab,o,html:i>=0?E(clip(txt.slice(0,i),true))+"<mark>"+E(txt.slice(i,i+n.length))+"</mark>"+E(clip(txt.slice(i+n.length),false)):E(txt.length>150?txt.slice(0,140)+" …":txt)}}
/* l'outil « touche le premier mot puis le dernier » pour retrouver un nom dans une phrase */
function eqWoHtml(u,s,o){const sel=eqSelFrag(u,s),has=s.sel&&s.sel.o===o&&sel;
 return`<div class="eqgd eqwoh">${has?`Nom choisi : <b>« ${E(sel)} »</b>`:"Touche le premier mot du nom, puis le dernier mot."}<div class="cxbt"><button class="b p" data-cx="eqwuse"${has?"":" disabled"}>Utiliser ce nom</button><button class="b" data-cx="eqwclr">Effacer</button><button class="b" data-cx="eqwo" data-o="${o}">Fermer</button></div><label class="cxl">Ou écris le nom exactement comme dans le texte<input type="text" id="eqnin" value="${E(s.nin||"")}" autocomplete="off"></label><div class="cxbt"><button class="b" data-cx="eqnadd" data-o="${o}">Ajouter ce nom</button></div></div>`}
/* ===== parcours guidé : trois étapes (armes → restrictions → équipements) ===== */
const EQSTEPS=[{n:1,s:"Armes",t:"Les armes de cette figurine"},{n:2,s:"Restrictions",t:"Les restrictions de cette fiche"},{n:3,s:"Équipements",t:"Les équipements de cette fiche"}];
const eqStepOf=q=>["maybe","none","sentence","missing","gear"].includes(q.k)?1:q.k==="fx"?3:2;
const eqGrpOf=x=>{const w=(x.where||[]).find(z=>z.o!=null);return w?w.o:"b"};
const eqClean=n=>String(n==null?"":n).replace(/\*+$/,"").trim();
const eqGearSts=["nowpn","fx","fxe","fxq","fxn","fxk","paid"];
/* les questions à poser à l'administrateur, dans l'ordre */
function eqQuestions(u,A,s){const Q=[],ord=x=>{const w=(x.where||[]).find(z=>z.o!=null);return w?w.o:-1};
 A.names.filter(x=>["none","maybe","missing"].includes(x.st)||(x.st==="assoc"&&x.gear)).sort((a,b)=>ord(a)-ord(b)||a.n.localeCompare(b.n)).forEach(x=>Q.push({k:x.st==="assoc"?"gear":x.st==="missing"?"missing":x.sentence?"sentence":x.st,x}));
 A.unread.filter(z=>!z.seen).forEach(z=>Q.push({k:/^restriction/.test(z.msg)?"restr":"unread",z}));
 A.P.filter(p=>["contra","dangling","inert","unlinked","cdiff"].includes(p.k)).forEach(p=>Q.push({k:"rule",p}));
 if((A.orphans||[]).length)Q.push({k:"orphan"});
 try{fxQuestionCards(u,A,s||{}).forEach(z=>Q.push({k:"fx",c:z.c,html:z.html}))}catch(_){}
 return Q}
/* une carte-question */
function eqQCard(u,A,s,q,o){o=o||{};if(q.k==="fx")return q.html;
 const x=q.x,key=x?E(x.key):"",fr=x?eqDisp(x.n):"",dn=e=>E(eqDisp(e.name)),qt=x?eqQuoteOf(u,x):null,quote=!o.inGroup&&qt&&qt.html?`<div class="eqquote">Dans ${qt.lab} : « ${qt.html} »</div>`:"",
  head=x?`<div class="eqh"><b>« ${E(eqClean(x.n))} »</b>${fr&&eqClean(fr)!==eqClean(x.n)?` <small class="bib-meta">(${E(eqClean(fr))})</small>`:""}${x.man?' <small class="bib-meta">· ajouté par toi</small>':""}</div>`:"",
  picking=!!x&&s.pick===x.key,pk=picking?eqPickHtml(u,x,A,s):"",man=x&&x.man?`<button class="b" data-cx="eqndel" data-k="${key}">Retirer ce nom</button>`:"",
  card=(cls,tag,inner)=>`<div class="eqq ${cls}"${picking?' id="eqpk"':""}><div class="eqtag">${tag}</div>${inner}</div>`,
  bt=(a,l,p,ex)=>`<button class="b${p?" p":""}" data-cx="${a}" data-k="${key}"${ex||""}>${l}</button>`,
  three=bt("eqpick","🔗 La relier à une arme existante")+bt("eqnewarm","➕ Créer la fiche de cette arme")+bt("eqnone","🛡 Ce n'est pas une arme (équipement)")+man;
 if(q.k==="maybe")return card("maybe","Arme à confirmer",head+quote+`<p class="eqask">Est-ce l'arme <b>« ${dn(x.e)} »</b> de cette fiche ?</p><p class="bib-meta">Tant que tu n'as pas répondu, HAMMER n'applique rien : les listes ne vérifient pas cette option.</p><div class="eqa">${bt("eqas","✔ Oui, c'est cette arme",1,` data-e="${E(x.e.id)}"`)}${bt("eqalt","✕ Non, c'est autre chose…")}</div>`+(s.alt===x.key||picking?`<div class="eqa eqalt">${three}</div>`:"")+pk);
 if(q.k==="none")return card("none","Arme à relier",head+quote+`<p class="eqask">HAMMER ne trouve aucune arme de ce nom sur la fiche. Que veux-tu faire ?</p><p class="bib-meta">Tant que tu n'as pas répondu, les listes ne peuvent pas vérifier cette option.</p><div class="eqa">${three}</div>`+pk);
 if(q.k==="sentence"){const oo=qt?qt.o:null;return card("none","Ce n'est pas un nom d'arme",head+quote+`<p class="eqask">HAMMER a pris toute cette phrase pour un nom. Quel est le vrai nom de l'arme ?</p><div class="eqa">${oo!=null?`<button class="b p" data-cx="eqwo" data-o="${oo}">${s.wo===oo?"Fermer l'outil":"✎ Choisir le vrai nom dans la phrase"}</button>`:""}${bt("eqpick","🔗 C'est une arme de la fiche…")}${bt("eqnone","🛡 Ce n'est pas une arme (équipement)")}${man}</div>`+pk)}
 if(q.k==="missing")return card("none","Arme disparue",head+`<p class="eqask">L'arme que tu avais choisie pour ce nom n'existe plus dans la fiche. Que veux-tu faire ?</p><div class="eqa">${three}</div>`+pk);
 if(q.k==="gear")return card("gear","Lien à vérifier",head+`<p class="eqask">Ce nom est relié à l'arme <b>« ${dn(x.e)} »</b>, mais un équipement de ce genre (bouclier, étendard, drone…) n'a normalement pas de profil d'arme. Est-ce voulu ?</p><div class="eqa">${bt("equn","Non, supprimer ce lien",1)}${bt("eqnone","C'est un équipement sans profil d'arme")}${bt("eqgk","Oui, garder ce lien")}</div>`);
 if(q.k==="unread"||q.k==="restr"){const z=q.z,oo=z.idx,t=eqOptText(u,oo).replace(/\*\*/g,"").replace(/\s+/g," ").trim(),isR=q.k==="restr",ask=isR?"Cette phrase contient une règle (interdit, obligatoire ou limité) que HAMMER ne sait pas lire. Veux-tu l'écrire ?":eqPlainUnread(z.msg)+" Veux-tu écrire ce qu'elle veut dire ?";
  const wr=`<button class="b${isR?" p":""}" data-cx="eqrnew" data-o="${oo}">✎ ${isR?"Oui, écrire la règle":"Oui, écrire la règle de cette phrase"}</button>`,lv=`<button class="b${isR?"":" p"}" data-cx="eqseen" data-o="${oo}">✔ Non, la laisser comme ça</button>`;
  return card(isR?"rule":"info",(isR?"Règle à écrire":"Phrase non lue")+" · option "+(oo+1),`<div class="eqquote">« ${E(t.length>260?t.slice(0,250)+" …":t)} »</div><p class="eqask">${E(ask)}</p><div class="eqa">${isR?wr+lv:lv+wr}</div><p class="bib-meta">Si tu la laisses comme ça, HAMMER ne vérifie pas cette phrase dans les listes. Tu pourras y revenir quand tu veux.</p>`)}
 if(q.k==="rule")return card("rule","Règle à revoir",`<p class="eqask">${E(eqRulePlain(q.p))}</p><div class="eqa"><button class="b p" data-cx="eqadv">Voir mes règles</button></div>`);
 if(q.k==="orphan")return card("rule","Anciennes corrections",eqOrphanHtml(u,A));
 return""}
/* le texte d'une phrase, avec les noms trouvés par HAMMER en couleur (vert : relié ; orange : à régler) */
function eqHlHtml(raw,names,todo){const nz=t=>String(t).replace(/[’`]/g,"'"),L=nz(raw).toLowerCase(),sp=[];
 names.slice().sort((a,b)=>eqClean(b.n).length-eqClean(a.n).length).forEach(x=>{const n=nz(eqClean(x.n)).toLowerCase();if(!n)return;let i=L.indexOf(n);while(i>=0&&sp.some(p=>i<p.b&&i+n.length>p.a))i=L.indexOf(n,i+1);if(i>=0)sp.push({a:i,b:i+n.length,t:todo.has(x.key)})});
 sp.sort((p,q)=>p.a-q.a);let h="",c=0;sp.forEach(p=>{h+=E(raw.slice(c,p.a))+`<mark class="eqm${p.t?" todo":""}">`+E(raw.slice(p.a,p.b))+"</mark>";c=p.b});return h+E(raw.slice(c))}
/* un nom déjà réglé : une pastille (toucher pour changer) */
const eqChip=(x,A,s)=>{const gear=eqGearSts.includes(x.st),nm=eqClean(x.n),tg=x.e&&nk(wgk(eqClean(eqDisp(x.e.name))))!==nk(wgk(nm))?" → "+eqDisp(x.e.name):"";
 return`<button class="b eqchip${s.pick===x.key?" on":""}" data-cx="eqpick" data-k="${E(x.key)}">${gear?"🛡":"✅"} ${E(nm+tg)}</button>`};
/* une phrase de la fiche (équipement de base ou option) avec ses noms d'armes */
function eqGroupHtml(u,A,s,g,qmap){const gn=A.names.filter(x=>eqGrpOf(x)===g.key),todo=new Set(gn.filter(x=>qmap.has(x.key)).map(x=>x.key)),okN=gn.filter(x=>!todo.has(x.key)),qN=gn.filter(x=>todo.has(x.key)),
  raw=String(g.text||"").replace(/\*\*/g,""),un=g.o!=null?A.unread.find(z=>z.idx===g.o):null,wo=g.o!=null&&s.wo===g.o,pickOk=okN.find(x=>x.key===s.pick);let fr="";if(g.o!=null){try{fr=(window.NMT&&NMT.autoHtml?NMT.autoHtml(raw,"option d'équipement"):frItem(raw,"option d'équipement").html)}catch(_){}}
 const nn=qN.filter(x=>qmap.get(x.key).k==="none"),st=todo.size?`<span class="eqs warn">🟡 ${todo.size} à régler</span>`:gn.length?`<span class="eqs ok">✅ tout est relié</span>`:`<span class="eqs">aucun nom d'arme</span>`;
 return`<div class="eqg${todo.size?" todo":""}" id="eqg-${g.key}"><div class="eqgh"><b>${E(g.lab)}</b>${st}</div>${wo?eqTextHtml(u,g.o,s)+eqWoHtml(u,s,g.o):`<div class="eqt">${eqHlHtml(raw,gn,todo)}</div>`}${fr?`<div class="bib-meta eqfr">${fr}</div>`:""}${un&&!un.seen?`<div class="eqs warn">⚠ HAMMER ne comprend pas cette phrase : voir l'étape 2.</div>`:""}`
  +(okN.length?`<div class="eqch">${okN.map(x=>eqChip(x,A,s)).join("")}</div>`:"")+(pickOk?`<div id="eqpk">${eqPickHtml(u,pickOk,A,s)}</div>`:"")
  +(nn.length>1?`<div class="cxbt"><button class="b" data-cx="eqnoneall" data-g="${g.key}">🛡 Aucun de ces ${nn.length} noms n'est une arme</button></div>`:"")
  +qN.map(x=>eqQCard(u,A,s,qmap.get(x.key),{inGroup:true})).join("")
  +(g.o!=null?`<div class="cxbt"><button class="b eqsm" data-cx="eqwo" data-o="${g.o}">${wo?"Fermer l'outil":"➕ Il manque un nom ? Touche-le dans le texte"}</button></div>`:"")+`</div>`}
/* étape 1 : les armes */
function eqStep1(u,A,s,Q){const q1=Q.filter(q=>eqStepOf(q)===1),qmap=new Map(q1.map(q=>[q.x.key,q])),w=u.wp||{},G=[];
 if(w.loadout)G.push({key:"b",lab:"Équipement de base",text:String(w.loadout),o:null});
 A.opts.filter(o=>o.t.trim()).forEach(o=>G.push({key:o.i,lab:"Option "+(o.i+1),text:o.t,o:o.i}));
 const shown=new Set(G.map(g=>g.key)),lost=q1.filter(q=>!shown.has(eqGrpOf(q.x)));
 return`<p class="eqint">Voici ce que dit la fiche. HAMMER a repéré des noms d'armes dans ces phrases (en couleur). Vérifie qu'ils sont reliés à la bonne arme.</p><p class="bib-meta eqleg"><mark class="eqm">vert</mark> = relié · <mark class="eqm todo">orange</mark> = à régler · ✅ arme · 🛡 équipement (pas une arme). Touche un nom pour le changer.</p>`
  +G.map(g=>eqGroupHtml(u,A,s,g,qmap)).join("")+lost.map(q=>eqQCard(u,A,s,q)).join("")+(G.length?"":`<p class="bib-meta">Cette fiche n'a pas de phrase d'option.</p>`)}
/* étape 2 : les restrictions */
function eqStep2(u,A,s,Q){const q2=Q.filter(q=>eqStepOf(q)===2),un=q2.filter(q=>q.k==="unread"||q.k==="restr"),sn=A.unread.filter(z=>z.seen&&!z.ruled);
 let h=`<p class="eqint">Une <b>restriction</b> dit ce qui est interdit, obligatoire ou limité (par exemple « pas A avec B »). C'est facultatif : si tu n'en as pas besoin, passe à l'étape suivante.</p>`;
 if(un.length>1)h+=`<div class="cxbt"><button class="b" data-cx="eqseenall">✔ Laisser toutes ces phrases comme ça (${un.length})</button></div>`;
 h+=q2.map(q=>eqQCard(u,A,s,q)).join("");
 if(sn.length)h+=`<details class="eqo" data-eqd="seen"${eqOd(s).seen?" open":""}><summary><b>Phrases laissées comme ça (${sn.length})</b></summary>${sn.map(z=>{const t=eqOptText(u,z.idx).replace(/\*\*/g,"").replace(/\s+/g," ").trim();return`<div class="eqc"><span><small class="bib-meta">Option ${z.idx+1}</small><br>${E(t.length>140?t.slice(0,130)+" …":t)}</span><button class="b eqsm" data-cx="eqseenx" data-o="${z.idx}">Reprendre</button></div>`}).join("")}</details>`;
 return h+`<div class="eqsec" id="eqrules">Veux-tu ajouter une restriction ?</div>`+eqRestrHtml(u,A,s)}
/* étape 3 : les équipements */
function eqStep3(u,A,s,Q){const X=fxCtx(u,A,s);if(X.err)return`<p class="cxer">${E(X.err)}</p>`;const q3=Q.filter(q=>eqStepOf(q)===3),gear=A.names.filter(x=>eqGearSts.includes(x.st)).sort((a,b)=>a.n.localeCompare(b.n));
 const gs=x=>x.st==="nowpn"?"Tu as répondu : ce n'est pas une arme":x.st==="fx"?"Équipement connu":x.st==="paid"?"Équipement payant connu":x.st==="fxe"?"Effet reconnu : "+E(x.fx.labels.join(" · ")):x.st==="fxq"?"Effet à confirmer ci-dessus : "+E(x.fx.labels.join(" · ")):x.st==="fxk"?"Effet refusé par toi":"Une aptitude de même nom est conservée telle quelle";
 let h=`<p class="eqint">Un <b>équipement</b> (bouclier, étendard, drone…) n'est pas une arme, mais il peut donner un bonus à celui qui le porte (sauvegarde, mouvement…). HAMMER lit les aptitudes de la fiche pour le deviner, et te demande quand il hésite.</p>`;
 h+=q3.map(q=>eqQCard(u,A,s,q)).join("");
 h+=`<div class="eqsec">Équipements de cette fiche (${gear.length})</div>`+(gear.length?gear.map(x=>`<div class="eqc"><span><b>🛡 ${E(eqClean(x.n))}</b>${eqClean(eqDisp(x.n))!==eqClean(x.n)?` <small class="bib-meta">(${E(eqClean(eqDisp(x.n)))})</small>`:""}<br><small class="bib-meta">${gs(x)}</small></span><button class="b eqsm" data-cx="eqfxnew" data-n="${E(eqClean(x.n))}">＋ Créer la fiche d'équipement</button></div>`).join(""):`<p class="bib-meta">Aucun équipement n'est reconnu sur cette fiche. À l'étape 1, réponds « Ce n'est pas une arme » pour un bouclier, un étendard, un drone…</p>`);
 try{h+=fxUnderHtml(u,A,s)}catch(err){h+=`<p class="cxer">${E(err&&err.message)}</p>`}
 try{h+=fxAddHtml(u,A,s)}catch(err){h+=`<p class="cxer">${E(err&&err.message)}</p>`}
 return h}
function eqLevelLine(A){const L=A.level.lv;return L==="full"?`<p class="eqlv ok">✅ HAMMER lit toutes les options de cette fiche.</p>`:L==="partial"?`<p class="eqlv warn">🟡 HAMMER ne lit pas toutes les options : les listes de cette fiche seront marquées « vérification partielle ».</p>`:`<p class="eqlv bad">❓ HAMMER ne lit pas la composition de cette fiche : dans les listes, seules les quantités sont contrôlées.</p>`}
/* le texte officiel des options, avec les noms que HAMMER y a trouvés */
/* « Ce que HAMMER a compris » */
function eqUnderHtml(u,A,s){let h=eqLevelLine(A);
 h+=`<div class="eqsec">Armes de la fiche (${A.ent.length})</div><div class="eqch">${A.ent.map(e=>`<span class="b" style="pointer-events:none" title="Identifiant de l'arme : ${E(e.id)}">${eqKind(e)} ${E(eqDisp(e.name))}${e.ws.length>1?" <small>("+e.ws.length+" profils)</small>":""}</span>`).join("")||'<span class="bib-meta">Aucune arme dans cette fiche.</span>'}</div>`;
 const ok=A.names.filter(x=>!(["none","maybe","missing"].includes(x.st)||(x.st==="assoc"&&x.gear))).sort((a,b)=>a.n.localeCompare(b.n)),mine=ok.filter(x=>x.st==="assoc"||x.st==="nowpn"),auto=ok.filter(x=>!(x.st==="assoc"||x.st==="nowpn")),
  ln=x=>{const[cls,txt]=eqPillT(x,A.ent),fr=eqDisp(x.n);return`<div class="eqc"><span><b>${E(eqClean(x.n))}</b>${fr&&eqClean(fr)!==eqClean(x.n)?` <small class="bib-meta">(${E(eqClean(fr))})</small>`:""}<br><span class="eqs ${cls}">${txt}</span></span></div>`};
 if(mine.length)h+=`<div class="eqsec">Tes réponses (${mine.length})</div>`+mine.map(ln).join("");
 if(auto.length)h+=`<details class="eqo" data-eqo="auto"${s.openAuto?" open":""}><summary><b>Noms du texte reconnus par HAMMER (${auto.length})</b></summary>${auto.map(ln).join("")}</details>`;
 return h+`<p class="bib-meta">Pour changer une réponse, retourne à l'étape 1 et touche le nom.</p>`}
/* « Réglages avancés » */
function eqAdvHtml(u,A,s){let h=`<p class="bib-meta">Pour les cas particuliers. Tu peux ignorer cette partie.</p>`;
 try{h+=fxAdvHtml(u,A,s)}catch(err){h+=`<p class="cxer">${E(err&&err.message)}</p>`}
 h+=`<details class="eqo"><summary><b>Règles déjà lues dans le texte officiel (${A.M.rules.length})</b></summary>${A.M.rules.map(r=>{const fm=(r.from||[]).map(n=>eqDisp(typeof n==="string"?n:n.n)).join(" + ")||"—",al=(r.alts||[]).map(a=>a.map(x=>(x.q>1?x.q+" × ":"")+eqDisp(x.n)).join(" + ")).join(" / ");return`<div class="bib-meta" style="margin:6px 0">• Option ${r.idx+1} : ${r.add?"ajouter":"remplacer « "+E(fm)+" » par"} ${E(al)} ${r.kind==="any"?"(autant que voulu)":r.kind==="per"?"("+r.k+" pour "+r.per+" figurines)":"(jusqu'à "+(r.k||1)+")"}</div>`}).join("")||'<p class="bib-meta">Aucune règle lue.</p>'}</details>`;
 return h+eqHistHtml(u)+eqBackupsHtml(s)}
/* barre des étapes, bandeau, étapes, navigation */
function eqPanelHtml(u,ed){eqCss();const s=eqSt(ed),A=eqAnalyse(u);if(!A)return`<p class="bib-meta">Cette fiche n'a pas d'options d'équipement.</p><div class="cxbt"><button class="b" data-cx="eqback">← Retour à la fiche</button></div>`;
 const Q=eqQuestions(u,A,s),tw=eqTwins(u),F=s.fx=s.fx||{f:null,add:null,src:{},cp:null,msg:"",focus:"",go:0},cnt=n=>Q.filter(q=>eqStepOf(q)===n).length,nq=Q.length;
 if(!s.step)s.step=[1,2,3].find(n=>cnt(n))||1;
 const st=s.step,all=!!s.all,show=n=>all||st===n,msg=s.msg||F.msg||"";let h=msg?`<div class="cxok">${E(msg)}</div>`:"";
 h+=`<div class="eqsteps">${EQSTEPS.map(S=>{const c=cnt(S.n);return`<button class="eqstp${st===S.n?" on":""}${c?" todo":" ok"}" data-cx="eqstep" data-n="${S.n}"><i>${S.n}</i><span>${S.s}</span><small>${c?c+" à régler":"✅ clair"}</small></button>`}).join("")}</div>`;
 h+=nq?`<div class="eqhd warn"><b>🟡 ${nq} chose${nq>1?"s":""} à régler</b><span>Étape ${st} sur 3 : ${EQSTEPS[st-1].t}. Chaque réponse est enregistrée tout de suite.</span></div>`:`<div class="eqhd ok"><b>✅ Tout est clair</b><span>Rien à te demander pour cette fiche. Tu peux quand même changer ce que tu veux.</span></div>`;
 if(tw.length)h+=`<p class="bib-meta">🔗 Ce que tu règles ici vaut aussi pour ${tw.length} fiche${tw.length>1?"s":""} au texte identique : ${E(tw.slice(0,4).map(x=>tName(x.n).t+" ("+facLbl(x)+")").join(" · "))}${tw.length>4?"…":""}</p>`;
 const sec=(n,body)=>show(n)?`<section class="eqstep" data-step="${n}"><h3 class="eqsth">${n}. ${EQSTEPS[n-1].t}</h3>${body}</section>`:"";
 h+=sec(1,eqStep1(u,A,s,Q))+sec(2,eqStep2(u,A,s,Q))+sec(3,eqStep3(u,A,s,Q));
 h+=`<div class="cxbt eqnav">${!all&&st>1?`<button class="b" data-cx="eqstep" data-n="prev">← Précédent</button>`:""}${!all&&st<3?`<button class="b p" data-cx="eqstep" data-n="next">Suivant →</button>`:`<button class="b p" data-cx="eqsave">✔ Terminé</button>`}</div>`;
 h+=eqDet(s,"und",`<b>Ce que HAMMER a compris</b> <small class="bib-meta">(pour les curieux)</small>`,eqUnderHtml(u,A,s),false);
 h+=eqDet(s,"adv",`<b>Réglages avancés</b> <small class="bib-meta">(sauvegardes, historique, règles lues, effets refusés)</small>`,eqAdvHtml(u,A,s),!!s.bk);
 return h+`<p class="bib-meta">Tout est enregistré au fur et à mesure et appliqué partout : configurateur, listes, validateur, et sur les fiches identiques. Tu peux annuler un changement dans « Réglages avancés → Historique ».</p>`}
function eqAfter(a){try{const top=()=>{const x=document.querySelector(".cxov:not(.cxov2)");x&&(x.scrollTop=0)};
 if(a==="eqadv")setTimeout(()=>{const x=document.getElementById("eqrules");x&&x.scrollIntoView({block:"start"})},40);
 else if(a==="eqstep"||a==="eqnewarm"||a==="eqsrch"||a==="eqback")setTimeout(top,30)}catch(_){}}
function eqClick(a,b,ed){const u=D.byId[ed.ref.id||ed.ref.unit];if(!u)return;const s=eqSt(ed),d=b.dataset;let m="";s.msg="";ed.err="";
 try{if(a.indexOf("eqfx")!==0)fxFormRead(s)}catch(_){}
 const A=()=>eqAnalyse(u),nameOf=k=>{const x=A().names.find(z=>z.key===k);return x?x.n:k};
 if(a.indexOf("eqfx")===0){m=fxClick(a,b,ed,u,s)}
 else if(a==="eqgk"){m=eqKeepGear(u,d.k);if(!m)s.msg="✓ C'est noté : ce lien est gardé et ne sera plus signalé."}
 else if(a==="eqopen"){ed.sub="eq";s.step=0;s.all=false}
 else if(a==="eqback"){eqFormRead(s);ed.sub=null;s.f=null;s.pick=null;s.wo=null;s.sel=null;s.alt=null;s.step=0;s.all=false}
 else if(a==="eqsave"){const x=A(),left=x?eqQuestions(u,x,s).length:0;ed.note="✓ Options d'équipement : c'est enregistré et appliqué partout (configurateur, listes, validateur)."+(left?" Il reste "+left+" chose"+(left>1?"s":"")+" à régler : tu peux revenir quand tu veux.":"");CXS.msg=ed.note;s.f=null;s.pick=null;s.wo=null;s.sel=null;s.alt=null;s.step=0;s.all=false;if(ed.issue&&ed.ref&&ed.ref.eq&&!ed.back)CXS.ed=null;else ed.sub=null}
 else if(a==="eqstep"){const c=s.step||1,n=d.n==="next"?Math.min(3,c+1):d.n==="prev"?Math.max(1,c-1):Math.max(1,Math.min(3,+d.n||1));eqFormRead(s);s.step=n;s.pick=null;s.alt=null;s.wo=null;s.sel=null}
 else if(a==="eqalt"){s.alt=s.alt===d.k?null:d.k}
 else if(a==="eqnoneall"){const g=d.g==="b"?"b":+d.g,L=A().names.filter(z=>z.st==="none"&&!z.sentence&&eqGrpOf(z)===g);if(!L.length)m="Rien à régler ici.";else{eqSet(u,"Équipements sans profil d'arme : "+L.map(z=>"« "+eqClean(z.n)+" »").join(", "),dd=>{L.forEach(z=>{dd.assoc[z.key]={n:z.n,w:null,none:true,at:Date.now()}})});s.pick=null;s.msg="✓ C'est noté : "+L.length+" noms ne sont pas des armes."+eqTwinNote(u)}}
 else if(a==="eqseen"){m=eqSeen(u,+d.o,true);if(!m)s.msg="✓ C'est noté : cette phrase est laissée comme elle est. Tu peux la reprendre plus bas."}
 else if(a==="eqseenx"){m=eqSeen(u,+d.o,false);if(!m){s.msg="✓ La question est revenue.";eqOd(s).seen=true}}
 else if(a==="eqseenall"){const n=eqSeenAll(u,A());s.msg=n?"✓ C'est noté : "+n+" phrase"+(n>1?"s":"")+" laissée"+(n>1?"s":"")+" comme "+(n>1?"elles sont":"elle est")+".":""}
 else if(a==="eqnewarm"){const x=A().names.find(z=>z.key===d.k);if(x){ed.sub="addw";ed.ret="eq";ed.pre={key:x.key,n:x.n};ed.kind="t";ed.q="";s.pick=null;s.alt=null}}
 else if(a==="eqsrch"){const x=A().names.find(z=>z.key===d.k);if(x){ed.sub="assoc";ed.ret="eq";ed.pre={key:x.key,n:x.n};ed.q=eqClean(x.n);s.pick=null;s.alt=null}}
 else if(a==="eqpick"){s.pick=s.pick===d.k?null:d.k}
 else if(a==="eqpickx"){s.pick=null}
 else if(a==="eqadv"){s.step=2}
 else if(a==="eqmoreq"){s.more=true}
 else if(a==="equndo"){if(cxUndo(d.i))s.msg="✓ Modification annulée."}
 else if(a==="eqas"){const nm=nameOf(d.k),w=A().ent.find(z=>z.id===d.e);m=eqAssoc(u,d.k,nm,d.e,false);if(!m){s.pick=null;s.alt=null;s.msg="✓ C'est noté : « "+eqClean(nm)+" » = « "+(w?eqDisp(w.name):"")+" »."+eqTwinNote(u)}}
 else if(a==="eqnone"){const nm=nameOf(d.k);m=eqAssoc(u,d.k,nm,null,true);if(!m){s.pick=null;s.alt=null;s.msg="✓ C'est noté : « "+eqClean(nm)+" » n'est pas une arme. Tu peux lui créer une fiche d'équipement à l'étape 3."+eqTwinNote(u)}}
 else if(a==="equn"){m=eqUnassoc(u,d.k);if(!m)s.msg="✓ Réponse supprimée : la question revient si besoin."}
 else if(a==="eqwo"){s.wo=s.wo===+d.o?null:+d.o;s.sel=null;s.nin=""}
 else if(a==="eqw"){const i=+d.i,o=s.wo;if(!s.sel||s.sel.o!==o||s.sel.a!==s.sel.b)s.sel={o,a:i,b:i};else s.sel.b=i}
 else if(a==="eqwclr"){s.sel=null}
 else if(a==="eqwuse"){const frag=eqSelFrag(u,s);m=eqAddName(u,frag,s.sel?s.sel.o:s.wo);if(!m){s.msg="✓ Nom ajouté : « "+frag+" ». Dis maintenant de quelle arme il s'agit.";s.pick=nk(frag);s.sel=null;s.wo=null}}
 else if(a==="eqnadd"){const i=document.getElementById("eqnin"),frag=i?i.value:"";m=eqAddName(u,frag,+d.o);if(!m){s.msg="✓ Nom ajouté : « "+frag.trim()+" ». Dis maintenant de quelle arme il s'agit.";s.pick=nk(frag);s.wo=null;s.nin=""}else s.nin=frag}
 else if(a==="eqndel"){m=eqDelName(u,d.k);if(!m)s.msg="✓ Nom retiré."}
 else if(a==="eqrnew"){s.f=eqNewForm(d.o)}
 else if(a==="eqredit"){const r=((eqData(u)||{}).rel||[]).find(x=>x.id===d.id);if(r)s.f=eqFormOf(r)}
 else if(a==="eqmig"){const r=((eqData(u)||{}).rel||[]).find(x=>x.id===d.id);if(r)s.f=Object.assign(eqFormOf(r,"common"),{mig:true,id:r.id})}
 else if(a==="eqrdel"){if(confirm("Supprimer cette restriction ?")){m=eqDelRel(u,d.id);if(!m){s.msg="✓ Règle supprimée.";if(s.f&&s.f.id===d.id)s.f=null}}}
 else if(a==="eqft"){eqFormRead(s);s.f.t=d.k;s.f.err="";if(["fbd","alw"].includes(d.k)&&s.f.sc==="common")s.f.sc="unit";if(d.k==="alw"&&!(s.f.sets||[]).length)s.f.sets=[[],[]]}
 else if(a==="eqfsc"){eqFormRead(s);s.f.sc=d.k;s.f.err=""}
 else if(a==="eqfref"){eqFormRead(s)}
 else if(a==="eqfsa"){eqFormRead(s);(s.f.sets=s.f.sets||[]).push([])}
 else if(a==="eqfsd"){eqFormRead(s);s.f.sets.splice(+d.i,1)}
 else if(a==="eqfcw"){eqFormRead(s);s.f.conds.push({t:"w",has:d.h==="1",w:""})}
 else if(a==="eqfcs"){eqFormRead(s);s.f.conds.push({t:"size",op:">=",n:""})}
 else if(a==="eqfcd"){eqFormRead(s);s.f.conds.splice(+d.i,1)}
 else if(a==="eqfcancel"){s.f=null}
 else if(a==="eqfsave"){eqFormRead(s);const f=s.f,com=f.sc==="common";m=eqSaveRel(u,Object.assign({},f,{a:f.a?[f.a]:[],exclude:com?(f.exl||[]):undefined,force:com?(f.fcl||[]):undefined}));if(m)f.err=m;else{s.msg=com?"✓ Règle commune enregistrée : elle s'applique aux fiches cochées (arme et profil vérifiés) et à celle-ci.":"✓ Restriction enregistrée."+eqTwinNote(u,1);s.f=null}}
 /* règles communes */
 else if(a==="eqcedit"||a==="eqcloc"){const x=(A().commons||[]).find(z=>z.S.id===d.sid);if(x){if(x.st==="diff"&&!x.forced)m="Cette fiche n'applique pas encore cette règle (profil d'arme différent) : approuve-la d'abord.";else{const S=x.S;s.f=Object.assign(eqFormOf(S,a==="eqcedit"?"common":"unit"),{id:null,sid:S.id,o:x.o,exl:(S.ex||[]).slice(),fcl:(S.force||[]).slice()})}}}
 else if(a==="eqcdet"){if(confirm("Détacher cette fiche ? Elle garde son comportement actuel sous forme de copie locale, mais ne suivra plus les changements de la règle commune.")){m=eqDetach(u,d.sid);if(!m)s.msg="✓ Fiche détachée : copie locale conservée."}}
 else if(a==="eqcexc"){m=eqExclude(u,d.sid);if(!m)s.msg="✓ Règle non appliquée à cette fiche (décision enregistrée, annulable dans l'historique)."}
 else if(a==="eqcre"){m=eqReattachShared(u,d.sid);if(!m)s.msg="✓ Fiche de nouveau soumise à la règle commune."}
 else if(a==="eqcfor"){m=eqForce(u,d.sid,d.on==="1");if(!m)s.msg=d.on==="1"?"✓ Règle appliquée à cette fiche malgré la différence de profil (approuvé).":"✓ Règle de nouveau non appliquée à cette fiche."}
 else if(a==="eqcdel"){const S=(cx().eqs||{})[d.sid],n=S?eqSharedCount(S):null;if(S&&confirm("Supprimer cette règle commune pour toutes les fiches ("+(n.ok+n.forced)+" concernée"+(n.ok+n.forced>1?"s":"")+") ? Une copie locale déjà présente sur une fiche est conservée. Une sauvegarde est faite avant ; tu peux annuler dans l'historique.")){m=eqDelShared(u,d.sid);if(!m)s.msg="✓ Règle commune supprimée (sauvegarde faite)."}}
 /* sauvegardes, export, corrections orphelines */
 else if(a==="eqbnow"){const b=eqBackup("manuelle",true,true);s.bk=true;s.msg=b?"✓ Sauvegarde faite.":"Rien à sauvegarder pour l'instant."}
 else if(a==="eqbres"){s.bk=true;if(confirm("Restaurer cette sauvegarde ? L'état actuel est sauvegardé avant.")){m=eqRestore(d.i);if(!m)s.msg="✓ Sauvegarde restaurée."}}
 else if(a==="eqbexp"){s.bk=true;try{dl("hammer-corrections-equipement.json",eqExport());s.msg="✓ Fichier exporté."}catch(e){m="Export impossible."}}
 else if(a==="eqreat"){m=eqReattach(u,d.g);if(!m)s.msg="✓ Corrections rattachées à la version actuelle de la fiche."}
 if(m)ed.err=m}

