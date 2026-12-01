/* ===== Centre « À VÉRIFIER » : contrôler, rechercher, corriger, compléter et valider toute la bibliothèque =====
   Principe : les fiches de la bibliothèque (D) restent la référence unique. Chaque correction de l'utilisateur est une COUCHE
   enregistrée à part (LB().cx, LB().ovr, LB().tr), ré-appliquée sur D à chaque chargement ; les fiches de collection et les listes
   qui en dépendent sont mises à jour par les mêmes fonctions que les mises à jour de la bibliothèque (pushUnitToSheet / pushSheetToLists).
   Rien n'est inventé : une alerte ne disparaît que si la donnée est réellement renseignée, puis validée par l'utilisateur. */
const CXS={o:{},od:{},tab:"v",v:"a",cat:"",kind:"",done:false,more:25,q:"",qs:"",ed:null,msg:"",hist:false,qmore:30};
function cx(){const lb=LB();if(!lb.cx)lb.cx={v:1};const c=lb.cx;["st","w","wl","pr","ab","comp","del","trk","kw"].forEach(k=>{if(!c[k])c[k]={}});["hist","rules","strs"].forEach(k=>{if(!c[k])c[k]=[]});return c}
const cxRaw=w=>String(w==null?"":w).replace(/"/g,"").trim();
const cxWn=w=>String(w.n||"").replace(/^➤\s*/,"").trim();
const cxKind=(w,def)=>def||(/m[êe]l|melee/i.test(String(w.r||""))?"m":"t");
const cxWk=(w,k)=>k+"|"+nk(cxWn(w));
/* ----- chemins de sauvegarde (pour l'historique et l'annulation) ----- */
function cxRoot(p){const lb=LB();return p==="cx"?cx():p==="ovr"?(lb.ovr=lb.ovr||{}):p==="tr"?lb.tr:null}
function cxGet(path){let o=cxRoot(path[0]);for(let i=1;i<path.length&&o!=null;i++)o=o[path[i]];return o}
function cxSet(path,val){let o=cxRoot(path[0]);for(let i=1;i<path.length-1;i++){if(o[path[i]]==null)o[path[i]]={};o=o[path[i]]}const k=path[path.length-1];if(val===undefined)delete o[k];else o[k]=clone(val)}
/* ----- application de la couche utilisateur sur une fiche de la bibliothèque (idempotent) ----- */
function cxApply(u){if(!u)return;const c=cx(),id=u.id;if(!u._o)u._o={rw:clone(u.rw||[]),mw:clone(u.mw||[]),pr:clone(u.pr||[]),ab:clone(u.ab||[]),comp:u.wp&&u.wp.comp?clone(u.wp.comp):null,hasWp:!!u.wp,kw:clone(u.kw||[])};
 const o=u._o,W=c.w[id],P=c.pr[id],A=c.ab[id],C=c.comp[id],K=c.kw[id];if(!W&&!P&&!A&&!C&&!K&&!u._cx)return;
 u.rw=clone(o.rw);u.mw=clone(o.mw);u.pr=clone(o.pr);u.ab=clone(o.ab);u.kw=clone(o.kw||[]);if(o.hasWp||C){u.wp=u.wp||{};if(o.comp)u.wp.comp=clone(o.comp);else delete u.wp.comp}
 try{applyOvr()}catch(_){}
 const kk=["r","a","sk","s","ap","d","kw"];
 if(W){const mod=W.mod||{},del=new Set(W.del||[]);
  [["rw","t"],["mw","m"]].forEach(([f,k])=>{u[f]=(u[f]||[]).filter(w=>!del.has(cxWk(w,k))).map(w=>{const m=mod[cxWk(w,k)];if(m){kk.forEach(x=>{if(m[x]!==undefined)w[x]=clone(m[x])});if(m.n)w.n=m.n}return w})});
  (W.add||[]).forEach(w=>{const k=cxKind(w,w.k),f=k==="m"?"mw":"rw";if(!(u[f]||[]).some(x=>cxWk(x,k)===cxWk(w,k))){(u[f]=u[f]||[]).push(Object.assign({},clone(w),{r:k==="m"?"Melee":w.r,_cx:1}))}});
  (W.ref||[]).forEach(id2=>{const r=c.wl[id2];if(!r)return;const k=cxKind(r,r.k),f=k==="m"?"mw":"rw";if(!(u[f]||[]).some(x=>cxWk(x,k)===cxWk(r,k)))(u[f]=u[f]||[]).push(Object.assign({},clone(r),{r:k==="m"?"Melee":r.r,_cx:1,_ref:id2}))})}
 if(P)Object.keys(P).forEach(k=>{const p=P[k],i=u.pr.findIndex(x=>nk(x.n)===k);if(p.del){if(i>=0)u.pr.splice(i,1)}else if(i>=0)Object.assign(u.pr[i],clone(p));else if(p.first)u.pr.unshift(clone(p));else u.pr.push(clone(p))});
 if(A&&A.del)u.ab=(u.ab||[]).filter(a=>!A.del.includes(nk(a.n)));
 if(K){u.kw=(u.kw||[]).filter(k=>!(K.del||[]).includes(nk(k)));(K.add||[]).forEach(k=>{if(!u.kw.some(x=>nk(x)===nk(k)))u.kw.push(k)})}
 if(A&&A.add)A.add.forEach(a=>{if(!(u.ab||[]).some(x=>nk(x.n)===nk(a.n)))(u.ab=u.ab||[]).push({n:a.n,d:a.d,ty:"Unité",_cx:1})});
 if(C){u.wp=u.wp||{};u.wp.comp=clone(C)}
 u._cx=1}
function cxApplyAll(){try{const c=cx();(c.rules||[]).forEach(r=>{if(!D.rules.some(x=>x.n===r.n))D.rules.push({n:r.n,d:r.d,_cx:1})});(c.strs||[]).forEach(s=>{if(!D.str.some(x=>x.id===s.id))D.str.push(Object.assign({_cx:1},s))});Object.keys(c.del||{}).forEach(k=>{const id=k.replace(/^[a-z]+:/,'');if(k.indexOf('units:')===0){const i=D.units.findIndex(u=>u.id===id);if(i>=0){D.units.splice(i,1);delete D.byId[id]}}else{const A=k.indexOf('rules:')===0?[D.rules,x=>x.n===id]:k.indexOf('strat:')===0?[D.str,x=>x.id===id]:k.indexOf('enh:')===0?[D.enh,x=>x.id===id]:null;if(A){const i=A[0].findIndex(A[1]);if(i>=0)A[0].splice(i,1)}}});[...new Set([...Object.keys(c.w),...Object.keys(c.pr),...Object.keys(c.ab),...Object.keys(c.comp),...Object.keys(c.kw)])].forEach(id=>cxApply(D.byId[id]))}catch(e){try{console.error(e)}catch(_){}}}
/* ----- propagation vers les fiches de collection et les listes ----- */
function cxSyncWeapons(m,u){let n=0;try{const W=(cx().w[u.id]||{}),have=(a,w)=>(m.weapons||[]).some(x=>nk(x.name)===nk(a.name)&&(x.range==="Mêlée")===(a.range==="Mêlée"));
 [...(u.rw||[]).map(w=>wToApp(w,false)),...(u.mw||[]).map(w=>wToApp(w,true))].forEach(a=>{if(!have(m,a)){(m.weapons=m.weapons||[]).push(a);n++}});
 (W.del||[]).forEach(k=>{const[kind,nm0]=k.split("|");const i=(m.weapons||[]).findIndex(x=>nk(x.name)===nm0||nk(x.name)===nk(tName(nm0).t)&&true?((x.range==="Mêlée")===(kind==="m")):false);if(i>=0){m.weapons.splice(i,1);n++}})}catch(_){}return n}
function cxPush(u,old){let sheets=0,lists=0;try{unitsOfSheets().filter(([m,x])=>x.id===u.id).forEach(([m])=>{pushUnitToSheet(m,u,old,true);cxSyncWeapons(m,u);const nl=pushSheetToLists(m);sheets++;lists+=nl});try{window.BLDSYNC&&window.BLDSYNC()}catch(_){}}catch(e){try{console.error(e)}catch(_){}}try{Object.keys(AM).forEach(k=>delete AM[k])}catch(_){}return{sheets,lists}}
function cxReapply(unitIds){const out={sheets:0,lists:0};[...new Set(unitIds)].forEach(id=>{const u=D.byId[id];if(!u)return;const old=clone(Object.assign({},u,{_o:undefined}));cxApply(u);const r=cxPush(u,old);out.sheets+=r.sheets;out.lists+=r.lists});CXI=null;SI=null;return out}
/* ----- historique : ancienne et nouvelle valeur, annulation ----- */
function cxEdit(label,ref,paths,fn){const before=paths.map(p=>clone(cxGet(p))),r=fn();const after=paths.map(p=>clone(cxGet(p)));const c=cx();
 c.hist.unshift({id:Date.now().toString(36)+Math.random().toString(36).slice(2,5),at:Date.now(),label,ref,paths,before,after});if(c.hist.length>400)c.hist.length=400;sv();return r}
function cxUndo(id){const c=cx(),h=c.hist.find(x=>x.id===id);if(!h||h.undone)return false;h.paths.forEach((p,i)=>cxSet(p,h.before[i]));h.undone=Date.now();
 const units=[];if(h.ref&&h.ref.unit)units.push(h.ref.unit);if(h.ref&&h.ref.wid)Object.keys(c.w).forEach(u=>{if((c.w[u].ref||[]).includes(h.ref.wid))units.push(u)});
 try{applyOvr()}catch(_){}cxReapply(units);sv();return true}
const cxHistDesc=h=>{const f=(v)=>{if(v==null)return"∅";const s=typeof v==="string"?v:JSON.stringify(v);return s.length>90?s.slice(0,90)+"…":s};return h.paths.map((p,i)=>(h.before[i]===undefined?"nouveau":f(h.before[i]))+" → "+(h.after[i]===undefined?"supprimé":f(h.after[i]))).join(" | ")};
/* ===== détection des problèmes ===== */
let CXI=null,CXK="";
const CAT={units:"Unités et figurines",weapons:"Armes et équipements",abilities:"Compétences et mots-clés",rules:"Règles et capacités",strats:"Stratagèmes et améliorations",trans:"Traductions",dups:"Doublons et incohérences"};
const KND={missing:"Donnée manquante",incoh:"Donnée incohérente",unver:"Donnée non vérifiée",dup:"Doublon potentiel"};
const PRIO={1:"Haute",2:"Moyenne",3:"Basse"};
const isBlank=v=>v==null||String(v).trim()==="";
function cxState(id){return cx().st[id]||null}
function cxIssues(){if(!D.ready)return[];const c=cx(),key=(D.man&&D.man.version||"")+"|"+D.units.length+"|"+c.hist.length+"|"+Object.keys(c.st).length+"|"+(LB().tr?Object.keys(LB().tr).length:0);if(CXI&&CXK===key)return CXI;
 const out=[],add=x=>{x.state=(cxState(x.id)||{}).s||"todo";out.push(x)};
 const uref=u=>({t:"unit",id:u.id}),un=u=>tName(u.n).t+(u._c?" · "+facLbl(u):"");
 D.units.forEach(u=>{
  /* 1. profils */
  try{const mm=modelsMissing(u);if(mm.length)add({id:"pm|"+u.id,cat:"units",kind:"missing",pr:1,name:tName(u.n).t,sub:facLbl(u),title:"Profil de « "+mm.join(" / ")+" » absent",why:"La bibliothèque n'a pas les caractéristiques (M, E, SV, PV, CD, CO) de ce type de figurine : l'appli utilise celles d'un autre profil. Ajoute le profil manquant.",ref:Object.assign(uref(u),{pm:mm[0]}),done:()=>!modelsMissing(u).length})}catch(_){}
  (u.pr||[]).forEach(p=>{const mis=["M","E","SV","PV","CD","CO"].filter(k=>isBlank(p[k]));if(mis.length)add({id:"ps|"+u.id+"|"+nk(p.n),cat:"units",kind:"missing",pr:1,name:tName(u.n).t+" — "+p.n,sub:facLbl(u),title:"Caractéristiques vides : "+mis.join(", "),why:"Certaines caractéristiques de ce profil ne sont pas renseignées.",ref:uref(u),done:()=>!["M","E","SV","PV","CD","CO"].some(k=>isBlank(((D.byId[u.id].pr||[]).find(x=>nk(x.n)===nk(p.n))||{})[k]))})});
  if(u.wp&&!(u.wp.comp||[]).length&&u.wp.loadout)add({id:"pc|"+u.id,cat:"units",kind:"missing",pr:3,name:tName(u.n).t,sub:facLbl(u),title:"Composition non renseignée",why:"L'équipement de base est connu mais pas la composition de l'unité (nombre de chaque type de figurine).",ref:uref(u),done:()=>!!((D.byId[u.id].wp||{}).comp||[]).length});
  /* 2. armes */
  [["rw","t"],["mw","m"]].forEach(([f,k])=>(u[f]||[]).forEach(w=>{const mis=[["r","Portée"],["a","Attaques"],["sk","CT/CC"],["s","Force"],["ap","PA"],["d","Dégâts"]].filter(([x])=>(k==="m"&&x==="r")?false:isBlank(w[x])).map(x=>x[1]);
   if(mis.length)add({id:"wp|"+u.id+"|"+cxWk(w,k),cat:"weapons",kind:"missing",pr:2,name:tName(cxWn(w)).t,sub:"Arme de "+tName(u.n).t,title:"Profil incomplet : "+mis.join(", "),why:"Cette arme n'a pas toutes ses caractéristiques. Complète-les.",ref:{t:"weapon",unit:u.id,k:cxWk(w,k)},done:()=>{const uu=D.byId[u.id],ww=((uu[f]||[]).find(x=>cxWk(x,k)===cxWk(w,k)))||{};return ![["r"],["a"],["sk"],["s"],["ap"],["d"]].some(([x])=>(k==="m"&&x==="r")?false:isBlank(ww[x]))}})}));
  /* 3. compétences */
  (u.ab||[]).forEach(a=>{if(isBlank(a.d)&&a.n)add({id:"ab|"+u.id+"|"+nk(a.n),cat:"abilities",kind:"missing",pr:2,name:tAB(a.n).t,sub:"Compétence de "+tName(u.n).t,title:"Description absente",why:"Cette compétence n'a pas de texte. Écris sa description.",ref:{t:"ability",unit:u.id,n:a.n},done:()=>!isBlank((((D.byId[u.id].ab||[]).find(x=>nk(x.n)===nk(a.n)))||{}).d)})})});
 (D.rules||[]).forEach(r=>{if(isBlank(r.d)&&r.n)add({id:"ru|"+nk(r.n),cat:"rules",kind:"missing",pr:2,name:r.n,sub:"Règle",title:"Description absente",why:"Cette règle n'a pas de texte.",ref:{t:"rule",id:r.n},done:()=>!isBlank(((D.rules.find(x=>x.n===r.n))||{}).d)})});
 D.str.forEach(s=>{const mis=[["fx","Effet"],["when","Moment"]].filter(([f])=>isBlank(s[f])).map(x=>x[1]);if(isBlank(s.cp))mis.push("Coût en PC");if(mis.length)add({id:"st|"+s.id,cat:"strats",kind:"missing",pr:2,name:tName(s.n).t,sub:"Stratagème"+(s.det?" · "+tName(s.det).t:""),title:"Information absente : "+mis.join(", "),why:"Ce stratagème n'est pas complet.",ref:{t:"strat",id:s.id},done:()=>{const x=D.str.find(y=>y.id===s.id)||{};return !isBlank(x.fx)&&!isBlank(x.when)&&!isBlank(x.cp)}})});
 D.enh.forEach(e=>{if(isBlank(e.d))add({id:"en|"+e.id,cat:"strats",kind:"missing",pr:2,name:tName(e.n).t,sub:"Amélioration",title:"Description absente",why:"Cette amélioration n'a pas de texte.",ref:{t:"enh",id:e.id},done:()=>!isBlank((D.enh.find(y=>y.id===e.id)||{}).d)})});
 /* 4. traductions non vérifiées (une seule ligne par nom) */
 const seen=new Set();
 D.units.forEach(u=>{const t=tName(u.n);if(t.st==="chk"&&t.prop&&!seen.has("u"+nk(u.n))){seen.add("u"+nk(u.n));add({id:"tu|"+nk(u.n),cat:"trans",kind:"unver",pr:3,name:u.n,sub:"Nom d'unité",title:"Traduction proposée, non vérifiée : « "+t.prop+" »",why:"Ce nom français est une proposition automatique. Confirme-le ou corrige-le.",ref:{t:"tr",en:u.n,fr:t.prop},done:()=>tName(u.n).st==="ok"})}});
 /* 5. incohérences de traduction : deux armes différentes d'une même unité avec le même nom français */
 D.units.forEach(u=>{const m=new Map();[...(u.rw||[]),...(u.mw||[])].forEach(w=>{const en=cxWn(w).split(/\s+[-–]\s+/)[0],fr=nk(tName(en).t);if(!fr||fr===nk(en))return;const l=m.get(fr)||new Set();l.add(nk(en));m.set(fr,l)});
  m.forEach((set,fr)=>{if(set.size>1)add({id:"tc|"+u.id+"|"+fr,cat:"trans",kind:"incoh",pr:2,name:tName(u.n).t,sub:"Armes de "+tName(u.n).t,title:"Même nom français pour "+set.size+" armes différentes",why:"Plusieurs armes différentes de cette unité reçoivent la même traduction : « "+fr+" ». Vérifie laquelle est correcte.",ref:{t:"unit",id:u.id},done:()=>false})})});
 /* 6. doublons potentiels */
 const byName=new Map();D.units.forEach(u=>{const k=nk(u.n)+"|"+(u.f||[]).slice().sort().join(",");const l=byName.get(k)||[];l.push(u);byName.set(k,l)});
 byName.forEach(l=>{if(l.length>1)add({id:"du|"+l.map(x=>x.id).sort().join("+"),cat:"dups",kind:"dup",pr:2,name:tName(l[0].n).t,sub:facLbl(l[0]),title:l.length+" fiches portent le même nom dans la même faction",why:"Ces fiches sont peut-être des doublons. Compare-les avant de décider.",ref:{t:"unit",id:l[0].id},done:()=>false})});
 D.units.forEach(u=>{const m=new Map();[["rw","t"],["mw","m"]].forEach(([f,k])=>(u[f]||[]).forEach(w=>{const key=cxWk(w,k);m.set(key,(m.get(key)||0)+1)}));m.forEach((n,k)=>{if(n>1)add({id:"dw|"+u.id+"|"+k,cat:"dups",kind:"dup",pr:2,name:k.split("|")[1],sub:"Armes de "+tName(u.n).t,title:"Arme présente "+n+" fois dans la même unité",why:"La même arme apparaît plusieurs fois dans cette fiche.",ref:{t:"unit",id:u.id},done:()=>false})})});
 CXI=out;CXK=key;return out}
function cxResolved(i){try{return i.done?i.done():false}catch(_){return false}}
/* ===== recherche universelle (français et anglais) ===== */
let SI=null,SK="";
function cxIndex(){if(!D.ready)return[];const key=(D.man&&D.man.version||"")+"|"+D.units.length+"|"+cx().hist.length+"|"+Object.keys(LB().tr||{}).length;if(SI&&SK===key)return SI;const out=[],seen=new Set(),add=(t,en,fr,sub,ref)=>{const k=t+"|"+JSON.stringify(ref);if(seen.has(k))return;seen.add(k);out.push({t,en:String(en||""),fr:String(fr||""),sub,ref,h:nk(en+" "+fr)})};
 D.units.forEach(u=>{add("unit",u.n,tName(u.n).t,facLbl(u),{t:"unit",id:u.id});
  (u.pr||[]).forEach(p=>{if(nk(p.n)!==nk(u.n))add("model",p.n,tName(p.n).t,"Figurine de "+tName(u.n).t,{t:"unit",id:u.id,focus:"pr"})});
  [["rw","t"],["mw","m"]].forEach(([f,k])=>(u[f]||[]).forEach(w=>{const en=cxWn(w);add("weapon",en,tName(en.split(/\s+[-–]\s+/)[0]).t,"Arme de "+tName(u.n).t,{t:"weapon",unit:u.id,k:cxWk(w,k)})}));
  (u.ab||[]).forEach(a=>add("ability",a.n,tAB(a.n).t,"Compétence de "+tName(u.n).t,{t:"ability",unit:u.id,n:a.n}));
  const pc=(typeof pcOf==="function"?pcOf(u):null);((pc&&pc.wg)||[]).forEach(w=>add("equip",w.n,tName(w.n).t,"Équipement payant de "+tName(u.n).t,{t:"unit",id:u.id}))});
 const kws=new Set();D.units.forEach(u=>(u.kw||[]).forEach(k=>kws.add(k)));kws.forEach(k=>add("kw",k,tKW(k).t,"Mot-clé",{t:"kw",id:k}));
 (D.rules||[]).forEach(r=>add("rule",r.n,tAB(r.n).t,"Règle",{t:"rule",id:r.n}));
 D.str.forEach(s=>add("strat",s.n,tName(s.n).t,"Stratagème"+(s.det?" · "+tName(s.det).t:""),{t:"strat",id:s.id}));
 D.enh.forEach(e=>add("enh",e.n,tName(e.n).t,"Amélioration",{t:"enh",id:e.id}));
 D.dets.forEach(d=>add("det",d.n,tName(d.n).t,"Détachement",{t:"det",id:d.id}));
 (cx().rules||[]).forEach(r=>add("rule",r.n,r.fr||r.n,"Règle créée par toi",{t:"rule",id:r.n}));
 SI=out;SK=key;return out}
function cxSearch(q){const T=nk(q).split(" ").filter(Boolean);if(!T.length)return[];return cxIndex().filter(x=>T.every(w=>x.h.includes(w))).sort((a,b)=>{const ea=nk(a.en)===nk(q)||nk(a.fr)===nk(q),eb=nk(b.en)===nk(q)||nk(b.fr)===nk(q);return (eb-ea)||(a.t==="unit"?-1:0)-(b.t==="unit"?-1:0)||a.en.localeCompare(b.en)})}

/* ===== opérations d'écriture ===== */
function cxMsg(t){CXS.msg=t;try{toast(t)}catch(_){}}
function cxSetTr(en,fr,label){const k="n:"+nk(en),f=String(fr||"").trim();if(!f)return false;cxEdit(label||"Traduction de « "+en+" »",{tr:en},[["tr",k]],()=>{LB().tr[k]={fr:f,st:"ok",at:Date.now(),src:"centre"}});CXI=null;SI=null;return true}
function cxUsage(u,key){/* éléments qui utilisent encore cette arme : fiches de collection et listes */
 const out=[],nm=key?tName(key.split("|")[1]).t:"",nmk=key?nk(key.split("|")[1]):"";
 const same=w=>{const x=nk(w.name||"");return x===nk(nm)||x===nmk||nk(tName(w.name).t)===nk(nm)};
 unitsOfSheets().filter(([m,x])=>x.id===u.id).forEach(([m])=>{(S.lists||[]).forEach(l=>(l.units||[]).forEach(p=>{[p,...(p.subs||[])].forEach(q=>{if(q.ref===m.ref&&(q.weapons||[]).some(same))out.push("Liste « "+l.name+" » : "+m.name)})}))});return out}
function cxUnitUsage(u){const out=[];unitsOfSheets().filter(([m,x])=>x.id===u.id).forEach(([m])=>{out.push("Fiche de collection « "+m.name+" »");(S.lists||[]).forEach(l=>(l.units||[]).forEach(p=>{if(p.ref===m.ref||(p.subs||[]).some(s=>s.ref===m.ref))out.push("Liste « "+l.name+" »")}))});return[...new Set(out)]}
/* ----- unité ----- */
function cxSaveUnit(u,v){const c=cx(),id=u.id,changes=[];
 const fr=(v.fr||"").trim();if(fr&&nk(fr)!==nk(tName(u.n).t)){cxSetTr(u.n,fr,"Nom français de « "+u.n+" »");changes.push("nom")}
 cxEdit("Fiche « "+tName(u.n).t+" »",{unit:id},[["cx","pr",id],["cx","comp",id],["ovr","units:"+id]],()=>{
  (u.pr||[]).forEach(p=>{const k=nk(p.n),mod={};["M","E","SV","PV","CD","CO","inv"].forEach(s=>{const nv=v["pr:"+k+":"+s];if(nv!==undefined&&String(nv).trim()!==String(p[s]==null?"":p[s]).trim()&&!(nv===""&&p[s]==null))mod[s]=String(nv).trim()});
   if(Object.keys(mod).length){c.pr[id]=c.pr[id]||{};c.pr[id][k]=Object.assign({},c.pr[id][k]||{n:p.n},mod);changes.push("profil")}});
  if(v.comp!==undefined){const lines=String(v.comp).split("\n").map(x=>x.trim()).filter(Boolean),cur=((u.wp||{}).comp||[]);if(JSON.stringify(lines)!==JSON.stringify(cur)){if(lines.length)c.comp[id]=lines;else delete c.comp[id];changes.push("composition")}}
  if(v.pts!==undefined&&String(v.pts).trim()!==""&&+v.pts!==+u.pts&&!isNaN(+v.pts)){const lb=LB();lb.ovr=lb.ovr||{};lb.ovr["units:"+id]=Object.assign({},lb.ovr["units:"+id]||{},{pts:+v.pts});changes.push("points")}});
 const r=cxReapply([id]);CXI=null;cxTouch(id);return{changes,r}}
function cxTouch(id){const c=cx();cxIssues().forEach(i=>{const r=i.ref||{};if((r.id===id&&r.t==="unit")||r.unit===id){const s=c.st[i.id];if(!s||s.s!=="ok")c.st[i.id]={s:"prog",at:Date.now()}}});sv()}
function cxAddProfile(u,name,st,first){const c=cx(),id=u.id,k=nk(name);if(!k)return"Donne un nom au profil.";if((u.pr||[]).some(p=>nk(p.n)===k))return"Ce profil existe déjà : modifie-le plutôt.";
 const p=Object.assign({n:name.trim(),_cx:1},st);if(first)p.first=true;cxEdit("Profil « "+name+" » ajouté à « "+tName(u.n).t+" »",{unit:id},[["cx","pr",id]],()=>{c.pr[id]=c.pr[id]||{};c.pr[id][k]=p});cxReapply([id]);cxTouch(id);return""}
function cxAddAbility(u,name,desc){const c=cx(),id=u.id;if(!nk(name))return"Donne un nom à la compétence.";if(isBlank(desc))return"Écris la description : une compétence sans texte serait incomplète.";if((u.ab||[]).some(a=>nk(a.n)===nk(name)))return"Cette compétence existe déjà dans cette fiche.";
 cxEdit("Compétence « "+name+" » ajoutée à « "+tName(u.n).t+" »",{unit:id},[["cx","ab",id]],()=>{c.ab[id]=c.ab[id]||{};c.ab[id].add=(c.ab[id].add||[]).concat([{n:name.trim(),d:desc.trim()}])});cxReapply([id]);cxTouch(id);return""}
function cxWeaponFields(v,kind){const w={k:kind,a:String(v.a||"").trim(),sk:String(v.sk||"").trim(),s:String(v.s||"").trim(),ap:String(v.ap||"").trim(),d:String(v.d||"").trim(),kw:String(v.kw||"").split(",").map(x=>x.trim()).filter(Boolean)};if(kind==="t")w.r=String(v.r||"").trim();return w}
function cxAddWeapon(u,v){const c=cx(),id=u.id,en=String(v.n||"").trim(),kind=v.kind==="m"?"m":"t";if(!en)return"Donne un nom à l'arme.";
 const miss=[["a","Attaques"],["sk","CT/CC"],["s","Force"],["ap","PA"],["d","Dégâts"]].concat(kind==="t"?[["r","Portée"]]:[]).filter(([x])=>isBlank(v[x])).map(x=>x[1]);if(miss.length)return"Complète : "+miss.join(", ")+" (une arme incomplète resterait signalée).";
 if([...(u.rw||[]),...(u.mw||[])].some(w=>nk(cxWn(w))===nk(en)&&cxKind(w)===kind))return"Cette arme existe déjà dans cette unité : modifie-la plutôt, pour ne pas créer de copie.";
 const w=Object.assign({n:en},cxWeaponFields(v,kind));if(kind==="m")w.r="Melee";
 /* une arme créée est une référence unique (wl) : plusieurs unités peuvent la partager sans copie */
 const wid="wl"+Date.now().toString(36)+Math.random().toString(36).slice(2,4);
 cxEdit("Arme « "+en+" » créée pour « "+tName(u.n).t+" »",{unit:id,wid},[["cx","wl",wid],["cx","w",id]],()=>{c.wl[wid]=w;c.w[id]=c.w[id]||{};c.w[id].ref=(c.w[id].ref||[]).concat([wid])});
 if(!isBlank(v.fr))cxSetTr(en,v.fr,"Nom français de « "+en+" »");cxReapply([id]);cxTouch(id);return""}
function cxAssocWeapon(u,srcUnit,srcKey){const c=cx(),id=u.id,su=D.byId[srcUnit];if(!su)return"Arme introuvable.";const k=srcKey.split("|")[0],f=k==="m"?"mw":"rw",w=(su[f]||[]).find(x=>cxWk(x,k)===srcKey);if(!w)return"Arme introuvable.";
 if((u[f]||[]).some(x=>cxWk(x,k)===srcKey))return"Cette arme est déjà dans cette unité.";
 let wid=w._ref;if(!wid){wid="wl"+Date.now().toString(36)+Math.random().toString(36).slice(2,4);const ref=Object.assign({},clone(w),{k});delete ref._cx;cxEdit("Arme « "+cxWn(w)+" » partagée entre unités",{unit:srcUnit,wid},[["cx","wl",wid],["cx","w",srcUnit]],()=>{c.wl[wid]=ref;/* l'arme d'origine devient elle aussi la référence unique */const W=c.w[srcUnit]=c.w[srcUnit]||{};W.del=(W.del||[]).concat([srcKey]);W.ref=(W.ref||[]).concat([wid])})}
 cxEdit("Arme « "+cxWn(w)+" » associée à « "+tName(u.n).t+" »",{unit:id,wid},[["cx","w",id]],()=>{c.w[id]=c.w[id]||{};if(!(c.w[id].ref||[]).includes(wid))c.w[id].ref=(c.w[id].ref||[]).concat([wid])});
 cxReapply([id,srcUnit]);cxTouch(id);return""}
function cxSaveWeapon(ref,v){const c=cx(),u=D.byId[ref.unit];if(!u)return{err:"Fiche introuvable."};const k=ref.k.split("|")[0],f=k==="m"?"mw":"rw",w=(u[f]||[]).find(x=>cxWk(x,k)===ref.k);if(!w)return{err:"Arme introuvable."};
 const en=cxWn(w),nf=cxWeaponFields(v,k);delete nf.k;const miss=[["a","Attaques"],["sk","CT/CC"],["s","Force"],["ap","PA"],["d","Dégâts"]].concat(k==="t"?[["r","Portée"]]:[]).filter(([x])=>isBlank(nf[x])).map(x=>x[1]);if(miss.length)return{err:"Ces valeurs sont vides : "+miss.join(", ")+". Complète-les pour enregistrer."};
 const units=[ref.unit];
 if(w._ref){cxEdit("Arme « "+en+" » (référence partagée)",{wid:w._ref,unit:ref.unit},[["cx","wl",w._ref]],()=>{c.wl[w._ref]=Object.assign({},c.wl[w._ref],nf)});Object.keys(c.w).forEach(x=>{if((c.w[x].ref||[]).includes(w._ref))units.push(x)})}
 else{const sig=wSig(wToApp(w,k==="m"));const others=v.all?D.units.filter(x=>x.id!==u.id&&(x[f]||[]).some(y=>cxWk(y,k)===ref.k&&wSig(wToApp(y,k==="m"))===sig)).map(x=>x.id):[];const targets=[u.id,...others];
  cxEdit("Arme « "+en+" »"+(others.length?" ("+targets.length+" unités)":""),{unit:ref.unit},targets.map(x=>["cx","w",x]),()=>{targets.forEach(x=>{const W=c.w[x]=c.w[x]||{};W.mod=W.mod||{};W.mod[ref.k]=Object.assign({},W.mod[ref.k]||{},nf)})});units.push(...others)}
 if(!isBlank(v.fr)&&nk(v.fr)!==nk(tName(en).t))cxSetTr(en,v.fr,"Nom français de « "+en+" »");
 const r=cxReapply(units);units.forEach(cxTouch);return{r,n:[...new Set(units)].length}}
function cxDelWeapon(ref){const c=cx(),u=D.byId[ref.unit];if(!u)return"Fiche introuvable.";const us=cxUsage(u,ref.k);if(us.length)return"Cette arme est encore utilisée : "+us.slice(0,4).join(" ; ")+". Retire-la d'abord de ces listes.";
 const k=ref.k.split("|")[0],f=k==="m"?"mw":"rw",w=(u[f]||[]).find(x=>cxWk(x,k)===ref.k);cxEdit("Arme « "+(w?cxWn(w):ref.k)+" » retirée de « "+tName(u.n).t+" »",{unit:ref.unit},[["cx","w",ref.unit]],()=>{const W=c.w[ref.unit]=c.w[ref.unit]||{};if(w&&w._ref)W.ref=(W.ref||[]).filter(x=>x!==w._ref);else if(w&&w._cx&&(W.add||[]).some(x=>cxWk(x,k)===ref.k))W.add=W.add.filter(x=>cxWk(x,k)!==ref.k);else W.del=(W.del||[]).concat([ref.k])});
 cxReapply([ref.unit]);cxTouch(ref.unit);return""}
/* ----- compétence, règle, stratagème, amélioration, détachement ----- */
function cxSaveText(key,patch,label,unitId){const lb=LB();lb.ovr=lb.ovr||{};cxEdit(label,{unit:unitId||null},[["ovr",key]],()=>{lb.ovr[key]=Object.assign({},lb.ovr[key]||{},patch)});try{applyOvr()}catch(_){}let r={sheets:0,lists:0};if(unitId)r=cxReapply([unitId]);CXI=null;return r}
function cxSaveAbility(ref,v){const u=D.byId[ref.unit];if(!u)return{err:"Fiche introuvable."};const a=(u.ab||[]).find(x=>nk(x.n)===nk(ref.n));if(!a)return{err:"Compétence introuvable."};if(isBlank(v.d))return{err:"La description est vide : écris-la pour enregistrer."};
 if(!isBlank(v.fr)&&nk(v.fr)!==nk(tAB(a.n).t))cxSetTr(a.n,v.fr,"Nom français de « "+a.n+" »");
 if(a._cx){const c=cx();cxEdit("Compétence « "+a.n+" »",{unit:u.id},[["cx","ab",u.id]],()=>{(c.ab[u.id].add||[]).forEach(x=>{if(nk(x.n)===nk(a.n))x.d=v.d.trim()})});const r=cxReapply([u.id]);cxTouch(u.id);return{r}}
 const old=clone(u);const r=cxSaveText("units:"+u.id,{ab:Object.assign({},((LB().ovr||{})["units:"+u.id]||{}).ab||{},{[nk(a.n)]:{d:v.d.trim()}})},"Compétence « "+a.n+" » de « "+tName(u.n).t+" »",u.id);cxTouch(u.id);return{r}}
function cxSaveRule(ref,v){const r0=D.rules.find(x=>x.n===ref.id);if(!r0)return{err:"Règle introuvable."};if(isBlank(v.d))return{err:"La description est vide : écris-la pour enregistrer."};
 if(!isBlank(v.fr)&&nk(v.fr)!==nk(tAB(r0.n).t))cxSetTr(r0.n,v.fr,"Nom français de « "+r0.n+" »");
 const cr=cx().rules.find(x=>x.n===r0.n);if(cr){cxEdit("Règle « "+r0.n+" »",{rule:r0.n},[["cx","rules"]],()=>{cr.d=v.d.trim()});r0.d=v.d.trim()}else cxSaveText("rules:"+r0.n,{d:v.d.trim()},"Règle « "+r0.n+" »");CXI=null;SI=null;return{r:{sheets:0,lists:0}}}
function cxSaveStrat(ref,v){const s=D.str.find(x=>x.id===ref.id);if(!s)return{err:"Stratagème introuvable."};const patch={};["cp","when","tg","fx","rs"].forEach(f=>{if(v[f]!==undefined&&String(v[f]).trim()!==String(s[f]==null?"":s[f]).trim())patch[f]=String(v[f]).trim()});
 if(!isBlank(v.fr)&&nk(v.fr)!==nk(tName(s.n).t))cxSetTr(s.n,v.fr,"Nom français de « "+s.n+" »");const cs=cx().strs.find(x=>x.id===s.id);
 if(Object.keys(patch).length){if(cs){cxEdit("Stratagème « "+s.n+" »",{strat:s.id},[["cx","strs"]],()=>{Object.assign(cs,patch)});Object.assign(s,patch)}else cxSaveText("stratagems:"+s.id,patch,"Stratagème « "+s.n+" »")}CXI=null;SI=null;return{r:{sheets:0,lists:0}}}
function cxSaveEnh(ref,v){const e=D.enh.find(x=>x.id===ref.id);if(!e)return{err:"Amélioration introuvable."};if(isBlank(v.d))return{err:"La description est vide : écris-la pour enregistrer."};if(!isBlank(v.fr)&&nk(v.fr)!==nk(tName(e.n).t))cxSetTr(e.n,v.fr,"Nom français de « "+e.n+" »");cxSaveText("enhancements:"+e.id,{d:v.d.trim()},"Amélioration « "+e.n+" »");SI=null;return{r:{sheets:0,lists:0}}}
function cxSaveDet(ref,v){const d=D.dets.find(x=>x.id===ref.id);if(!d)return{err:"Détachement introuvable."};if(!isBlank(v.fr)&&nk(v.fr)!==nk(tName(d.n).t))cxSetTr(d.n,v.fr,"Nom français de « "+d.n+" »");if(!isBlank(v.d))cxSaveText("detachments:"+d.id,{abd:v.d.trim()},"Règle du détachement « "+d.n+" »");SI=null;return{r:{sheets:0,lists:0}}}
function cxAddRule(v){const c=cx(),n=String(v.n||"").trim();if(!n)return"Donne un nom à la règle.";if(isBlank(v.d))return"Écris la description de la règle.";if(D.rules.some(r=>nk(r.n)===nk(n)))return"Une règle porte déjà ce nom : modifie-la plutôt.";
 cxEdit("Règle « "+n+" » créée",{rule:n},[["cx","rules"]],()=>{c.rules.push({n,fr:String(v.fr||"").trim(),d:String(v.d).trim()})});D.rules.push({n,d:String(v.d).trim(),_cx:1});if(!isBlank(v.fr))cxSetTr(n,v.fr,"Nom français de « "+n+" »");CXI=null;SI=null;return""}
function cxAddStrat(v){const c=cx(),n=String(v.n||"").trim();if(!n)return"Donne un nom au stratagème.";const miss=[["cp","Coût en PC"],["when","Moment d'utilisation"],["fx","Effet"]].filter(([f])=>isBlank(v[f])).map(x=>x[1]);if(miss.length)return"Complète : "+miss.join(", ")+".";
 const id="cxs"+Date.now().toString(36),s={id,n,cp:String(v.cp).trim(),when:String(v.when).trim(),tg:String(v.tg||"").trim(),fx:String(v.fx).trim(),rs:String(v.rs||"").trim(),det:String(v.det||"").trim()};
 cxEdit("Stratagème « "+n+" » créé",{strat:id},[["cx","strs"]],()=>{c.strs.push(s)});D.str.push(Object.assign({_cx:1},s));if(!isBlank(v.fr))cxSetTr(n,v.fr,"Nom français de « "+n+" »");CXI=null;SI=null;return""}
function cxDelUnit(u){const us=cxUnitUsage(u);if(us.length)return"Cette fiche est encore utilisée : "+us.slice(0,4).join(" ; ")+". Retire-la d'abord de ces listes et de la collection.";
 const c=cx();cxEdit("Fiche « "+tName(u.n).t+" » masquée",{unit:u.id},[["cx","del","units:"+u.id]],()=>{c.del["units:"+u.id]=Date.now()});const i=D.units.indexOf(u);if(i>=0)D.units.splice(i,1);delete D.byId[u.id];CXI=null;SI=null;return""}
function cxDelLabel(k){const t=k.split(":")[0],id=k.slice(t.length+1);return(t==="units"?"Fiche : ":t==="rules"?"Règle : ":t==="strat"?"Stratagème : ":"Amélioration : ")+id}
function cxRestoreUnit(id){const c=cx(),key=/^(units|rules|strat|enh):/.test(id)?id:"units:"+id;if(!c.del[key])return false;cxEdit("Élément restauré",{unit:id},[["cx","del",key]],()=>{delete c.del[key]});try{index()}catch(_){}CXI=null;SI=null;return true}
/* ----- validation ----- */
function cxValidate(i){const c=cx();if(i.kind==="missing"&&!cxResolved(i))return"Cette donnée est encore manquante : complète-la d'abord, puis valide.";
 if(i.kind==="unver"&&i.ref&&i.ref.t==="tr"){const t=tName(i.ref.en),f=t.prop||t.t;if(f)cxSetTr(i.ref.en,f,"Traduction validée : « "+i.ref.en+" »")}
 c.st[i.id]={s:"ok",at:Date.now()};sv();CXI=null;return""}

function cxDelProfile(u,name){const c=cx(),id=u.id,k=nk(name);if(nk(name)===nk(u.n)||(u.pr||[]).length<2)return"Le profil principal de la fiche ne peut pas être supprimé.";
 cxEdit("Profil « "+name+" » supprimé de « "+tName(u.n).t+" »",{unit:id},[["cx","pr",id]],()=>{c.pr[id]=c.pr[id]||{};if(c.pr[id][k]&&c.pr[id][k]._cx)delete c.pr[id][k];else c.pr[id][k]={n:name,del:1}});cxReapply([id]);cxTouch(id);return""}
function cxDelAbility(u,name){const c=cx(),id=u.id,k=nk(name);cxEdit("Compétence « "+name+" » supprimée de « "+tName(u.n).t+" »",{unit:id},[["cx","ab",id]],()=>{const A=c.ab[id]=c.ab[id]||{};if((A.add||[]).some(a=>nk(a.n)===k))A.add=A.add.filter(a=>nk(a.n)!==k);else A.del=(A.del||[]).concat([k])});cxReapply([id]);cxTouch(id);return""}
function cxAddKw(u,kw){const c=cx(),id=u.id,k=String(kw||"").trim();if(!k)return"Écris le mot-clé.";if((u.kw||[]).some(x=>nk(x)===nk(k)))return"Ce mot-clé existe déjà.";cxEdit("Mot-clé « "+k+" » ajouté à « "+tName(u.n).t+" »",{unit:id},[["cx","kw",id]],()=>{const K=c.kw[id]=c.kw[id]||{};K.del=(K.del||[]).filter(x=>x!==nk(k));K.add=(K.add||[]).concat([k])});cxReapply([id]);cxTouch(id);return""}
function cxDelKw(u,kw){const c=cx(),id=u.id;cxEdit("Mot-clé « "+kw+" » retiré de « "+tName(u.n).t+" »",{unit:id},[["cx","kw",id]],()=>{const K=c.kw[id]=c.kw[id]||{};if((K.add||[]).some(x=>nk(x)===nk(kw)))K.add=K.add.filter(x=>nk(x)!==nk(kw));else K.del=(K.del||[]).concat([nk(kw)])});cxReapply([id]);cxTouch(id);return""}
function cxDelItem(kind,id,label){const c=cx(),key=kind+":"+id;if(kind==="rules"){const cr=c.rules.findIndex(r=>r.n===id);if(cr>=0){cxEdit("Règle « "+id+" » supprimée",{rule:id},[["cx","rules"]],()=>{c.rules.splice(cr,1)})}else cxEdit("Règle « "+id+" » masquée",{rule:id},[["cx","del",key]],()=>{c.del[key]=Date.now()});const i=D.rules.findIndex(r=>r.n===id);if(i>=0)D.rules.splice(i,1)}
 else if(kind==="strat"){const cs=c.strs.findIndex(r=>r.id===id);if(cs>=0)cxEdit("Stratagème « "+label+" » supprimé",{strat:id},[["cx","strs"]],()=>{c.strs.splice(cs,1)});else cxEdit("Stratagème « "+label+" » masqué",{strat:id},[["cx","del",key]],()=>{c.del[key]=Date.now()});const i=D.str.findIndex(r=>r.id===id);if(i>=0)D.str.splice(i,1)}
 else{cxEdit("Amélioration « "+label+" » masquée",{enh:id},[["cx","del",key]],()=>{c.del[key]=Date.now()});const i=D.enh.findIndex(r=>r.id===id);if(i>=0)D.enh.splice(i,1)}CXI=null;SI=null;return""}
function cxWPreview(u,w,k){const F=window.__FICHE;if(!F||!F.wtbl||!w.n)return"";try{const a=Object.assign(wToApp(w,k==="m"),{name:tName(cxWn(w)).t});return`<div class="cxpv"><b>${E(a.name)}</b> <small class="bib-meta">· ${E(tName(u.n).t)}</small>`+F.wtbl([a],a.name,{name:a.name,weapons:[a],size:1,mdl:[]})+`</div>`}catch(e){return""}}
function cxPreview(u){const F=window.__FICHE;if(!F||!F.stx)return"";try{const pi=Math.max(0,(u.pr||[]).findIndex(p=>nk(p.n)===nk(u.n))),mk=p=>{const s={};["M","E","SV","PV","CD","CO"].forEach(k=>{s[k]=statOf(p,k)||""});return s};
 const ws=[...(u.rw||[]).map(w=>Object.assign(wToApp(w,false),{name:tName(cxWn(w)).t})),...(u.mw||[]).map(w=>Object.assign(wToApp(w,true),{name:tName(cxWn(w)).t}))],nm=tName(u.n).t;
 const ex=(u.pr||[]).map((p,i)=>({p,i})).filter(x=>x.i!==pi).map(x=>`<div class="mpf"><b class="mpn">${E(tName(x.p.n).t)}</b></div>`+F.stx(mk(profOf(u,x.i)))).join("");
 return`<div class="cxpv"><div class="row" style="justify-content:space-between"><b>${E(nm)}</b><span>${E(u.pts||"")} pts</span></div>`+(u.pr&&u.pr.length?F.stx(mk(profOf(u,pi))):"")+ex+(ws.length?F.wtbl(ws,nm,{name:nm,weapons:ws,size:1,mdl:[]}):"")+(u.ab||[]).map(a=>`<p class="bib-meta"><b>${E(tAB(a.n).t)}</b>${a.d?" : "+E(String(a.d).slice(0,160)):" ⚠"}</p>`).join("")+`</div>`}catch(e){return""}}
window.CXDBG=()=>{const l=cxIssues(),c={};l.forEach(x=>{const k=x.cat+'/'+x.kind;c[k]=(c[k]||0)+1});return{n:l.length,c,idx:cxIndex().length}};
/* ===== interface ===== */
const cxEnc=o=>encodeURIComponent(JSON.stringify(o)),cxDec=s=>JSON.parse(decodeURIComponent(s));
const CXST={todo:"À vérifier",prog:"En cours",ok:"Validé"},CXKI={unit:"Unité",model:"Figurine",weapon:"Arme",ability:"Compétence",equip:"Équipement",kw:"Mot-clé",rule:"Règle",strat:"Stratagème",enh:"Amélioration",det:"Détachement"};
const cxIn=(f,l,v,o)=>`<label class="cxl${isBlank(v)&&!(o&&o.opt)?" cxe":""}">${E(l)}<input data-cxf="${f}" value="${E(v==null?"":v)}" ${o&&o.ph?`placeholder="${E(o.ph)}"`:""} ${o&&o.num?'inputmode="decimal"':""} autocomplete="off"></label>`;
const cxTa=(f,l,v,r,opt)=>`<label class="cxl${isBlank(v)&&!opt?" cxe":""}">${E(l)}<textarea data-cxf="${f}" rows="${r||4}">${E(v==null?"":v)}</textarea></label>`;
const cxRd=()=>{const o={};document.querySelectorAll("#cxed [data-cxf]").forEach(e=>{o[e.dataset.cxf]=e.type==="checkbox"?e.checked:e.value});return o};
const cxRedraw=()=>{try{draw()}catch(_){}};
function cxCss(){if(document.getElementById("cxcss"))return;const s=document.createElement("style");s.id="cxcss";s.textContent=`.cxl{display:block;font-size:12px;color:var(--mu,#9aa);margin:6px 0 0}.cxl input,.cxl textarea,.cxl select{width:100%;box-sizing:border-box;margin-top:2px;font-size:16px}.cxg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.cxi{border-left:4px solid #888}.cxi.p1{border-left-color:#e05555}.cxi.p2{border-left-color:#e0a030}.cxi.p3{border-left-color:#6a8}.cxbt{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.cxbt .b{min-height:44px}.cxch{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.cxch .b.on{background:#7f9cff;color:#000}.cxok{color:#55c46e}.cxe input,.cxe textarea{border:2px solid #e05555}.cxban{background:#e0553522;border:1px solid #e05555;border-radius:8px;padding:8px;margin:6px 0}.cxd>summary{padding:6px 0;cursor:pointer;min-height:36px}.cxpv{border:1px solid #8886;border-radius:8px;padding:8px;margin:6px 0}.cxer{color:#e05555;font-weight:600;margin:6px 0}`;document.head.appendChild(s)}
function cxEditor(){const e=CXS.ed;if(!e)return"";const r=e.ref,bt=(a,t,cls,x)=>`<button class="b ${cls||""}" data-cx="${a}" ${x||""}>${t}</button>`;const is=e.issue&&cxIssues().find(x=>x.id===e.issue);let h=`<div class="card" id="cxed"><div class="row" style="justify-content:space-between"><b>✏️ ${E(e.title||"Modifier")}</b></div>`+(is?`<div class="cxban"><b>À corriger : ${E(is.name)}</b><br>${E(is.title)}<br><small>${E(is.why)}</small><br><small>Les champs vides sont entourés en rouge.</small></div>`:"");
 if(e.err)h+=`<div class="cxer">⚠ ${E(e.err)}</div>`;
 const u=r.unit?D.byId[r.unit]:(r.t==="unit"?D.byId[r.id]:null);
 if(e.sub==="addw"){h+=`<p class="bib-meta">Nouvelle arme pour « ${E(tName(u.n).t)} ». Tous les champs doivent être remplis.</p>`+cxIn("n","Nom de l'arme (anglais)","")+cxIn("fr","Nom français (facultatif)","",{opt:1})+`<label class="cxl">Type<select data-cxf="kind"><option value="t">Tir (à distance)</option><option value="m">Mêlée</option></select></label>`+`<div class="cxg">${cxIn("r","Portée","",{ph:'24"'})}${cxIn("a","Attaques","")}${cxIn("sk","CT / CC","",{ph:"3+"})}${cxIn("s","Force","")}${cxIn("ap","PA","")}${cxIn("d","Dégâts","")}</div>`+cxIn("kw","Mots-clés de l'arme (séparés par des virgules)","",{opt:1});
  h+=`<div class="cxbt">${bt("saveaddw","Ajouter l'arme","p")}${bt("cancelsub","Annuler")}</div>`}
 else if(e.sub==="addp"){h+=`<p class="bib-meta">Nouveau profil de figurine pour « ${E(tName(u.n).t)} ».</p>`+cxIn("n","Nom du profil",e.pn||"")+`<div class="cxg">${["M","E","SV","PV","CD","CO"].map(k=>cxIn(k,k,"")).join("")}</div><div class="cxbt">${bt("saveaddp","Ajouter le profil","p")}${bt("cancelsub","Annuler")}</div>`}
 else if(e.sub==="adda"){h+=`<p class="bib-meta">Nouvelle compétence pour « ${E(tName(u.n).t)} ».</p>`+cxIn("n","Nom de la compétence","")+cxTa("d","Description","",5)+`<div class="cxbt">${bt("saveadda","Ajouter la compétence","p")}${bt("cancelsub","Annuler")}</div>`}
 else if(e.sub==="assoc"){const q=nk(e.q||"");let l=[];if(q.length>1)cxSearch(e.q).filter(x=>x.t==="weapon"&&x.ref.unit!==u.id).slice(0,12).forEach(x=>l.push(x));h+=`<p class="bib-meta">Cherche une arme existante (français ou anglais) : elle sera partagée, sans copie.</p><label class="cxl">Rechercher<input data-cx-q="assoc" value="${E(e.q||"")}"></label>`+(l.length?l.map(x=>`<div class="row" style="justify-content:space-between;gap:6px"><span>${E(x.fr||x.en)}<br><small class="bib-meta">${E(x.sub)}</small></span><button class="b" data-cx="doassoc" data-r="${cxEnc(x.ref)}">Associer</button></div>`).join(""):q.length>1?'<p class="bib-meta">Aucune arme trouvée.</p>':"")+`<div class="cxbt">${bt("cancelsub","Annuler")}</div>`}

 else if(r.t==="unit"){const dr=(k,t,body,def)=>`<details class="cxd" data-cxo="${k}" ${(CXS.o[k]===undefined?def:CXS.o[k])?"open":""}><summary><b>${t}</b></summary>${body}</details>`;
  h+=`<p class="bib-meta">Voici la fiche comme elle apparaît dans ta collection. Ouvre un tiroir pour modifier, ajouter ou supprimer ce qu'elle contient.</p>`+cxPreview(u);
  h+=dr("id","🪪 Identité et points",cxIn("fr","Nom français",tName(u.n).t)+`<p class="bib-meta">Nom d'origine : ${E(u.n)}</p>`+cxIn("pts","Points de la fiche",u.pts,{num:1})+cxTa("comp","Composition (une ligne par type de figurine)",((u.wp||{}).comp||[]).join("\n"),3,1),true);
  h+=dr("pr","📊 Profils et caractéristiques ("+(u.pr||[]).length+")",(u.pr||[]).map(p=>{const k=nk(p.n);return`<div class="row" style="justify-content:space-between;margin-top:10px"><b>${E(tName(p.n).t)}</b>${nk(p.n)!==nk(u.n)&&(u.pr||[]).length>1?`<button class="b" data-cx="delp" data-n="${E(p.n)}">Supprimer ce profil</button>`:""}</div><div class="cxg">${["M","E","SV","PV","CD","CO"].map(s=>cxIn("pr:"+k+":"+s,s,p[s])).join("")}</div>`+cxIn("pr:"+k+":inv","Invulnérable (facultatif)",p.inv,{opt:1})}).join("")+`<div class="cxbt">${bt("addp","Ajouter un profil")}</div>`,false);
  h+=dr("w","🎯 Armes ("+((u.rw||[]).length+(u.mw||[]).length)+")",[["rw","t"],["mw","m"]].map(([f,k])=>(u[f]||[]).map(w=>`<div class="row" style="justify-content:space-between;gap:6px"><span>${k==="m"?"⚔":"🎯"} ${E(tName(cxWn(w)).t)}${(w.a==null||w.a==="")?" ⚠":""}</span><span><button class="b" data-cx="editw" data-r="${cxEnc({t:"weapon",unit:u.id,k:cxWk(w,k)})}">Modifier</button> <button class="b" data-cx="delw" data-r="${cxEnc({t:"weapon",unit:u.id,k:cxWk(w,k)})}">Supprimer</button></span></div>`).join("")).join("")+`<div class="cxbt">${bt("addw","Ajouter une arme")}${bt("assoc","Associer une arme existante")}</div>`,false);
  h+=dr("ab","✨ Compétences ("+(u.ab||[]).length+")",(u.ab||[]).map(a=>`<div class="row" style="justify-content:space-between;gap:6px"><span>${E(tAB(a.n).t)}${isBlank(a.d)?" ⚠":""}</span><span><button class="b" data-cx="edita" data-r="${cxEnc({t:"ability",unit:u.id,n:a.n})}">Modifier</button> <button class="b" data-cx="dela" data-n="${E(a.n)}">Supprimer</button></span></div>`).join("")+`<div class="cxbt">${bt("adda","Ajouter une compétence")}</div>`,false);
  h+=dr("kw","🏷 Mots-clés ("+(u.kw||[]).length+")",`<div class="cxch">${(u.kw||[]).map(k=>`<button class="b" data-cx="delkw" data-n="${E(k)}" title="Retirer">${E(tKW(k).t)} ✕</button>`).join("")}</div>`+cxIn("kwadd","Ajouter un mot-clé","",{opt:1})+`<div class="cxbt">${bt("addkw","Ajouter le mot-clé")}</div>`,false);
  h+=`<div class="cxbt">${bt("saveu","Enregistrer les modifications","p")}${bt("valid","Valider la fiche")}${bt("cancel","Fermer")}</div><div class="cxbt">${bt("delu","Supprimer la fiche")}</div>`} else if(r.t==="weapon"){const k=r.k.split("|")[0],f=k==="m"?"mw":"rw",w=(u[f]||[]).find(x=>cxWk(x,k)===r.k)||{};h+=cxWPreview(u,w,k)+`<p class="bib-meta">Les valeurs déjà connues sont préremplies ; ce qui manque est entouré en rouge.</p><p class="bib-meta">Arme de « ${E(tName(u.n).t)} » · ${E(cxWn(w))}${w._ref?" · arme partagée : la modifier la change pour toutes les unités qui l'utilisent":""}</p>`+cxIn("fr","Nom français",tName(cxWn(w)).t)+(k==="t"?cxIn("r","Portée",w.r):"")+`<div class="cxg">${cxIn("a","Attaques",w.a)}${cxIn("sk","CT / CC",w.sk)}${cxIn("s","Force",w.s)}${cxIn("ap","PA",w.ap)}${cxIn("d","Dégâts",w.d)}</div>`+cxIn("kw","Mots-clés de l'arme (virgules)",(w.kw||[]).join(", "),{opt:1})+(w._ref?"":`<label class="cxl"><input type="checkbox" data-cxf="all" style="width:auto;margin-right:6px">Appliquer aussi aux autres unités qui ont exactement cette arme</label>`)+`<div class="cxbt">${bt("savew","Enregistrer les modifications","p")}${bt("validw","Valider la fiche")}${bt("delw1","Supprimer l'arme")}${bt("cancel","Annuler")}</div>`}
 else if(r.t==="ability"){const a=(u.ab||[]).find(x=>nk(x.n)===nk(r.n))||{};h+=`<div class="cxpv"><b>${E(tAB(a.n).t)}</b><p class="bib-meta">${E(a.d||"Aucune description")}</p></div><p class="bib-meta">Compétence de « ${E(tName(u.n).t)} »</p>`+cxIn("fr","Nom français",tAB(a.n).t)+cxTa("d","Description",a.d,6)+`<div class="cxbt">${bt("savea","Enregistrer les modifications","p")}${bt("dela1","Supprimer")}${bt("cancel","Annuler")}</div>`}
 else if(r.t==="rule"){const x=D.rules.find(y=>y.n===r.id)||{};h+=`<p class="bib-meta">Nom d'origine : ${E(x.n)}</p>`+cxIn("fr","Nom français",tAB(x.n).t)+cxTa("d","Description",x.d,6)+`<div class="cxbt">${bt("saver","Enregistrer les modifications","p")}${bt("delr","Supprimer")}${bt("cancel","Annuler")}</div>`}
 else if(r.t==="strat"){const s=D.str.find(y=>y.id===r.id)||{};h+=cxIn("fr","Nom français",tName(s.n).t)+cxIn("cp","Coût en PC",s.cp)+cxIn("when","Moment",s.when)+cxIn("tg","Cible",s.tg,{opt:1})+cxTa("fx","Effet",s.fx,5)+cxTa("rs","Restrictions",s.rs,3,1)+`<div class="cxbt">${bt("saves","Enregistrer les modifications","p")}${bt("dels","Supprimer")}${bt("cancel","Annuler")}</div>`}
 else if(r.t==="enh"){const x=D.enh.find(y=>y.id===r.id)||{};h+=cxIn("fr","Nom français",tName(x.n).t)+cxTa("d","Description",x.d,6)+`<div class="cxbt">${bt("savee","Enregistrer les modifications","p")}${bt("dele","Supprimer")}${bt("cancel","Annuler")}</div>`}
 else if(r.t==="det"){const x=D.dets.find(y=>y.id===r.id)||{};h+=cxIn("fr","Nom français",tName(x.n).t)+cxTa("d","Règle du détachement (laisser vide pour ne pas la changer)","",5,1)+`<div class="cxbt">${bt("saved","Enregistrer les modifications","p")}${bt("cancel","Annuler")}</div>`}
 else if(r.t==="newrule"){h+=cxIn("n","Nom de la règle (anglais)","")+cxIn("fr","Nom français (facultatif)","",{opt:1})+cxTa("d","Description","",6)+`<div class="cxbt">${bt("savenr","Ajouter la règle","p")}${bt("cancel","Annuler")}</div>`}
 else if(r.t==="newstrat"){h+=cxIn("n","Nom du stratagème (anglais)","")+cxIn("fr","Nom français (facultatif)","",{opt:1})+cxIn("cp","Coût en PC","")+cxIn("when","Moment d'utilisation","")+cxIn("tg","Cible","",{opt:1})+cxTa("fx","Effet","",4)+cxTa("rs","Restrictions","",2,1)+`<div class="cxbt">${bt("savens","Ajouter le stratagème","p")}${bt("cancel","Annuler")}</div>`}
 else if(r.t==="kw"){h+=`<p class="bib-meta">Mot-clé : ${E(r.id)}</p>`+cxIn("fr","Nom français",tKW(r.id).t)+`<div class="cxbt">${bt("savekw","Enregistrer les modifications","p")}${bt("cancel","Annuler")}</div>`}
 else h+=`<p class="bib-meta">Cet élément est un simple libellé : son nom français se corrige depuis la recherche de traduction.</p><div class="cxbt">${bt("cancel","Fermer")}</div>`;
 return h+"</div>"}
function cxIssueHtml(i){const st=i.state,r=cxResolved(i)&&st!=="ok";return`<div class="card cxi p${i.pr}"><div class="row" style="justify-content:space-between;gap:6px"><b>${E(i.name)}</b><span class="bib-st">${CXST[st]}</span></div><div class="bib-meta">${E(CAT[i.cat])} · ${E(i.sub||"")} · Priorité ${PRIO[i.pr]}</div><div style="margin-top:4px">${E(i.title)}</div><div class="bib-meta">${E(i.why)}</div>${r?'<div class="cxok">✓ Donnée renseignée : tu peux valider.</div>':""}<div class="cxbt"><button class="b p" data-cx="fix" data-i="${E(i.id)}">Corriger la fiche</button><button class="b" data-cx="vi" data-i="${E(i.id)}">Valider la fiche</button></div></div>`}
function cxView(){cxCss();if(!D.ready&&!D.err)init();const all=cxIssues(),cnt={todo:0,prog:0,ok:0};all.forEach(i=>cnt[i.state]++);
 let list=all.filter(i=>(!CXS.cat||i.cat===CXS.cat)&&(!CXS.kind||i.kind===CXS.kind)&&(CXS.v==="all"||(CXS.v==="a"?i.state!=="ok":i.state===CXS.v))).sort((a,b)=>a.pr-b.pr||a.name.localeCompare(b.name));
 const chip=(a,k,l,on)=>`<button class="b ${on?"on":""}" data-cx="${a}" data-k="${k}">${l}</button>`;
 let h=`<div class="card"><b>🔎 À VÉRIFIER</b><p class="bib-meta">Ici tu retrouves ce qui manque ou paraît douteux dans la bibliothèque, et tu le corriges. Rien n'est jamais inventé : une alerte disparaît quand la donnée est vraiment renseignée et que tu la valides.</p>${CXS.msg?`<div class="cxok">${E(CXS.msg)}</div>`:""}</div>`+cxEditor();
 const tb=(k,l)=>`<button class="b ${CXS.tab===k?"on":""}" data-cx="tab" data-k="${k}">${l}</button>`;h+=`<div class="cxch">${tb("v","⚠ À vérifier ("+(cnt.todo+cnt.prog)+")")}${tb("s","🔎 Rechercher et modifier")}${tb("h","🕘 Historique")}</div>`;
 if(CXS.tab==="v"){
 h+=`<h3 style="margin:10px 0 6px">Éléments à vérifier (${cnt.todo+cnt.prog} à traiter · ${cnt.ok} validés)</h3><div class="cxch">${chip("v","a","À traiter",CXS.v==="a")}${chip("v","todo","À vérifier",CXS.v==="todo")}${chip("v","prog","En cours",CXS.v==="prog")}${chip("v","ok","Validés",CXS.v==="ok")}${chip("v","all","Tout",CXS.v==="all")}</div><div class="cxch">${chip("kind","","Tous types",!CXS.kind)}${Object.keys(KND).map(k=>chip("kind",k,E(KND[k]),CXS.kind===k)).join("")}</div>`;
 if(!list.length)h+=`<div class="card"><p class="bib-meta">Rien à afficher avec ce filtre. 🎉</p></div>`;
 Object.keys(CAT).forEach(k=>{const g=list.filter(i=>i.cat===k);if(!g.length)return;const n=CXS.od["m"+k]||25;h+=`<details class="card cxd" data-cxod="${k}" ${CXS.od[k]?"open":""}><summary><b>${E(CAT[k])}</b> <span class="bib-st">${g.length}</span></summary>`+g.slice(0,n).map(cxIssueHtml).join("")+(g.length>n?`<button class="b" data-cx="more" data-k="${k}">Afficher la suite (${g.length-n} restants)</button>`:"")+`</details>`});
 }
 if(CXS.tab==="s"){
 h+=`<h3 style="margin:10px 0 6px">Rechercher dans la bibliothèque</h3><p class="bib-meta">Cherche n'importe quel élément, puis touche « Modifier » pour changer ce que tu veux.</p><div class="card"><label class="cxl">Unité, figurine, arme, équipement, compétence, règle, stratagème… (français ou anglais)<input data-cx-q="main" value="${E(CXS.q)}" autocomplete="off"></label><div id="cxres">${cxResHtml()}</div><div class="cxbt"><button class="b" data-cx="nr">Ajouter une règle</button><button class="b" data-cx="ns">Ajouter un stratagème</button></div></div>`;
 }
 const c=cx(),dl=Object.keys(c.del||{});
 if(dl.length&&CXS.tab==="s")h+=`<h3 style="margin:18px 0 6px">Fiches masquées</h3>`+dl.map(k=>`<div class="card row" style="justify-content:space-between"><span>${E(cxDelLabel(k))}</span><button class="b" data-cx="restore" data-i="${E(k)}">Restaurer</button></div>`).join("");
if(CXS.tab==="h")h+=`<div class="card"><b>🕘 Historique des modifications (${c.hist.length})</b></div>`+(c.hist.length?c.hist.slice(0,40).map(x=>`<div class="card"><b>${E(x.label)}</b><div class="bib-meta">${new Date(x.at).toLocaleString("fr-FR")}${x.undone?" · annulée":""}</div><div class="bib-meta">${E(cxHistDesc(x))}</div>${x.undone?"":`<button class="b" data-cx="undo" data-i="${E(x.id)}">Annuler cette modification</button>`}</div>`).join(""):'<p class="bib-meta">Aucune modification pour l\'instant.</p>');
 return h}
function cxResHtml(){const q=CXS.q;if(nk(q).length<2)return'<p class="bib-meta">Tape au moins 2 lettres.</p>';const l=cxSearch(q);if(!l.length)return'<p class="bib-meta">Aucun résultat. Tu peux créer la donnée avec les boutons ci-dessous.</p>';return l.slice(0,CXS.qmore).map(x=>`<div class="row" style="justify-content:space-between;gap:6px;padding:6px 0;border-bottom:1px solid #8883"><span><b>${E(x.fr||x.en)}</b>${nk(x.fr)!==nk(x.en)?` <small class="bib-meta">(${E(x.en)})</small>`:""}<br><small class="bib-meta">${CXKI[x.t]||x.t} · ${E(x.sub)}</small></span><button class="b" data-cx="open" data-r="${cxEnc(x.ref)}">Modifier</button></div>`).join("")+(l.length>CXS.qmore?`<button class="b" data-cx="qmore">Afficher la suite (${l.length-CXS.qmore})</button>`:"")}
function cxOpen(ref,back){CXS.ed={ref,back:back||null,title:"Modifier",sub:null,err:""};const u=ref.unit?D.byId[ref.unit]:(ref.t==="unit"?D.byId[ref.id]:null);if(ref.t==="unit"&&u)CXS.ed.title="Fiche « "+tName(u.n).t+" »";else if(ref.t==="weapon"){const w=(u&&[...(u.rw||[]),...(u.mw||[])].find(x=>cxWk(x,"t")===ref.k||cxWk(x,"m")===ref.k));CXS.ed.title="Fiche de l'arme : "+(w?tName(cxWn(w)).t:"")}else if(ref.t==="ability")CXS.ed.title="Fiche de la compétence : "+tAB(ref.n).t;else if(ref.t==="newrule")CXS.ed.title="Nouvelle règle";else if(ref.t==="newstrat")CXS.ed.title="Nouveau stratagème";else CXS.ed.title="Modifier : "+(CXKI[ref.t]||"")}
function cxDone(res,back){if(res&&res.err){CXS.ed.err=res.err;return false}const r=(res&&res.r)||{sheets:0,lists:0};CXS.msg="✓ Enregistré"+(r.sheets||r.lists?" · "+r.sheets+" fiche(s) de collection et "+r.lists+" liste(s) mises à jour":"")+".";CXS.ed=back!==false&&CXS.ed&&CXS.ed.back?CXS.ed.back:null;return true}
document.addEventListener("input",e=>{const q=e.target&&e.target.dataset&&e.target.dataset.cxQ;if(!q)return;if(q==="main"){CXS.q=e.target.value;CXS.qmore=30;const r=document.getElementById("cxres");if(r)r.innerHTML=cxResHtml()}else if(q==="assoc"&&CXS.ed){CXS.ed.q=e.target.value;const f=cxRd();clearTimeout(cxResT);cxResT=setTimeout(()=>{cxRedraw();setTimeout(()=>{const i=document.querySelector("[data-cx-q=assoc]");if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},0)},350)}});
let cxResT=0;
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-cx]");if(!b)return;e.preventDefault();e.stopPropagation();const a=b.dataset.cx,ed=CXS.ed,r=b.dataset.r?cxDec(b.dataset.r):null;let ok=true;
 try{
 if(ed&&ed.ref&&ed.ref.t==="unit"&&!ed.sub&&["editw","edita","addw","assoc","addp","adda","delp","dela","delkw","delw"].includes(a)){const u0=D.byId[ed.ref.id];if(u0&&document.getElementById("cxed")&&document.querySelector("#cxed [data-cxf=pts]"))cxSaveUnit(u0,cxRd())}
 if(a==="v"){CXS.v=b.dataset.k;CXS.more=25}else if(a==="cat"){CXS.cat=b.dataset.k;CXS.more=25}else if(a==="kind"){CXS.kind=b.dataset.k;CXS.more=25}
 else if(a==="more")CXS.od["m"+b.dataset.k]=(CXS.od["m"+b.dataset.k]||25)+25;else if(a==="qmore")CXS.qmore+=30;
 else if(a==="fix"){const i=cxIssues().find(x=>x.id===b.dataset.i);if(i){CXS.ed=null;cxOpen(i.ref);CXS.ed.issue=i.id;if(i.ref.pm){CXS.ed.sub="addp";CXS.ed.pn=i.ref.pm}if(/^ps\|/.test(i.id))CXS.o.pr=true;if(/^pc\|/.test(i.id))CXS.o.id=true;if(/^(dw|tc)\|/.test(i.id))CXS.o.w=true;const c=cx();if(!c.st[i.id]||c.st[i.id].s!=="ok"){c.st[i.id]={s:"prog",at:Date.now()};sv();CXI=null}}}
 else if(a==="vi"){const i=cxIssues().find(x=>x.id===b.dataset.i);const m=i&&cxValidate(i);CXS.msg=m||"✓ Fiche validée.";if(m)toast(m)}
 else if(a==="open")cxOpen(r);else if(a==="nr")cxOpen({t:"newrule"});else if(a==="ns")cxOpen({t:"newstrat"});
 else if(a==="cancel"){CXS.ed=ed&&ed.back?ed.back:null}
 else if(a==="cancelsub"){ed.sub=null;ed.err=""}
 else if(a==="editw"||a==="edita"){const back=CXS.ed;cxOpen(r,back);CXS.ed.issue=back.issue}
 else if(a==="addw"||a==="addp"||a==="adda"||a==="assoc"){ed.sub=a;ed.err="";ed.q=""}
 else if(a==="saveaddw"){const u=D.byId[ed.ref.id||ed.ref.unit],m=cxAddWeapon(u,cxRd());if(m)ed.err=m;else{ed.sub=null;CXS.msg="✓ Arme ajoutée et visible dans les fiches, listes et comparateurs."}}
 else if(a==="saveaddp"){const v=cxRd(),u=D.byId[ed.ref.id||ed.ref.unit],st={};["M","E","SV","PV","CD","CO"].forEach(k=>st[k]=(v[k]||"").trim());const miss=Object.keys(st).filter(k=>!st[k]);const m=miss.length?"Complète : "+miss.join(", ")+".":cxAddProfile(u,v.n||"",st,false);if(m)ed.err=m;else{ed.sub=null;CXS.msg="✓ Profil ajouté."}}
 else if(a==="saveadda"){const v=cxRd(),u=D.byId[ed.ref.id||ed.ref.unit],m=cxAddAbility(u,v.n||"",v.d||"");if(m)ed.err=m;else{ed.sub=null;CXS.msg="✓ Compétence ajoutée."}}
 else if(a==="doassoc"){const u=D.byId[ed.ref.id||ed.ref.unit],m=cxAssocWeapon(u,r.unit,r.k);if(m)ed.err=m;else{ed.sub=null;CXS.msg="✓ Arme associée (partagée, sans copie)."}}
 else if(a==="saveu"){const u=D.byId[ed.ref.id],res=cxSaveUnit(u,cxRd());if(cxDone({r:res.r}))CXS.msg+=" "+(res.changes.length?"":"(aucun changement)")}
 else if(a==="valid"){const u=D.byId[ed.ref.id],c=cx();cxIssues().filter(i=>(i.ref||{}).id===u.id||(i.ref||{}).unit===u.id).forEach(i=>{if(cxResolved(i)||i.kind==="unver")cxValidate(i)});CXS.msg="✓ Fiche validée (les alertes réellement corrigées ont disparu).";CXS.ed=null}
 else if(a==="savew"){cxDone(cxSaveWeapon(ed.ref,cxRd()))}
 else if(a==="validw"){const c=cx();cxIssues().filter(i=>i.id==="wp|"+ed.ref.unit+"|"+ed.ref.k).forEach(cxValidate);CXS.msg="✓ Validé.";CXS.ed=ed.back||null}
 else if(a==="delw"){const m=cxDelWeapon(r);if(m){ed.err=m}else CXS.msg="✓ Arme retirée de la fiche."}
 else if(a==="savea"){cxDone(cxSaveAbility(ed.ref,cxRd()))}
 else if(a==="savekw"){const f=cxRd().fr;if(isBlank(f))ed.err="Écris le nom français.";else{cxSetTr(ed.ref.id,f,"Mot-clé « "+ed.ref.id+" »");CXS.msg="✓ Enregistré.";CXS.ed=null}}
 else if(a==="tab"){CXS.tab=b.dataset.k}
 else if(a==="delp"){const m=cxDelProfile(D.byId[ed.ref.id],b.dataset.n);if(m)ed.err=m;else CXS.msg="✓ Profil supprimé."}
 else if(a==="dela"){cxDelAbility(D.byId[ed.ref.id],b.dataset.n);CXS.msg="✓ Compétence supprimée."}
 else if(a==="delkw"){cxDelKw(D.byId[ed.ref.id],b.dataset.n);CXS.msg="✓ Mot-clé retiré."}
 else if(a==="addkw"){const m=cxAddKw(D.byId[ed.ref.id],cxRd().kwadd);if(m)ed.err=m;else CXS.msg="✓ Mot-clé ajouté."}
 else if(a==="dela1"){if(confirm("Supprimer cette compétence de la fiche ?")){cxDelAbility(D.byId[ed.ref.unit],ed.ref.n);CXS.msg="✓ Compétence supprimée.";CXS.ed=ed.back||null}}
 else if(a==="delw1"){const m=cxDelWeapon(ed.ref);if(m)ed.err=m;else{CXS.msg="✓ Arme supprimée.";CXS.ed=ed.back||null}}
 else if(a==="delr"){if(confirm("Supprimer cette règle ? Tu pourras la restaurer.")){cxDelItem("rules",ed.ref.id);CXS.msg="✓ Règle supprimée.";CXS.ed=null}}
 else if(a==="dels"){if(confirm("Supprimer ce stratagème ? Tu pourras le restaurer.")){const s=D.str.find(x=>x.id===ed.ref.id);cxDelItem("strat",ed.ref.id,s?tName(s.n).t:"");CXS.msg="✓ Stratagème supprimé.";CXS.ed=null}}
 else if(a==="dele"){if(confirm("Supprimer cette amélioration ? Tu pourras la restaurer.")){const s=D.enh.find(x=>x.id===ed.ref.id);cxDelItem("enh",ed.ref.id,s?tName(s.n).t:"");CXS.msg="✓ Amélioration supprimée.";CXS.ed=null}}
 else if(a==="saver"){cxDone(cxSaveRule(ed.ref,cxRd()))}
 else if(a==="saves"){cxDone(cxSaveStrat(ed.ref,cxRd()))}
 else if(a==="savee"){cxDone(cxSaveEnh(ed.ref,cxRd()))}
 else if(a==="saved"){cxDone(cxSaveDet(ed.ref,cxRd()))}
 else if(a==="savenr"){const m=cxAddRule(cxRd());if(m)ed.err=m;else{CXS.msg="✓ Règle ajoutée.";CXS.ed=null}}
 else if(a==="savens"){const m=cxAddStrat(cxRd());if(m)ed.err=m;else{CXS.msg="✓ Stratagème ajouté.";CXS.ed=null}}
 else if(a==="delu"){if(!confirm("Supprimer cette fiche ? Tu pourras la restaurer ensuite."))return;const m=cxDelUnit(D.byId[ed.ref.id]);if(m)ed.err=m;else{CXS.msg="✓ Fiche masquée (restauration possible plus bas).";CXS.ed=null}}
 else if(a==="restore"){cxRestoreUnit(b.dataset.i);CXS.msg="✓ Fiche restaurée."}
 else if(a==="undo"){cxUndo(b.dataset.i);CXS.tab="h";CXS.msg="✓ Modification annulée."}
 }catch(err){try{console.error(err)}catch(_){}if(CXS.ed)CXS.ed.err="Erreur : "+(err&&err.message)}
 cxRedraw();if(a==="fix"||a==="open"||a==="nr"||a==="ns"||a==="editw"||a==="edita"||a==="addw"||a==="addp"||a==="adda"||a==="assoc")setTimeout(()=>{const x=document.getElementById("cxed");x&&x.scrollIntoView({block:"start"})},50)},true);
document.addEventListener("toggle",e=>{const d=e.target;if(!d||!d.dataset)return;if(d.dataset.cxod!==undefined)CXS.od[d.dataset.cxod]=d.open;else if(d.dataset.cxo!==undefined)CXS.o[d.dataset.cxo]=d.open},true);
window.XV=window.XV||{};XV.ctr=function(){try{return cxView()}catch(e){return`<div class="card"><b>Erreur</b><p class="mu">${E(e&&e.message)}</p></div>`}};
window.CXN=()=>{try{return cxIssues().filter(i=>i.state!=="ok").length}catch(_){return 0}};
Object.assign(window.CXDBG,{raw:{nk,cx,sv,cxAddWeapon,cxAssocWeapon,cxSaveWeapon,cxSaveUnit,cxDelWeapon,cxDelUnit,cxUndo,cxValidate,cxSearch,cxIssues,cxSetTr,cxSaveAbility,cxAddAbility,cxAddProfile,cxUsage,cxResolved,cxSaveRule,cxAddRule,cxAddKw,cxDelKw,cxDelAbility,cxDelProfile,cxDelItem}});

