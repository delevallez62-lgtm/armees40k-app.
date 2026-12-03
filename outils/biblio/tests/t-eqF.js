/* TEST F — association entre les noms du texte d'équipement et les armes de la bibliothèque : audit de toute la bibliothèque (noms français/anglais,
   variantes, noms proches, reconnaissances incorrectes, armes non reconnues) et garanties : une correspondance incertaine n'est JAMAIS appliquée
   (l'option reste verrouillée, aucune restriction n'en est déduite) ; aucun nom en forme de phrase n'est proposé comme une arme ; aucune arme n'est inventée. */
const H=require('./eqh.js');
(async()=>{const t=await H.start(process.argv[2]);
console.log('TEST F — association texte ↔ armes');
/* F1. audit de toute la bibliothèque */
const a=await t.ev(()=>{const D=BLDSHARE.D,A=window.EQADM,E=BIBLCK.eqe(),nk=CXDBG.raw.nk,lb=A.lb,tName=CXDBG.raw.tName;
 const o={fiches:0,names:0,st:{},prov:{same:0,plural:0,alias:0},consist:0,coll:0,frColl:0,sentAuto:0,sentMaybe:0,sentNone:0,maybeAuto:0,pMaybe:0,mMaybe:0,aliasList:[]};
 const sent=n=>/\b(?:can be equipped|can replace|cannot|is replaced|replaced with|equipped with)\b/i.test(n);
 for(const u of D.units){if(!u.wp||!((u.wp.opt||[]).length||u.wp.loadout))continue;let an;try{an=A.analyse(u)}catch(e){continue}if(!an)continue;o.fiches++;
  an.names.forEach(x=>{o.names++;o.st[x.st]=(o.st[x.st]||0)+1;if(x.st==='auto'&&x.e){o.prov[x.prov]=(o.prov[x.prov]||0)+1;if(lb(x.n)!==lb(x.e.name))o.consist++;if(x.prov==='alias'&&o.aliasList.length<20)o.aliasList.push(x.n+' → '+x.e.name)}
   if(sent(x.n)){if(x.st==='auto')o.sentAuto++;else if(x.st==='maybe')o.sentMaybe++;else o.sentNone++}if(x.st==='maybe')o.mMaybe++});
  o.pMaybe+=an.P.filter(x=>x.k==='maybe').length;
  const g={},f={};an.ent.forEach(e=>{let k;try{k=lb(e.name)}catch(_){k=nk(e.name)}(g[k]=g[k]||[]).push(e.name);const fr=tName(e.name).t||e.name;(f[fr]=f[fr]||[]).push(e.name)});Object.keys(g).forEach(k=>{if(g[k].length>1)o.coll++});Object.keys(f).forEach(k=>{if(f[k].length>1)o.frColl++})}
 return o});
const tot=a.names,auto=a.st.auto||0;
console.log('   '+a.fiches+' fiches, '+tot+' noms lus : '+auto+' reconnus ('+a.prov.same+' même nom, '+a.prov.plural+' pluriel/singulier, '+a.prov.alias+' variante connue) · '+(a.st.maybe||0)+' incertains · '+(a.st.none||0)+' non associés · '+(a.st.paid||0)+' payants · '+(a.st.fx||0)+' équipements sans profil');
t.ok('F1. chaque nom reconnu automatiquement l\'est avec une provenance claire (même nom / pluriel / variante connue) et un nom canonique identique à celui de l\'arme',a.prov.same+a.prov.plural+a.prov.alias===auto&&a.consist===0&&auto/tot>0.85,a);
t.ok('F1b. aucune fiche n\'a deux armes différentes qui se ramènent au même nom (français/anglais, variantes) : aucune ambiguïté possible dans une fiche',a.coll===0&&a.frColl===0,{coll:a.coll,frColl:a.frColl});
t.ok('F1c. un nom en forme de phrase (« … can be equipped with … », « … replaced with … ») n\'est jamais reconnu ni proposé comme une arme : il reste « non associé » pour que l\'administrateur choisisse',a.sentAuto===0&&a.sentMaybe===0&&a.sentNone>0,{auto:a.sentAuto,maybe:a.sentMaybe,none:a.sentNone});
t.ok('F1d. chaque nom incertain de la bibliothèque est compté comme « à vérifier » dans L\'Administratum ('+a.mMaybe+')',a.pMaybe===a.mMaybe&&a.mMaybe>0,{p:a.pMaybe,m:a.mMaybe});

/* F2. une correspondance incertaine n'est JAMAIS appliquée : tant qu'elle n'est pas confirmée, le moteur garde le nom du texte tel quel (aucune arme substituée, aucune restriction déduite) ;
   la confirmation substitue l'arme choisie sans rien inventer ; l'annulation remet le nom du texte */
const f2=await t.ev(()=>{const D=BLDSHARE.D,A=window.EQADM,E=BIBLCK.eqe(),res={n:0,notApplied:0,locked:0,applied:0,noRel:0,intact:0,undone:0,fail:[]};const seen=new Set();
 const fromNames=(M,rid)=>(M.rules[rid].from||[]).map(x=>x&&x.n?x.n:x);
 for(const u of D.units){if(res.n>=40)break;if(!u.wp||!(u.wp.opt||[]).length)continue;const g=A.gid(u);if(seen.has(g))continue;let an;try{an=A.analyse(u)}catch(e){continue}if(!an||!an.M.usable)continue;
  const nm=an.names.find(x=>x.st==='maybe'&&x.where.some(w=>w.t==='from')&&!/\bcan\b|replaced|\bor\b/i.test(x.n));if(!nm)continue;const sz=A.sz(u);if(!sz||!E.counts(an.M,sz))continue;
  const rid=nm.where.find(w=>w.t==='from').r,f=E.newFigs(an.M,sz),j=f.findIndex(x=>an.M.rules[rid].types.includes(x.t));if(j<0)continue;seen.add(g);res.n++;
  const pick=()=>{const M=E.model(u),ff=E.newFigs(M,sz);ff[j].c[rid]=[0];return E.validate(M,sz,ff).errors.length};
  const sig0=JSON.stringify([u.rw,u.mw,u.wp,u.pts]),M0=E.model(u);
  if(!M0.adm&&fromNames(M0,rid).includes(nm.n))res.notApplied++;if(pick()>0)res.locked++;
  const m=A.assoc(u,nm.key,nm.n,nm.e.id,false),M1=E.model(u);if(!m&&fromNames(M1,rid).includes(nm.e.name))res.applied++;else res.fail.push(u.n+' « '+nm.n+' » → '+nm.e.name+' : '+fromNames(M1,rid).join(' + '));
  if(!(M1.adm&&M1.adm.rel.length))res.noRel++;if(JSON.stringify([u.rw,u.mw,u.wp,u.pts])===sig0)res.intact++;
  A.hist().filter(h=>h.ref&&h.ref.eq===g&&!h.undone).forEach(h=>A.undo(h.id));const M2=E.model(u);if(!M2.adm&&fromNames(M2,rid).includes(nm.n))res.undone++}
 res.fail=res.fail.slice(0,5);return res});
t.ok('F2. '+f2.n+' fiches à nom incertain : avant confirmation le moteur garde le nom du texte tel quel — aucune arme substituée, aucune donnée créée ('+f2.locked+' options en plus verrouillées par prudence)',f2.n>=15&&f2.notApplied===f2.n,f2);
t.ok('F2b. confirmer substitue l\'arme choisie (rien d\'autre : aucune restriction, armes/profils/points/textes intacts) ; annuler remet exactement le nom du texte',f2.applied===f2.n&&f2.noRel===f2.n&&f2.intact===f2.n&&f2.undone===f2.n,f2);

/* F3. écran réel : un nom incertain se confirme en un clic ; un nom en forme de phrase ne le permet pas */
const AK=await t.ev(()=>{const D=BLDSHARE.D,A=window.EQADM,u=D.units.filter(x=>x.n==='Acastus Knight Porphyrion').find(x=>A.analyse(x));return{id:u.id,fac:u._c,sz:A.sz(u)}});
await H.admOpen(t,AK.id);
const tx=await H.admText(t);
t.ok('F3. « 2 Acastus autocannons » est posé comme une QUESTION (« Est-ce l\'arme … ? ») avec la phrase du texte et le rappel que rien n\'est appliqué avant ta réponse',/2 Acastus autocannons/.test(tx)&&/Arme à confirmer/i.test(tx)&&/Est-ce l'arme/.test(tx)&&/n'applique rien/.test(tx),tx.slice(0,500));
await t.p.click('[data-cx=eqas]');await t.wait(400);
const af=await t.ev(id=>{const A=window.EQADM,u=BLDSHARE.D.byId[id],an=A.analyse(u),x=an.names.find(z=>/2 acastus autocannons/i.test(z.n));return{st:x&&x.st,e:x&&x.e&&x.e.name,hist:A.hist().filter(h=>h.ref&&h.ref.eq===A.gid(u)).length}},AK.id);
t.ok('F3b. confirmation depuis l\'écran : réponse enregistrée (« Ta réponse : c\'est … »), historisée',af.st==='assoc'&&/Acastus autocannon/i.test(af.e||'')&&af.hist>=1,af);
await t.ev(()=>{const b=document.querySelector('[data-cx=equndo]');b&&b.click()});await t.wait(400);
const un=await t.ev(id=>{const A=window.EQADM,u=BLDSHARE.D.byId[id],x=A.analyse(u).names.find(z=>/2 acastus autocannons/i.test(z.n));return x&&x.st},AK.id);
t.ok('F3c. annulation depuis l\'historique : le nom redevient incertain',un==='maybe',un);
/* scénario « phrase lue comme un nom » : BSData (qui lit cette phrase) est coupé le temps du test */
await t.ev(()=>{window.BSD&&BSD._off(true)});
const BS=await t.ev(()=>{const D=BLDSHARE.D,A=window.EQADM,u=D.units.filter(x=>x.n==='Battle Sisters Squad').find(x=>A.analyse(x));return{id:u.id}});
await H.admOpen(t,BS.id);
const sx=await t.ev(()=>{const rows=[...document.querySelectorAll('#cxed .eqq.none')].filter(r=>/simulacrum imperialis|can be equipped/i.test(r.innerText));return rows.map(r=>({txt:r.innerText.slice(0,260),confirm:!!r.querySelector('[data-cx=eqas]'),assoc:!!r.querySelector('[data-cx=eqpick]')}))});
t.ok('F3d. « boltgun can be equipped with 1 simulacrum imperialis » (une phrase, pas une arme) : la carte dit « Ce n\'est pas un nom d\'arme », aucun bouton de confirmation rapide, seulement le choix manuel',sx.length>=1&&sx.every(r=>/Ce n'est pas un nom d'arme/i.test(r.txt)&&!r.confirm&&r.assoc),sx);
await t.ev(()=>{window.BSD&&BSD._off(false)});

/* F4. aucune arme ni règle n'est inventée : tout ce qui n'existe pas dans la fiche est refusé */
const f4=await t.ev(id=>{const A=window.EQADM,u=BLDSHARE.D.byId[id],ent=A.weapons(u),sig=JSON.stringify([u.rw,u.mw,u.wp,u.pts]),an=A.analyse(u);const nm=an.names[0];
 const r1=A.assoc(u,nm.key,nm.n,'e|arme qui n\'existe pas',false),r2=A.saveRel(u,{t:'inc',a:['e|arme inventée'],b:[ent[0].id]}),r3=A.saveRel(u,{t:'qty',a:[ent[0].id]}),r4=A.addName(u,'texte absent de la phrase',0),r5=A.saveRel(u,{t:'inc',a:[ent[0].id],b:[ent[0].id]});
 return{r1,r2,r3,r4,r5,data:!!A.data(u),intact:JSON.stringify([u.rw,u.mw,u.wp,u.pts])===sig,n:ent.length}},AK.id);
t.ok('F4. association vers une arme inexistante, restriction sur une arme inventée, quantité sans valeur, nom absent du texte, arme contre elle-même : tout est refusé avec un message ; rien n\'est enregistré, la fiche est intacte',!!f4.r1&&!!f4.r2&&!!f4.r3&&!!f4.r4&&!!f4.r5&&!f4.data&&f4.intact,f4);
/* F5. restriction enregistrée mais INAPPLICABLE : l'arme n'est reliée à aucun nom du texte → elle ne se déclenche pas ; elle est signalée, la fiche reste « partielle » ; confirmer le nom incertain la rend effective */
const CJ=await t.ev(()=>{const D=BLDSHARE.D,A=window.EQADM,u=D.units.filter(x=>x.n==='Captain with Jump Pack').find(x=>A.analyse(x));return{id:u.id,fac:u._c,sz:A.sz(u)}});
const f5a=await t.ev(id=>{const A=window.EQADM,E=BIBLCK.eqe(),u=BLDSHARE.D.byId[id],sz=A.sz(u),M=E.model(u);return{base:E.verify(u,sz,E.newFigs(M,sz)).state,maybe:A.analyse(u).names.some(x=>x.n==='Chainsword'&&x.st==='maybe'&&x.e&&x.e.id==='e|astartes chainsword')}},CJ.id);
await H.admOpen(t,CJ.id);
const rr=await H.uiRel(t,{t:'qty',a:'e|astartes chainsword',max:0,sc:'unit'});
const txt5=await H.admText(t);
const f5=await t.ev(id=>{const A=window.EQADM,E=BIBLCK.eqe(),u=BLDSHARE.D.byId[id],sz=A.sz(u),M=E.model(u),f=E.newFigs(M,sz),an=A.analyse(u),v=E.verify(u,sz,f);return{errs:E.validate(M,sz,f).errors.length,dead:(M.adm.dead||[]).length,reliable:M.reliable,state:v.state,why:v.why.join(' | '),P:an.P.filter(x=>x.k==='unlinked').map(x=>x.msg),level:an.level.lv,st:BIBLCK.unitStatus({ref:'x',name:u.n,size:sz,pts:0,cfg:{lib:u.id,size:sz,figs:f,wq:{},wn:{},wg:{}},subs:[]})}},CJ.id);
t.ok('F5. restriction « maximum 0 » sur une arme dont le nom du texte n\'est qu\'incertain : elle est enregistrée mais NE SE DÉCLENCHE PAS (aucune erreur) — et c\'est dit : fiche « partielle », restriction signalée avec le nom incertain à confirmer',!rr.err&&f5a.maybe&&f5a.base==='full'&&f5.errs===0&&f5.dead===1&&f5.reliable===false&&f5.state==='partial'&&/inapplicable/.test(f5.why)&&f5.P.length===1&&/Chainsword/.test(f5.P[0])&&f5.level==='partial'&&f5.st.v==='partial',{f5a,f5,rr:rr.err});
t.ok('F5b. l\'écran de la fiche pose la question sur la règle (« Une de tes règles ne peut pas se déclencher ») et annonce la vérification partielle',/Une de tes règles ne peut pas se déclencher/.test(txt5)&&/vérification partielle/.test(txt5),txt5.slice(0,600));
await H.openFig(t,CJ,0);const hd=await H.figState(t);
t.ok('F5c. configurateur : l\'équipement n\'est pas présenté comme « conforme » mais « vérification partielle »',/partielle/.test(hd.head)&&!/conforme/.test(hd.head),hd.head);
const f5b=await t.ev(id=>{const A=window.EQADM,E=BIBLCK.eqe(),u=BLDSHARE.D.byId[id],sz=A.sz(u),nm=A.analyse(u).names.find(x=>x.n==='Chainsword');const m=A.assoc(u,nm.key,nm.n,nm.e.id,false);const M=E.model(u),f=E.newFigs(M,sz);
 return{m,dead:(M.adm.dead||[]).length,errs:E.validate(M,sz,f).errors.map(e=>e.msg),P:A.analyse(u).P.filter(x=>x.k==='unlinked').length}},CJ.id);
t.ok('F5d. après confirmation du nom incertain : la restriction devient effective (elle se déclenche), plus aucune alerte « inapplicable »',!f5b.m&&f5b.dead===0&&f5b.errs.some(e=>/maximum 0/.test(e))&&f5b.P===0,f5b);
/* F6. l'écran de correction s'affiche sans erreur pour un échantillon de 250 fiches de toute la bibliothèque (avec ou sans composition lue, avec ou sans options comprises) */
const f6=await t.ev(()=>{const D=BLDSHARE.D,ids=D.units.filter(u=>u.wp&&((u.wp.opt||[]).length||u.wp.loadout)).map(u=>u.id),step=Math.max(1,Math.floor(ids.length/250)),out={n:0,err:[],noSections:0,usable:0,partial:0};
 for(let i=0;i<ids.length;i+=step){const id=ids[i];try{tab='ctr';draw();CXDBG.raw.cxOpen({t:'unit',id});CXDBG.raw.CXS.ed.sub='eq';CXDBG.raw.CXS.ed.eq={all:true};CXDBG.raw.cxRedraw();const e=document.getElementById('cxed'),txt=e?e.textContent:'';out.n++;
   if(!/HAMMER lit toutes les options|HAMMER ne lit pas/.test(txt)||!/Ce que HAMMER a compris/.test(txt)||!/Réglages avancés/.test(txt)||!/Règles partagées avec d'autres fiches/.test(txt)||!/Sauvegardes et export/.test(txt))out.noSections++;if(/HAMMER lit toutes les options/.test(txt))out.usable++;if(/HAMMER ne lit pas toutes les options/.test(txt))out.partial++}
  catch(e){out.err.push(id+': '+String(e&&e.message).slice(0,100))}}
 return out});
t.ok('F6. écran de correction : '+f6.n+' fiches échantillonnées s\'affichent sans erreur, avec niveau de vérification ('+f6.usable+' complète, '+f6.partial+' partielle), règles communes et sauvegardes',f6.n>=200&&f6.err.length===0&&f6.noSections===0,f6);
await t.end()})()
