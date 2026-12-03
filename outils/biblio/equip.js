/* ===== EQE : moteur d'équipement figurine par figurine =====
   Construit, pour chaque fiche, un modèle structuré tiré du texte officiel de la fiche (composition, équipement de base, options) :
   types de figurines, équipement de base de chaque type, règles d'options (qui, combien, quoi remplace quoi).
   Aucune règle n'est inventée : une option non comprise reste « non prise en charge » et la fiche est marquée partielle.
   Le même moteur sert au constructeur, à la vérification de liste et au contrôle final. */
const EQE=(()=>{
 const K=n=>lckBase(n);
 /* corrections de l'administrateur (L'Administratum) : associations de noms et restrictions, une seule source (centre.js / eqadm.js) */
 const ADM=lib=>{try{return typeof eqAdm==="function"?eqAdm(lib):null}catch(_){return null}};
 const NUM={one:1,two:2,three:3,four:4,five:5,six:6};
 const num=x=>{x=String(x||"").toLowerCase();return NUM[x]||(/^\d+$/.test(x)?+x:null)};
 const strip=t=>String(t||"").replace(/\*\*/g,"");
 const cleanName=x=>String(x||"").replace(/\(.*?\)/g,"").replace(/\.$/,"").replace(/^(?:an?|one|the)\s+/i,"").trim();
 /* « 1 Power Fist ; 1 Storm Bolter » -> [{n,q}] */
 function itemsOf(s){return strip(s).split(/;|\n/).map(x=>x.trim()).filter(Boolean).map(x=>{x=x.replace(/\(.*?\)/g,"").replace(/\.$/,"").trim();const m=/^(\d+)\s*[x×]?\s*(.+)$/.exec(x);return m?{n:cleanName(m[2]),q:+m[1]}:{n:cleanName(x),q:1}})}
 /* alternatives : puces, liste en ligne, « 1 X and 1 Y » (une seule alternative à deux armes) */
 function altsOf(tail,inl,rest){
  const one=t=>{const a=[];const tt=String(t).replace(/\(.*?\)/g,"").replace(/^\d+\s*[x×]?\s*/,"").replace(/\.$/,"").trim();const parts=KNOWN&&KNOWN.has(K(tt))?[String(t)]:String(t).split(/\s+and\s+/i);parts.forEach(y=>{y=y.replace(/\(.*?\)/g,"").replace(/\.$/,"").trim();if(!y)return;const m=/^(\d+)\s*[x×]?\s*(.+)$/.exec(y);a.push(m?{n:cleanName(m[2]),q:+m[1]}:{n:cleanName(y),q:1})});return a};
  let src;const t=String(tail||"").trim();
  if(t&&!/following/i.test(t)){src=/\bor\b|,/.test(t)&&!/\band\b/.test(t)?t.split(/,\s*(?:or\s+)?|\s+or\s+/):[t]}
  else if(inl)src=inl.replace(/\(duplicates[^)]*\)/ig,"").split(/,\s*(?:and\s+|or\s+)?/);
  else src=String(rest||"").split(/\n\s*[•■]\s*/).slice(1);
  return src.map(one).filter(a=>a.length)}
 let KNOWN=null;
 const splitAnd=(t)=>{const full=cleanName(t);if(KNOWN&&KNOWN.has(K(full)))return[full];return String(t||"").split(/\s+and\s+|,\s*/i).map(cleanName).filter(Boolean)};
 const fromNames=t=>splitAnd(t);
 /* ----- types de figurines (composition) ----- */
 function parseTypes(lib){const comp=(lib.wp&&lib.wp.comp)||[];const T=[];
  comp.forEach((c,i)=>{const m=/^(\d+)(?:\s*-\s*(\d+))?\s+(.+?)(?:\s+models?)?$/i.exec(strip(c).trim());if(!m)return;
   /* « Szarekh – EPIC HERO » : le mot-clé en capitales après le tiret ne fait pas partie du nom */
   const nm=m[3].trim().replace(/\s+[–-]\s+[A-Z][A-Z '’]+$/,"").trim();T.push({i:T.length,name:nm,k:nk(nm),min:+m[1],max:m[2]?+m[2]:+m[1]})});return T}
 /* ----- équipement de base de chaque type ----- */
 function parseBase(lib,T){const out={},issues=[];const txt=strip((lib.wp&&lib.wp.loadout)||"");
  txt.split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean).forEach(par=>{/* note de bas de fiche en italique (« *This model’s … weapon has three separate … profiles* ») : pas un équipement */
   if(/^\*/.test(par))return;const m=/^(.*?)\s+(?:is|are)\s+equipped\s+with:?\s*(.*)$/is.exec(par);if(!m){issues.push("équipement de base non lu : "+par.slice(0,60));return}
   const subj=m[1].replace(/^(?:every|each|the|this|all)\s+/i,"").trim(),its=itemsOf(m[2]);const sk=nk(subj);
   const sg=s=>s.split(" ").map(w=>w.length>3?w.replace(/s$/,""):w).join(" ");
   let hit;if(!sk||/^(?:model|models|unit)$/.test(sk))hit=T;else{hit=T.filter(t=>t.k===sk);if(!hit.length)hit=T.filter(t=>(" "+t.k+" ").includes(" "+sk+" ")||(" "+sk+" ").includes(" "+t.k+" "));if(!hit.length)hit=T.filter(t=>sg(t.k)===sg(sk))}
   if(!hit.length){issues.push("type inconnu dans l'équipement de base : "+subj);return}
   if(hit.length>1&&sk&&!/^(?:model|models|unit)$/.test(sk)&&hit.some(t=>t.k===sk))hit=hit.filter(t=>t.k===sk);
   hit.forEach(t=>{out[t.i]=(out[t.i]||[]).concat(its)})});
  return{base:out,issues}}
 /* ----- règles d'options ----- */
 function parseRules(lib,T,adm){KNOWN=new Set([...(lib.rw||[]),...(lib.mw||[])].map(w=>K(String(w.n).replace(/^➤\s*/,""))));if(adm&&adm.known)adm.known.forEach(k=>KNOWN.add(k));const opt=(lib.wp&&lib.wp.opt)||[],R=[],issues=[],issuesX=[];
  opt.forEach((s0,idx)=>{const iss=m=>{issues.push(m);issuesX.push({msg:m,idx})};s0=String(s0||"").trim();if(!s0)return;const lines=s0.split("\n");let f=strip(lines[0]).replace(/\s+/g," ").trim();const rest="\n"+lines.slice(1).join("\n"),inl=f.indexOf(":")>=0?f.slice(f.indexOf(":")+1).trim():"";
   if(/^none\.?$/i.test(f)||/^\s*\*/.test(f)||/^a model can only/i.test(f)||/ is equipped with:/i.test(f)){if(/^\s*\*/.test(f)&&/cannot|only|more than/i.test(f))iss("restriction à relire : "+f.replace(/^\*+\s*/,"").slice(0,90));return}
   let cond=null;const cm=/^if this unit contains (only )?(\d+)( or (more|fewer))? models?,\s*(.+)$/i.exec(f);if(cm){cond={n:+cm[2],m:cm[4]?cm[4].toLowerCase():"eq"};f=cm[5]}
   const per=/for (?:every|each) (\d+) models?(?: in this unit)?/i.exec(f);let body=per?f.replace(per[0],"").replace(/^[\s,:]+/,""):f;
   if(/duplicates|up to (?:two|three|\d+) of the following|cannot be taken on the same|more than/i.test(f)&&!/up to \d+ [A-Za-z’' -]*models/i.test(f)){iss("option complexe non prise en charge : "+f.slice(0,100));return}
   let m,subj="",from=null,tail=null,add=false,req=null;
   if((m=/^(.*?)\s+(?:can|may)\s+(?:each\s+)?have\s+(?:their|its|his|her)\s+(.+?)\s+replaced\s+(?:with|by)\s+(.+)$/i.exec(body))){subj=m[1];from=m[2];tail=m[3]}
   else if((m=/^(.*?)\s+(?:can|may)\s+(?:each\s+)?replace\s+(?:their|its|his|her)\s+(.+?)\s+with\s+(.+)$/i.exec(body))){subj=m[1];from=m[2];tail=m[3]}
   else if((m=/^(.*?)(?:’|')s\s+(.+?)\s+(?:can\s+be\s+replaced|can\s+be\s+replaced)\s+(?:with|by)\s+(.+)$/i.exec(body))){subj=m[1];from=m[2];tail=m[3]}
   else if((m=/^(.*?)\s+(?:can|may)\s+(?:also\s+)?be\s+equipped\s+(?:with\s+)?(.+)$/i.exec(body))&&!/\bor can\b/i.test(body)){subj=m[1];tail=m[2];add=true}
   else if((m=/^(.*?)\s+(?:can|may)\s+(?:also\s+)?take\s+(.+)$/i.exec(body))){subj=m[1];tail=m[2];add=true}
   if(tail==null){iss("option non lue : "+f.slice(0,100));return}
   const rq=/^(.*?)\s+equipped\s+with\s+(.+)$/i.exec(subj);if(rq){subj=rq[1];req=fromNames(rq[2])}
   /* portée */
   const anyN=/\bany numbers? of\b|^all\b|\ball models\b/i.test(subj+" "+body.slice(0,40))&&!/up to/i.test(f);let k=null;const up=/up to (\d+|one|two|three|four|five)\b/i.exec(f);
   const lead=/^(?:up to\s+)?(\d+|one|two|three|four|five)\b/i.exec(subj.trim());
   if(!anyN){k=up?num(up[1]):lead?num(lead[1]):1}
   let sc=subj.replace(/^(?:any numbers? of|all|up to \d+|up to \w+|\d+|one|two|three|four|five|the|this|that)\s+/ig,"").replace(/^(?:\d+|one|two|three|four|five)\s+/i,"").replace(/\s+in this unit$/i,"").replace(/\s+models?$/i,"").trim();
   if(/^(?:model|models|unit)?$/i.test(sc)||/^this model$/i.test(subj.trim()))sc="";
   /* résolution du sujet en types de figurines */
   let types=null;const sk=nk(sc);
   if(!sk)types=T.map(t=>t.i);
   else{let h=T.filter(t=>t.k===sk);if(!h.length)h=T.filter(t=>(" "+t.k+" ").includes(" "+sk+" "));if(!h.length)h=T.filter(t=>(" "+sk+" ").includes(" "+t.k+" "));
    if(h.length===1)types=[h[0].i];else if(h.length>1&&T.length===h.length&&0)types=h.map(t=>t.i)}
   if(!types){iss("figurine concernée non identifiée : "+f.slice(0,100));return}
   const alts=altsOf(tail,inl,rest);if(!alts.length){iss("armes proposées non lues : "+f.slice(0,100));return}
   R.push({id:R.length,idx,txt:f,types,kind:per?"per":anyN?"any":"n",k:per?(k||1):k,per:per?+per[1]:null,cond,from:from?fromNames(from):[],req:req||[],alts,add})});
  return{rules:R,issues,issuesX}}
 const cache=new Map();
 /* noms d'équipement lus dans la fiche (avant toute correction) : base + options */
 function collectNames(M){const out=new Map();const add=(n,w)=>{if(!n)return;const k=nk(n);let e=out.get(k);if(!e){e={key:k,n,where:[]};out.set(k,e)}e.where.push(w)};
  Object.keys(M.base||{}).forEach(i=>(M.base[i]||[]).forEach(x=>add(x.n,{t:"base",ty:+i})));
  (M.rules||[]).forEach(r=>{(r.from||[]).forEach(n=>add(typeof n==="string"?n:n&&n.n,{t:"from",o:r.idx,r:r.id}));(r.req||[]).forEach(n=>add(typeof n==="string"?n:n&&n.n,{t:"req",o:r.idx,r:r.id}));(r.alts||[]).forEach(a=>a.forEach(x=>add(x.n,{t:"alt",o:r.idx,r:r.id})))});
  return[...out.values()]}
 function build(lib,adm){
  const T=parseTypes(lib);let M={lib,types:T,rules:[],base:{},issues:[],issuesX:[],usable:false,reliable:false,names:[]};
  if(T.length){const b=parseBase(lib,T),r=parseRules(lib,T,adm);M.base=b.base;M.rules=r.rules;M.issues=[...b.issues,...r.issues];M.issuesX=r.issuesX||[];
   M.names=collectNames(M);
   /* corrections de l'administrateur : les noms du texte sont remplacés par l'arme existante choisie (identité = nom canonique de l'arme) */
   if(adm){const cn=n=>{const c=adm.canon(n);return c==null?n:c};
    Object.keys(M.base).forEach(i=>{M.base[i]=(M.base[i]||[]).map(x=>({n:cn(x.n),q:x.q}))});
    M.rules.forEach(r=>{r.from=(r.from||[]).map(x=>cn(typeof x==="string"?x:x&&x.n));r.req=(r.req||[]).map(x=>cn(typeof x==="string"?x:x&&x.n));r.alts=r.alts.map(a=>a.map(x=>({n:cn(x.n),q:x.q})))});
    M.adm={gid:adm.gid,sig:adm.sig,rel:adm.rel||[]};
    /* restriction inapplicable : une arme dont AUCUN nom du texte (équipement de base, remplacements, ajouts) ne correspond, après les associations, ne peut jamais être portée :
       la restriction ne se déclenchera pas. Elle est signalée (la fiche passe en « vérification partielle ») au lieu d'être présentée comme fonctionnelle. */
    const reach=new Set();Object.keys(M.base).forEach(i=>(M.base[i]||[]).forEach(x=>reach.add(K(x.n))));
    M.rules.forEach(r=>{(r.from||[]).forEach(n=>reach.add(K(n)));(r.req||[]).forEach(n=>reach.add(K(n)));r.alts.forEach(a=>a.forEach(x=>reach.add(K(x.n))))});
    const dead=[];M.adm.rel.forEach(r=>{const ws=[...(r.a||[]),...(r.b||[]),...(r.conds||[]).filter(c=>c.t==="w").map(c=>c.cn||c.w),...((r.sets||[]).flat())],miss=[...new Set(ws.filter(w=>w&&!reach.has(K(w))))];if(miss.length)dead.push({id:r.id,t:r.t,miss})});
    M.adm.dead=dead;dead.forEach(d=>M.issues.push("restriction ajoutée dans L'Administratum inapplicable : aucune figurine ne peut porter « "+d.miss.map(n=>itemTxt(n)).join(" », « ")+" » d'après le texte (nom du texte non relié à l'arme)"))}
   /* options que le texte ne permet pas de lire : complétées par BSData (bsdata.js), toujours en noms anglais */
   try{if(typeof bsdRules==="function"){bsdRules(lib,M);const R=M.rules.filter(r=>r.bsd);if(R.length)collectNames({rules:R}).forEach(x=>{const e=M.names.find(z=>z.key===x.key);if(e)e.where.push(...x.where);else M.names.push(x)})}}catch(_){}
   const baseOk=T.every(t=>M.base[t.i]&&M.base[t.i].length);M.usable=baseOk;M.reliable=baseOk&&!M.issues.length;
   if(!baseOk)M.issues.push("équipement de base incomplet")}
  else M.issues.push("composition de l'unité non lue");
  return M}
 function model(lib){if(!lib)return null;const adm=ADM(lib),key=lib.id+"|"+((lib.wp&&lib.wp.opt)||[]).length+"|"+(D.man&&D.man.version||"")+"|"+(adm?adm.sig:"");if(cache.has(key))return cache.get(key);
  const M=build(lib,adm);if(cache.size>600)cache.clear();cache.set(key,M);return M}
 /* noms détectés, y compris dans les options que le moteur ne comprend pas (lecture simple du texte, jamais appliquée) */
 function fbNames(s){const t=String(s||"").replace(/\*\*/g,""),lines=t.split("\n"),f=lines[0].replace(/\s+/g," ").trim(),rest=lines.slice(1),out=[];
  const push=x=>{x=cleanName(String(x||"").replace(/^\d+\s*[x×]?\s*/,"").replace(/^(?:an?|one|the|up to \d+|up to \w+)\s+/i,""));if(x&&x.length<=60&&/[a-z]/i.test(x)&&!out.includes(x))out.push(x)};
  rest.forEach(l=>{const m=/^\s*[•■]\s*(.+)$/.exec(l);if(m)m[1].split(/\s+and\s+/i).forEach(push)});
  const i=f.indexOf(":");if(i>=0)f.slice(i+1).split(/,\s*(?:and\s+|or\s+)?|\s+or\s+/i).forEach(x=>x.split(/\s+and\s+/i).forEach(push));
  const m2=/(?:replaced?\s+(?:with|by)|equipped\s+with|can\s+take|can\s+have)\s+(.+?)\.?$/i.exec(f);if(m2&&!/following/i.test(m2[1]))m2[1].split(/,\s*(?:and\s+|or\s+)?|\s+or\s+/i).forEach(x=>x.split(/\s+and\s+/i).forEach(push));
  return out}
 function names(lib){const M=model(lib);if(!M)return{names:[],unread:[],opts:[]};const adm=ADM(lib);
  const opts=((lib.wp&&lib.wp.opt)||[]).map((t,i)=>({i,t:String(t||"")}));const covered=new Set(M.rules.map(r=>r.idx));
  const unread=[];opts.forEach(o=>{if(covered.has(o.i)||!o.t.trim())return;const x=(M.issuesX||[]).find(z=>z.idx===o.i);const f=o.t.split("\n")[0];
   if(!x&&(/^none\.?$/i.test(f.replace(/\*\*/g,"").trim())||/^\s*\*/.test(f)||/^a model can only/i.test(f)||/ is equipped with:/i.test(f)))return;
   unread.push({idx:o.i,msg:x?x.msg:"option non lue",names:fbNames(o.t)})});
  const all=M.names.map(x=>({key:x.key,n:x.n,where:x.where.slice()}));const have=new Set(all.map(x=>x.key));
  unread.forEach(u=>u.names.forEach(n=>{const k=nk(n);let e=all.find(x=>x.key===k);if(!e){e={key:k,n,where:[]};all.push(e)}e.where.push({t:"txt",o:u.idx})}));
  if(adm&&adm.names)Object.keys(adm.names).forEach(k=>{const x=adm.names[k];let e=all.find(z=>z.key===k);if(!e){e={key:k,n:x.n,where:[]};all.push(e)}e.man=true;e.where.push({t:"man",o:x.o})});
  return{names:all,unread,opts,M}}
 /* restrictions de l'administrateur */
 const relFind=(items,k)=>items.filter(x=>K(x.n)===k).reduce((s,x)=>s+(x.q||0),0);
 /* restrictions de l'administrateur (L'Administratum) : contrôle d'une configuration figurine par figurine.
    Une restriction peut être limitée à certains types de figurine (r.ty : sergent, chef…) ; sans équipement détaillé (figs absent) elle n'est pas contrôlable et n'est jamais comptée comme vérifiée. */
 function relCheck(M,size,final,errors,figs){const rels=(M.adm&&M.adm.rel)||[];if(!rels.length)return;const nm=n=>itemTxt(n),qy=(it,k)=>relFind(it,k),has=(it,k)=>qy(it,k)>0;
  const tyOn=r=>!!(r.ty&&r.ty.length),tyOk=(r,i)=>{if(!tyOn(r))return true;const f=figs&&figs[i],t=f&&M.types[f.t];return !!t&&r.ty.includes(t.k)};
  rels.forEach(r=>{if(tyOn(r)&&!figs)return;const ak=(r.a||[]).map(K),bk=(r.b||[]).map(K),E0=m=>({adm:r.id,sc:r.sc||null,msg:m});
   if(r.t==="qty"){const tot=final.reduce((s,it,i)=>tyOk(r,i)?s+qy(it,ak[0]):s,0),lm=v=>v==null||v===""?null:(r.per?Math.floor(size/r.per)*+v:+v),mx=lm(r.max),mn=lm(r.min),who=tyOn(r)?" (figurines concernées)":" dans l'unité";
    if(mx!=null&&tot>mx)errors.push(E0("« "+nm(r.a[0])+" » : maximum "+mx+who+" ("+tot+" prévus)"+(r.per?" pour "+size+" figurines":"")));
    if(mn!=null&&tot<mn)errors.push(E0("« "+nm(r.a[0])+" » : minimum "+mn+who+" ("+tot+" prévus)"+(r.per?" pour "+size+" figurines":"")));return}
   final.forEach((it,i)=>{if(!tyOk(r,i))return;const W=m=>Object.assign(E0(m),{fig:i});
    if(r.t==="inc"){if(has(it,ak[0]))bk.forEach((k,j)=>{if(has(it,k))errors.push(W("« "+nm(r.a[0])+" » ne peut pas être pris avec « "+nm(r.b[j])+" »"))})}
    else if(r.t==="req"){if(has(it,ak[0])){const ok=r.any?bk.some(k=>has(it,k)):bk.every(k=>has(it,k));if(!ok)errors.push(W(r.any?"« "+nm(r.a[0])+" » nécessite l'un de : "+r.b.map(nm).join(", "):"« "+nm(r.a[0])+" » nécessite « "+r.b.filter((n,j)=>!has(it,bk[j])).map(nm).join(" », « ")+" »"))}}
    else if(r.t==="exc"){const gn=r.g||[...r.a,...r.b],gk=gn.map(K),pres=gk.map((k,j)=>has(it,k)?j:-1).filter(j=>j>=0);if(pres.length>1)errors.push(W("Choix exclusif : « "+nm(gn[pres[0]])+" » et « "+nm(gn[pres[1]])+" » ne peuvent pas être pris ensemble"))}
    else if(r.t==="cnd"){if(has(it,ak[0])){(r.conds||[]).forEach(c=>{if(c.t==="size"){const ok=c.op==="<="?size<=c.n:size>=c.n;if(!ok)errors.push(W("« "+nm(r.a[0])+" » n'est possible que si l'unité compte "+(c.op==="<="?"au plus ":"au moins ")+c.n+" figurines"))}
      else{const k=K(c.cn||c.w),h=has(it,k);if(c.has?!h:h)errors.push(W("« "+nm(r.a[0])+" » n'est possible que si la figurine "+(c.has?"porte":"ne porte pas")+" « "+nm(c.cn||c.w)+" »"))}})}}
    /* combinaison interdite : la figurine ne peut pas porter TOUTES ces armes ensemble (même si chaque paire reste permise) */
    else if(r.t==="fbd"){const gn=r.g||[...r.a,...r.b],gk=gn.map(K);if(gk.length>1&&gk.every(k=>has(it,k)))errors.push(W("La combinaison « "+gn.map(nm).join(" » + « ")+" » n'est pas permise"))}
    /* combinaisons autorisées : parmi ces armes, la figurine ne peut porter que l'une des combinaisons listées (ou aucune) */
    else if(r.t==="alw"){const sets=(r.sets||[]).map(s=>s.map(K)),uk=[...new Set(sets.flat())],pres=uk.filter(k=>has(it,k));
     if(pres.length&&!sets.some(s=>s.length===pres.length&&s.every(k=>pres.includes(k)))){const nmOf=k=>{for(const s of r.sets||[])for(const n of s)if(K(n)===k)return n;return k};errors.push(W("Combinaison non autorisée : « "+pres.map(k=>nm(nmOf(k))).join(" » + « ")+" » (permises : "+(r.sets||[]).map(s=>s.map(nm).join(" + ")).join(" ; ")+")"))}}})})}
 /* « A remplace B » : l'équipement B disparaît quand A est choisi par une option (jamais d'ajout en plus) */
 function relReplace(M,items,added,fig){const rels=((M.adm&&M.adm.rel)||[]).filter(r=>r.t==="rep");if(!rels.length)return items;
  rels.forEach(r=>{if(r.ty&&r.ty.length){const t=fig&&M.types[fig.t];if(!t||!r.ty.includes(t.k))return}const ak=(r.a||[]).map(K),bk=(r.b||[]).map(K);if(!added.has(ak[0]))return;let n=relFind(items,ak[0]);bk.forEach(k=>{let rm=n;items=items.map(x=>{if(rm>0&&K(x.n)===k){const d=Math.min(rm,x.q);rm-=d;return x.q-d>0?{n:x.n,q:x.q-d}:null}return x}).filter(Boolean)})});return items}
 /* composition pour un effectif donné : types fixes + au plus un type variable */
 function counts(M,size){const T=M.types,fixed=T.filter(t=>t.min===t.max),flex=T.filter(t=>t.min!==t.max);
  const fs=fixed.reduce((a,t)=>a+t.min,0);
  if(flex.length===0)return fs===size?T.map(t=>({t:t.i,n:t.min})):null;
  if(flex.length===1){const n=size-fs;return n>=flex[0].min&&n<=flex[0].max?T.map(t=>({t:t.i,n:t.min===t.max?t.min:n})):null}
  let rest=size-fs-flex.reduce((a,t)=>a+t.min,0);if(rest<0)return null;const add={};flex.slice().sort((x,y)=>y.max-x.max).forEach(t=>{const a=Math.min(rest,t.max-t.min);add[t.i]=a;rest-=a});if(rest>0)return null;
  return T.map(t=>({t:t.i,n:t.min===t.max?t.min:t.min+add[t.i]}))}
 const flexN=M=>M.types.filter(t=>t.min!==t.max).length;
 const tally=figs=>{const g={};(figs||[]).forEach(f=>g[f.t]=(g[f.t]||0)+1);return g};
 /* composition réellement choisie : chaque type dans ses bornes, total = effectif */
 const compOk=(M,size,figs)=>{const g=tally(figs);let s=0;for(const t of M.types){const n=g[t.i]||0;if(n<t.min||n>t.max)return false;s+=n}return s===size}
 /* +1 / −1 figurine d'un type variable (compensé sur un autre type variable) ; null si impossible */
 function setCount(M,size,figs,ti,d){const g=tally(figs),T=M.types,fl=T.filter(t=>t.min!==t.max);if(fl.length<2)return null;
  const other=fl.filter(t=>t.i!==ti).pop();if(!other)return null;const a=(g[ti]||0)+d,bb=(g[other.i]||0)-d,tt=T[ti];
  if(a<tt.min||a>tt.max||bb<other.min||bb>other.max)return null;g[ti]=a;g[other.i]=bb;
  const used={};const out=[];T.forEach(t=>{for(let k=0;k<g[t.i];k++){const src=(figs||[]).filter(f=>f.t===t.i)[k];out.push(src?{t:t.i,c:JSON.parse(JSON.stringify(src.c||{}))}:{t:t.i,c:{}})}});return out}
 const compatible=(M,size)=>!!M.usable&&!!counts(M,size);
 function newFigs(M,size){const c=counts(M,size);if(!c)return null;const f=[];c.forEach(x=>{for(let i=0;i<x.n;i++)f.push({t:x.t,c:{}})});return f}
 /* adapte les figurines à un nouvel effectif (conserve les choix des premières) */
 function resize(M,size,figs){if(figs&&compOk(M,size,figs))return figs.map(f=>({t:f.t,c:JSON.parse(JSON.stringify(f.c||{}))}));const nf=newFigs(M,size);if(!nf)return null;const used={};(figs||[]).forEach(f=>{(used[f.t]=used[f.t]||[]).push(f)});const seen={};
  return nf.map(f=>{const a=used[f.t]||[];const i=seen[f.t]=(seen[f.t]||0);seen[f.t]++;return a[i]?{t:f.t,c:JSON.parse(JSON.stringify(a[i].c||{}))}:f})}
 const lim=(r,size)=>{let l=r.kind==="per"?Math.floor(size/r.per)*(r.k||1):r.kind==="any"?size:(r.k||1);if(r.cond){const q=r.cond;const ok=q.m==="more"?size>=q.n:q.m==="fewer"?size<=q.n:size===q.n;if(!ok)l=0}return l};
 const nameOf=a=>a.q>1?a.q+" × "+a.n:a.n;
 const altTxt=a=>a.map(x=>(()=>{try{return frName(x.n)}catch(_){return x.n}})()+(x.q>1?" ×"+x.q:"")).join(" + ");
 const itemTxt=n=>{try{return frName(n)}catch(_){return n}};
 /* équipement final d'une figurine ; renvoie aussi les erreurs de cette figurine */
 function figItems(M,fig){const err=[];const added=new Set();let items=(M.base[fig.t]||[]).map(x=>({n:x.n,q:x.q}));const chosen=[];Object.keys(fig.c||{}).forEach(rid=>{const r=M.rules[+rid];(fig.c[rid]||[]).forEach(ai=>chosen.push({r,ai}))});
  const pending=chosen.slice();let prog=true;const have=n=>items.filter(x=>K(x.n)===K(n)).reduce((a,x)=>a+x.q,0);
  while(pending.length&&prog){prog=false;for(let i=0;i<pending.length;i++){const {r,ai}=pending[i];
    if(!r||!r.types.includes(fig.t)||!r.alts[ai]){pending.splice(i,1);err.push({rule:r?r.id:null,msg:"option non applicable à cette figurine"});prog=true;break}
    const need=r.from.concat(r.req||[]);let okk=true;r.from.forEach(n=>{if(have(n)<1)okk=false});(r.req||[]).forEach(n=>{if(have(n)<1)okk=false});
    if(!okk)continue;
    r.from.forEach(n=>{let rm=1;items=items.map(x=>{if(rm&&K(x.n)===K(n)){rm--;return x.q>1?{n:x.n,q:x.q-1}:null}return x}).filter(Boolean)});
    r.alts[ai].forEach(a=>{added.add(K(a.n));const e=items.find(x=>K(x.n)===K(a.n));if(e)e.q+=a.q;else items.push({n:a.n,q:a.q})});pending.splice(i,1);prog=true;break}}
  pending.forEach(({r})=>err.push({rule:r.id,msg:"« "+(r.from.map(itemTxt).join(" + ")||"équipement")+" » n'est plus disponible (déjà remplacé ou absent)"}));
  items=relReplace(M,items,added,fig);
  return{items,err}}
 /* validation complète : erreurs précises (figurine, équipement, règle) */
 function validate(M,size,figs){const errors=[];if(!M||!M.usable)return{errors:[{msg:"équipement non vérifiable pour cette fiche"}],final:[]};
  if(!counts(M,size))return{errors:[{msg:"effectif "+size+" non prévu pour cette composition"}],final:[]};
  if(!compOk(M,size,figs))errors.push({msg:"composition incohérente pour "+size+" figurines"});
  const use={},final=[];
  (figs||[]).forEach((f,i)=>{const fi=figItems(M,f);final.push(fi.items);fi.err.forEach(e=>errors.push({fig:i,rule:e.rule,msg:e.msg}));
   Object.keys(f.c||{}).forEach(rid=>{if((f.c[rid]||[]).length>1)errors.push({fig:i,rule:+rid,msg:"Une seule option à la fois pour « "+((M.rules[+rid]||{from:[]}).from.map(itemTxt).join(" + ")||"cette option")+" »"})});
   Object.keys(f.c||{}).forEach(rid=>{if((f.c[rid]||[]).length){(use[rid]=use[rid]||[]).push(i)}})});
  relCheck(M,size,final,errors,figs);
  /* restrictions BSData (limites, « par tranche de N », conditions, messages) : contrôle strict quand la fiche est reconnue */
  try{if(typeof bsdCheck==="function")bsdCheck(M,size,final,errors,figs)}catch(_){}
  Object.keys(use).forEach(rid=>{const r=M.rules[+rid];if(!r)return;const L=lim(r,size);if(use[rid].length>L)errors.push({rule:r.id,figs:use[rid],fig:use[rid][L],msg:L?"Maximum "+L+" figurine"+(L>1?"s":"")+" pour cette option ("+size+" figurines)":"Option non permise à "+size+" figurine"+(size>1?"s":"")})});
  return{errors,final}}
 /* état de vérification d'une configuration : jamais de « validée » pour ce que le moteur ne peut pas contrôler
    full = entièrement vérifiée · partial = aucune erreur, mais une partie des règles n'est pas contrôlable · bad = invalide · need = information supplémentaire nécessaire */
 function verify(lib,size,figs){const M=model(lib);
  if(!M)return{state:"need",why:["fiche non liée à la bibliothèque"]};
  if(!M.usable)return{state:"need",M,why:["composition ou équipement de base non lus : la fiche n'est pas vérifiable figurine par figurine"].concat((M.issues||[]).slice(0,2))};
  if(!counts(M,size))return{state:"need",M,why:["effectif "+size+" non prévu pour cette composition"]};
  if(!figs||figs.length!==size)return{state:"need",M,why:["équipement non détaillé figurine par figurine"]};
  const v=validate(M,size,figs);if(v.errors.length)return{state:"bad",M,errors:v.errors,why:v.errors.slice(0,3).map(e=>e.msg)};
  if(!M.reliable)return{state:"partial",M,why:(M.issues||[]).slice(0,4)};
  return{state:"full",M,why:[]}}
 /* options offertes à une figurine, avec état et raison */
 function options(M,size,figs,i){const f=figs[i],out=[];const base=validate(M,size,figs).errors.map(e=>e.msg+"|"+(e.fig!=null?e.fig:""));
  M.rules.forEach(r=>{if(!r.types.includes(f.t))return;const cur=(f.c[r.id]||[]);const alts=r.alts.map((a,ai)=>{
    const sel=cur.includes(ai);const test=figs.map((g,j)=>j===i?{t:g.t,c:Object.assign({},g.c,{[r.id]:sel?[]:[ai]})}:g);
    const v=validate(M,size,test);/* une erreur BSData « souple » (minimum, « tous ou aucun ») se corrige par les choix suivants : elle ne verrouille pas l'option */
    const nw=v.errors.filter(e=>!e.soft&&!base.includes(e.msg+"|"+(e.fig!=null?e.fig:""))).sort((a,b)=>(a.bsd?1:0)-(b.bsd?1:0));
    return{ai,txt:altTxt(a),sel,ok:sel||!nw.length,why:sel?"":(nw[0]?nw[0].msg:"")}});
   out.push({rule:r,alts,cur,from:r.from.map(itemTxt).join(" + "),cap:lim(r,size)})});
  return out}
 /* totaux par arme (clé canonique) sur toute l'unité */
 function totals(final){const t={};final.forEach(its=>its.forEach(x=>{const k=K(x.n);t[k]=(t[k]||{n:x.n,q:0});t[k].q+=x.q}));return t}
 /* reconstitue des figurines à partir de totaux d'armes (anciennes configurations) ; renvoie null si impossible */
 /* noms d'armes saisis ailleurs (ALN, import PDF) : rapprochement avec les armes de l'unité, jamais ambigu */
 const tk=s=>nk(String(s||"").replace(/^➤\s*/,"").replace(/\(.*?\)/g,"").split(/\s+[-–]\s+/)[0]).split(" ").map(w=>w.length>3&&/[sx]$/.test(w)?w.slice(0,-1):w).filter(w=>w&&!/^(?:de|du|des|la|le|les|d|l|a|au|aux|et|the|of)$/.test(w)),fz=(a,b)=>{if(a===b)return true;if(a.length<6||b.length<6||Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;let j=0;while(j<a.length-i&&j<b.length-i&&a[a.length-1-j]===b[b.length-1-j])j++;const A=a.slice(i,a.length-j),B=b.slice(i,b.length-j);return A.length<=1&&B.length<=1||(A.length===2&&B.length===2&&A[0]===B[1]&&A[1]===B[0])},
 has=(S,x)=>S.has(x)||[...S].some(y=>fz(x,y)),sub=(a,B)=>a.length>0&&a.every(x=>has(B,x));
 let ALIAS=(name,cands)=>{const nt=tk(name);if(!nt.length)return null;const N=new Set(nt);
  const hits=cands.filter(c=>{const en=tk(c);let fr=[];try{const r=tName(c);fr=tk(r.t);if(r.prop)fr=fr.concat(tk(r.prop))}catch(_){}const U=new Set([...en,...fr]);return sub(nt,U)||sub(en,N)||sub(fr,N)});
  return hits.length===1?hits[0]:null};const setAlias=f=>{ALIAS=f};
 function unitNames(M){const o=new Map();const add=n=>{if(n&&!o.has(K(n)))o.set(K(n),n)};Object.values(M.base||{}).forEach(l=>(l||[]).forEach(x=>add(x.n)));(M.rules||[]).forEach(r=>{(r.from||[]).forEach(n=>add(typeof n==="string"?n:n&&n.n));(r.alts||[]).forEach(a=>a.forEach(x=>add(x.n)))});return o}
 function fromCounts(M,size,wq){const figs=newFigs(M,size);if(!figs)return null;const tot={};const UN=ALIAS?unitNames(M):null;
  Object.keys(wq||{}).forEach(k=>{let b=K(k);if(UN&&!UN.has(b)){try{const a=ALIAS(k,[...UN.values()]);if(a)b=K(a)}catch(_){}}tot[b]=Math.max(tot[b]||0,wq[k])});
  const baseTot=totals(figs.map(f=>(M.base[f.t]||[]).map(x=>({n:x.n,q:x.q}))));
  M.rules.forEach(r=>{r.alts.forEach((a,ai)=>{let n=Infinity;a.forEach(x=>{const k=K(x.n);const extra=(tot[k]||0)-((baseTot[k]&&baseTot[k].q)||0);n=Math.min(n,Math.floor(Math.max(0,extra)/Math.max(1,x.q)))});
     if(!isFinite(n)||n<=0)return;
     for(let j=0;j<figs.length&&n>0;j++){const f=figs[j];if(!r.types.includes(f.t)||(f.c[r.id]||[]).length)continue;
      const t=JSON.parse(JSON.stringify(figs));t[j].c[r.id]=[ai];const v=validate(M,size,t);if(!v.errors.length){figs[j].c[r.id]=[ai];n--}}})});
  return figs}
 return{fbNames,model,names,verify,reset:()=>cache.clear(),rel:relCheck,counts,compatible,newFigs,resize,setCount,flexN,tally,validate,options,totals,fromCounts,setAlias,alias:(n,c)=>ALIAS(n,c),figItems,lim,itemTxt,altTxt}})();
