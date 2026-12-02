/* TEST E — conservation de l'existant. Procédure fidèle à une vraie mise à jour : l'ANCIENNE version de l'appli (argument 2, par défaut promote310.html)
   enregistre de vraies restrictions et associations dans le stockage local ; la NOUVELLE version (argument 1) est ensuite ouverte sur ces mêmes données.
   Rien ne doit avoir changé tant qu'une fiche n'est pas volontairement modifiée ; ensuite l'existant doit être conservé, sauvegardé et restaurable. */
const H=require('./eqh.js');
const OLD=process.argv[3]||'promote310.html';
(async()=>{
/* l'ancienne version de l'appli doit être servie à côté de la nouvelle (sinon ce test est ignoré) */
try{const r=await fetch('http://localhost:8765/'+OLD);if(!r.ok)throw new Error(r.status)}catch(e){console.log('⚠ TEST E ignoré : ancienne version « '+OLD+' » introuvable sur le serveur local (passer son nom en 2e argument)');return}
const t=await H.start(OLD);
console.log('TEST E — conservation de l\'existant : ancienne version = '+OLD+' · nouvelle version = '+process.argv[2]);
/* ---------- Phase 1 : l'ancienne version crée des corrections réelles ---------- */
const gen=await t.ev(()=>{const A=window.EQADM,D=BLDSHARE.D,out={rels:[],assoc:[],byK:{},lr:null};const used=new Set();
 const add=(u,r,k)=>{const m=A.saveRel(u,r);out.rels.push({id:u.id,n:u.n,t:r.t,m});(out.byK[k]=out.byK[k]||[]).push({id:u.id,n:u.n,gid:A.gid(u),sz:A.sz(u),fac:u._c});return m};
 const lr=D.units.find(x=>x.n==='Leman Russ Battle Tank'&&x._c==='astra-militarum');used.add(A.gid(lr));
 add(lr,{t:'inc',a:['e|heavy flamer'],b:['e|heavy bolter'],o:0,note:'ancienne restriction'},'lr');add(lr,{t:'qty',a:['e|heavy flamer'],max:2},'lr');out.lr={id:lr.id,gid:A.gid(lr),sz:A.sz(lr),fac:lr._c};
 /* une restriction « morte » enregistrée par l'ancienne version : l'arme n'apparaît dans aucun nom reconnu du texte (jamais portée dans le configurateur) */
 for(const u of D.units){if(!u.wp||!(u.wp.opt||[]).length)continue;const g=A.gid(u);if(used.has(g))continue;let an;try{an=A.analyse(u)}catch(e){continue}if(!an||!an.M.usable||!an.M.reliable)continue;const reach=new Set(an.names.filter(x=>(x.st==='auto'||x.st==='assoc')&&x.e).map(x=>x.e.id)),dead=an.ent.find(e=>!reach.has(e.id)),live=an.ent.find(e=>reach.has(e.id));if(!dead||!live)continue;used.add(g);add(u,{t:'inc',a:[dead.id],b:[live.id]},'dead');out.dead={id:u.id,n:u.n,gid:g};break}
 let n=0;for(const u of D.units){if(n>=30)break;if(!u.wp||!(u.wp.opt||[]).length)continue;const g=A.gid(u);if(used.has(g))continue;const ent=A.weapons(u);if(ent.length<3)continue;let an;try{an=A.analyse(u)}catch(e){continue}if(!an||!an.M.usable)continue;used.add(g);
  const k=n%6,e=ent;if(k===0)add(u,{t:'inc',a:[e[0].id],b:[e[1].id]},k);else if(k===1)add(u,{t:'qty',a:[e[0].id],max:1},k);else if(k===2)add(u,{t:'req',a:[e[1].id],b:[e[2].id]},k);else if(k===3)add(u,{t:'exc',a:[e[0].id],b:[e[1].id,e[2].id]},k);else if(k===4)add(u,{t:'cnd',a:[e[1].id],conds:[{t:'size',op:'>=',n:5}]},k);else add(u,{t:'rep',a:[e[2].id],b:[e[0].id]},k);n++}
 let na=0;for(const u of D.units){if(na>=10)break;if(!u.wp||!(u.wp.opt||[]).length)continue;if(used.has(A.gid(u)))continue;let an;try{an=A.analyse(u)}catch(e){continue}if(!an||!an.M.usable)continue;const mb=an.names.filter(x=>x.st==='maybe');if(!mb.length)continue;mb.forEach(x=>{const m=A.assoc(u,x.key,x.n,x.e.id,false);out.assoc.push({id:u.id,n:x.n,m})});na++}
 CXDBG.raw.sv();return out});
const legacyEq=await t.ev(()=>JSON.stringify(CXDBG.raw.cx().eq)),LEG=JSON.parse(legacyEq);
const nG=Object.keys(LEG).length,nR=Object.values(LEG).reduce((s,d)=>s+(d.rel||[]).length,0),nA=Object.values(LEG).reduce((s,d)=>s+Object.keys(d.assoc||{}).length,0);
console.log('   corrections créées par l\'ancienne version : '+nG+' groupes de fiches, '+nR+' restrictions, '+nA+' associations');
t.ok('E0. l\'ancienne version a bien enregistré des corrections réelles (aucun refus)',gen.rels.every(r=>r.m==='')&&gen.assoc.every(r=>r.m==='')&&nR>=30&&nA>=1,{bad:gen.rels.filter(r=>r.m).slice(0,3)});
const uiUnits=[gen.lr,gen.byK[0][0],gen.byK[2][0]].map(x=>({id:x.id,fac:x.fac,sz:x.sz}));
const uiStates=async()=>{const o=[];for(const c of uiUnits){await H.openFig(t,c,0);const s0=await H.figState(t);await H.pickFirst(t);const s1=await H.figState(t);const strip=m=>Object.fromEntries(Object.entries(m).map(([k,v])=>[k,[v.ok,v.on,v.why]]));o.push({s0:strip(s0.o),s1:strip(s1.o)})}return o};
const digOld=await H.digest(t,1),lvOld=await H.levels(t),uiOld=await uiStates();
console.log('   comportement de l\'ancienne version mesuré sur '+Object.keys(digOld).length+' fiches et '+uiUnits.length+' écrans de configurateur');

/* ---------- Phase 2 : la nouvelle version s'ouvre sur les mêmes données ---------- */
await t.load(process.argv[2]);
const st=await t.ev(()=>{const c=CXDBG.raw.cx();return{eq:JSON.stringify(c.eq),eqs:JSON.stringify(c.eqs||{}),bak:(c.eqbak||[]).length}});
t.ok('E1. à l\'ouverture de la nouvelle version : toutes les corrections existantes sont là, octet pour octet ; aucune règle centrale créée, aucune migration automatique, aucune sauvegarde parasite',st.eq===legacyEq&&st.eqs==='{}'&&st.bak===0,{same:st.eq===legacyEq,eqs:st.eqs,bak:st.bak});
const digNew=await H.digest(t,1),d2=H.diff(digOld,digNew);
t.ok('E2. les '+Object.keys(digOld).length+' fiches de la bibliothèque (dont '+nG+' corrigées) se comportent exactement comme avant : mêmes options proposées, mêmes raisons, mêmes erreurs, mêmes équipements',d2.length===0&&Object.keys(digNew).length===Object.keys(digOld).length,{n:d2.length,first:d2.slice(0,5)});
const lvNew=await H.levels(t),lvCh=Object.keys(lvOld).filter(k=>JSON.stringify(lvOld[k].slice(0,2))!==JSON.stringify(lvNew[k].slice(0,2)));
t.ok('E2b. niveau de vérification : il ne baisse (« complet » → « partiel ») que pour les fiches dont une restriction ENREGISTRÉE ne peut pas se déclencher (arme non reliée à un nom du texte) — c\'est le cas de « '+(gen.dead&&gen.dead.n)+' » (restriction morte laissée par l\'ancienne version) et d\'aucune autre des '+nG+' fiches corrigées ; légalité inchangée (E2)',lvCh.includes(gen.dead.id)&&lvCh.every(k=>lvOld[k][1]===1&&lvNew[k][1]===0&&lvNew[k][2]>0)&&lvCh.length<=2,{n:lvCh.length,dead:gen.dead,bad:lvCh.filter(k=>!(lvOld[k][1]===1&&lvNew[k][1]===0&&lvNew[k][2]>0)).slice(0,4)});
const uiNew=await uiStates();
t.ok('E3. configurateur (écran réel) : les 3 fiches corrigées affichent exactement les mêmes options grisées, avec les mêmes raisons, qu\'avant la mise à jour',JSON.stringify(uiOld)===JSON.stringify(uiNew),{old:JSON.stringify(uiOld).slice(0,300),new:JSON.stringify(uiNew).slice(0,300)});
const recs=await t.ev(()=>{const A=window.EQADM,D=BLDSHARE.D,out={dangling:0,applied:0,tot:0};for(const u of D.units){const d=A.data(u);if(!d)continue;out.tot++;const M=BIBLCK.eqe().model(u);if(M.adm&&M.adm.rel.length)out.applied++;out.dangling+=A.problems(d,A.weapons(u),M).filter(x=>x.k==='dangling').length}return out});
t.ok('E3b. chaque fiche corrigée applique toujours ses restrictions (moteur) et aucune n\'est signalée comme orpheline ou invalide',recs.tot>=nG&&recs.applied>=nG&&recs.dangling===0,recs);

/* ---------- E4. opérations sur d'AUTRES fiches : l'existant ne bouge pas ---------- */
const snapBefore=await H.digest(t,3);
const fam=await t.ev(()=>{const D=BLDSHARE.D,A=window.EQADM;for(const u of D.units){if(!u.wp||!(u.wp.opt||[]).length||A.data(u))continue;const an=A.analyse(u);if(!an||!an.M.usable)continue;
  for(const s of A.sents(u)){const nm=an.names.filter(x=>x.e&&x.where.some(w=>w.o===s.i)),ids=[...new Set(nm.map(x=>x.e.id))];if(ids.length<2)continue;const c=A.candidates(u,{sh:s.k,o:s.i,a:[ids[0]],b:[ids[1]],conds:[]}),oks=c.filter(x=>x.st==='ok'&&!x.twin);
   if(oks.length>=2&&oks.length<12&&!c.some(x=>A.data(x.u))&&!A.twins(u).some(x=>A.data(x))&&!oks.some(x=>A.twins(x.u).some(y=>A.data(y))))return{id:u.id,n:u.n,fac:u._c,o:s.i,a:ids[0],b:ids[1],oks:c.filter(x=>x.st==='ok').map(x=>x.u.id),nonTwin:oks.length}}}return null});
await H.admOpen(t,fam.id);
const rc=await H.uiRel(t,{t:'inc',a:fam.a,b:[fam.b],sc:'common',o:fam.o});
const mid=await t.ev(()=>JSON.stringify(CXDBG.raw.cx().eq)),snapAfter=await H.digest(t,3),chg=H.diff(snapBefore,snapAfter),exp=new Set([fam.id,...fam.oks]);
const MID=JSON.parse(mid),difRec=Object.keys(LEG).filter(g=>JSON.stringify(MID[g])!==JSON.stringify(LEG[g])),newKeys=Object.keys(MID).filter(g=>!LEG[g]);
t.ok('E4. règle commune créée sur une famille de fiches sans correction ('+fam.n+' + '+fam.nonTwin+' autres fiches vérifiées) : les '+nG+' enregistrements existants sont strictement intacts et aucun enregistrement local inutile n\'est créé',!rc.err&&difRec.length===0&&newKeys.length===0&&mid===legacyEq,{rc:rc.err,difRec:difRec.length,newKeys:newKeys.length});
t.ok('E4b. seules les fiches de cette famille ont changé de comportement ; aucune des '+nG+' fiches déjà corrigées, aucune autre fiche de la bibliothèque n\'a bougé',chg.length>0&&chg.every(k=>exp.has(k)),{extra:chg.filter(k=>!exp.has(k)).slice(0,5),n:chg.length});

/* ---------- E5. modification volontaire d'une fiche déjà corrigée (écran réel) : l'ancien est conservé, le nouveau s'ajoute ---------- */
const L5=gen.byK[0][0],g5=L5.gid,before5=JSON.stringify(LEG[g5].rel[0]);
const w5=await t.ev(id=>{const A=window.EQADM,u=BLDSHARE.D.byId[id];return A.weapons(u).map(e=>e.id)},L5.id);
const snapB5=await H.digest(t,3);
await H.admOpen(t,L5.id);
const txt5=await H.admText(t);
t.ok('E5a. l\'écran de la fiche montre sa restriction existante (« Restrictions entre les armes — propres à cette fiche (1) »)',/propres à cette fiche \(1\)/.test(txt5)&&/ne peut pas être portée avec/.test(txt5),txt5.slice(txt5.indexOf('Restrictions entre'),txt5.indexOf('Restrictions entre')+300));
const r5=await H.uiRel(t,{t:'qty',a:w5[2],max:1,sc:'unit'});
const aft5=await t.ev(g=>{const d=CXDBG.raw.cx().eq[g];return{rel:d.rel.map(r=>JSON.stringify(r)),ids:d.ids,assoc:JSON.stringify(d.assoc)}},g5);
t.ok('E5. nouvelle restriction ajoutée depuis l\'écran : l\'ancienne est conservée à l\'identique (même identifiant, même contenu) et la nouvelle s\'ajoute',!r5.err&&aft5.rel.length===2&&aft5.rel[0]===before5&&aft5.rel[1]!==before5,{r5:r5.err,n:aft5.rel.length,same:aft5.rel[0]===before5});
const eff5=await t.ev(([id,e0,e1])=>{const E=BIBLCK.eqe(),A=window.EQADM,u=BLDSHARE.D.byId[id],M=E.model(u),sz=A.sz(u),ent=A.weapons(u),n0=ent.find(e=>e.id===e0).name,n1=ent.find(e=>e.id===e1).name;const errs=[];E.rel(M,sz,[[{n:n0,q:1},{n:n1,q:1}]],errs,[{t:0,c:{}}]);return{n:M.adm.rel.length,kinds:M.adm.rel.map(r=>r.t),oldRuleEnforced:errs.some(x=>/ne peut pas être pris avec/.test(x.msg))}},[L5.id,w5[0],w5[1]]);
const snapA5=await H.digest(t,3),chg5=H.diff(snapB5,snapA5),tw5=await t.ev(id=>window.EQADM.twins(BLDSHARE.D.byId[id]).map(x=>x.id),L5.id);
t.ok('E5b. le moteur applique l\'ancienne ET la nouvelle ; seules cette fiche et ses éventuelles jumelles ont changé dans toute la bibliothèque',eff5.n===2&&eff5.kinds.includes('inc')&&eff5.kinds.includes('qty')&&eff5.oldRuleEnforced&&chg5.every(k=>k===L5.id||tw5.includes(k)),{eff5,chg5:chg5.slice(0,4)});

/* ---------- E6. migration explicite d'une restriction existante vers une règle commune : la copie locale est conservée ---------- */
const eqs0=await t.ev(()=>Object.keys(CXDBG.raw.cx().eqs||{}).length);
const LR=gen.lr,lrRel0=LEG[LR.gid].rel[0],lrBefore=await H.digest(t,3);
const candLR=await t.ev(([id,rel])=>{const A=window.EQADM,u=BLDSHARE.D.byId[id],c=A.candidates(u,rel);return{ok:c.filter(x=>x.st==='ok').map(x=>x.u.id),diff:c.filter(x=>x.st==='diff').length}},[LR.id,lrRel0]);
await H.admOpen(t,LR.id);
const txtLr=await H.admText(t);
const canMig=/Rendre commune…/.test(txtLr);
const core=r=>JSON.stringify({id:r.id,t:r.t,a:r.a,b:r.b,any:r.any,conds:r.conds,min:r.min,max:r.max,per:r.per,o:r.o,note:r.note});
let mig={ok:false};
if(canMig){await t.p.click('[data-cx=eqmig] >> nth=0');await t.wait(350);
 const peek=await t.ev(()=>{const c=document.getElementById('eqcands');return c?c.textContent:''});
 await t.p.click('#eqf [data-cx=eqfref]');await t.wait(300);await t.p.click('#eqf [data-cx=eqfsave]');await t.wait(450);
 const e=await t.ev(()=>{const x=document.querySelector('#eqf .cxer');return x?x.textContent:''});
 mig=await t.ev(([g,id])=>{const c=CXDBG.raw.cx(),d=c.eq[g],S=Object.values(c.eqs||{}),M=BIBLCK.eqe().model(BLDSHARE.D.byId[id]);return{eqs:S.length,sid:d.rel[0].sid,copy:d.rel[0],n:M.adm.rel.length,from:S[0]&&S[0].from&&S[0].from.unit}},[LR.gid,LR.id]);mig.err=e;mig.peek=peek.slice(0,200)}
t.ok('E6. « Rendre commune… » (action explicite) : la restriction d\'origine reste sur sa fiche (copie conservée, même contenu), elle n\'est pas comptée deux fois, une règle commune est créée',canMig&&!mig.err&&mig.eqs===eqs0+1&&!!mig.sid&&core(mig.copy)===core(lrRel0)&&mig.n===2,{canMig,mig});
const afterMig=await H.digest(t,3),changedMig=H.diff(lrBefore,afterMig);
const lrTw=await t.ev(id=>window.EQADM.twins(BLDSHARE.D.byId[id]).map(x=>x.id),LR.id);
const okSet=new Set(candLR.ok);
t.ok('E6b. le comportement de la fiche migrée et de sa jumelle est strictement le même (la règle est la même, juste partagée) ; seules les '+candLR.ok.length+' fiches vérifiées (même phrase, mêmes armes, même profil) ont gagné la règle — pas les '+candLR.diff+' au profil différent, ni aucune autre',!changedMig.includes(LR.id)&&!lrTw.some(k=>changedMig.includes(k))&&changedMig.every(k=>okSet.has(k))&&changedMig.length>0,{extra:changedMig.filter(k=>!okSet.has(k)).slice(0,4),n:changedMig.length,cand:candLR.ok.length});
await H.admOpen(t,LR.id);const eqsDel=await t.ev(()=>Object.keys(CXDBG.raw.cx().eqs||{}).length);
await t.p.click('[data-cx=eqcdel] >> nth=0');await t.wait(500);
const afterDel=await t.ev(([g,id])=>{const c=CXDBG.raw.cx(),d=c.eq[g],M=BIBLCK.eqe().model(BLDSHARE.D.byId[id]);return{eqs:Object.keys(c.eqs||{}).length,rel:d.rel.map(r=>r.id+':'+!!r.sid),n:M.adm.rel.length,fc:!!d.rel[0].fromCommon,orig:d.rel[0]}},[LR.gid,LR.id]);
t.ok('E6c. suppression de la règle commune : la restriction d\'origine de la fiche est CONSERVÉE (rien n\'est perdu), redevenue purement locale, même contenu et même effet',eqsDel===eqs0+1&&afterDel.eqs===eqs0&&afterDel.rel.length===2&&core(afterDel.orig)===core(lrRel0)&&afterDel.n===2,{afterDel});
const dg=await H.digest(t,1),dLR=H.diff(digOld,dg).filter(k=>k===LR.id||lrTw.includes(k));
t.ok('E6d. la fiche migrée puis dé-partagée se comporte exactement comme dans l\'ancienne version',dLR.length===0,dLR);

/* ---------- E7. mise à jour de la bibliothèque : le texte d'une option change → corrections conservées, signalées, rattachables ---------- */
const L7=gen.byK[2][0];
const o7=await t.ev(id=>{const D=BLDSHARE.D,A=window.EQADM,u=D.byId[id],g0=A.gid(u),rec=JSON.stringify(CXDBG.raw.cx().eq[g0]);window.__orig=u;const i=D.units.indexOf(u),nu=JSON.parse(JSON.stringify(u));nu.wp.opt=nu.wp.opt.concat(['None']);D.units[i]=nu;D.byId[id]=nu;
 const g1=A.gid(nu),M=BIBLCK.eqe().model(nu),an=A.analyse(nu);const h=CXDBG.raw.cx().hist;h.push({id:'tmp',ref:{},label:'',at:0});const iss=CXDBG.raw.cxIssues().filter(x=>x.cat==='equip'&&x.ref&&x.ref.id===id);h.pop();
 return{g0,g1,changed:g0!==g1,rec,kept:JSON.stringify(CXDBG.raw.cx().eq[g0])===rec,applied:!!(M.adm&&M.adm.rel.length),orph:A.orphans().filter(o=>o.gid===g0).length,P:an.P.filter(x=>x.k==='orphan').length,iss:iss.map(x=>x.title)}},L7.id);
t.ok('E7. le texte officiel de la fiche change (mise à jour de la bibliothèque) : les corrections ne sont plus appliquées automatiquement, mais elles sont CONSERVÉES intactes et signalées dans L\'Administratum',o7.changed&&o7.kept&&!o7.applied&&o7.orph===1&&o7.P===1&&o7.iss.some(x=>/ancienne version/.test(x)),o7);
await H.admOpen(t,L7.id);const txt7=await H.admText(t);
t.ok('E7b. l\'écran de la fiche propose « Rattacher à la version actuelle » avec l\'ancien texte',/Corrections d'une ancienne version du texte/.test(txt7)&&/Rattacher à la version actuelle/.test(txt7),txt7.slice(0,300));
await t.p.click('[data-cx=eqreat]');await t.wait(450);
const re7=await t.ev(([id,g0,g1,rec])=>{const c=CXDBG.raw.cx(),A=window.EQADM,u=BLDSHARE.D.byId[id],M=BIBLCK.eqe().model(u),n=c.eq[g1];return{rel:n&&n.rel.map(r=>r.id),from:n&&n.from===g0,applied:!!(M.adm&&M.adm.rel.length),oldKept:!!c.eq[g0]&&JSON.stringify(Object.assign({},c.eq[g0],{moved:undefined}))===JSON.stringify(Object.assign({},JSON.parse(rec),{moved:undefined})),orph:A.orphans().length,iss:(()=>{const h=CXDBG.raw.cx().hist;h.push({id:'tmp',ref:{},label:'',at:0});const n=CXDBG.raw.cxIssues().filter(x=>x.cat==='equip'&&x.ref&&x.ref.id===id&&/ancienne version/.test(x.title)).length;h.pop();return n})()}},[L7.id,o7.g0,o7.g1,o7.rec]);
t.ok('E7c. rattachement : la fiche retrouve ses restrictions (moteur), l\'ancien enregistrement est conservé tel quel, l\'alerte disparaît',re7.applied&&re7.from&&re7.oldKept&&re7.orph===0&&re7.iss===0,re7);
await t.ev(id=>{const D=BLDSHARE.D,u=window.__orig;D.units[D.units.findIndex(x=>x.id===id)]=u;D.byId[id]=u},L7.id);

/* ---------- E8. sauvegarde : retour à l'état d'origine exact, quoi qu'il se soit passé ---------- */
const bak=await t.ev(()=>{const c=CXDBG.raw.cx(),L=c.eqbak||[],first=L[L.length-1];return{n:L.length,firstKeep:!!(first&&first.keep),firstEq:first&&JSON.stringify(first.eq)}});
t.ok('E8. la toute première sauvegarde (état d\'origine, avant la première modification) existe, est protégée de l\'effacement, et contient exactement les corrections d\'origine',bak.n>=2&&bak.firstKeep&&bak.firstEq===legacyEq,{n:bak.n,keep:bak.firstKeep,same:bak.firstEq===legacyEq});
const rs=await t.ev(()=>{const A=window.EQADM,c=CXDBG.raw.cx(),f=c.eqbak[c.eqbak.length-1],m=A.restore(f.id);return{m,eq:JSON.stringify(CXDBG.raw.cx().eq),eqs:JSON.stringify(CXDBG.raw.cx().eqs||{})}});
t.ok('E8b. restauration de la sauvegarde d\'origine : les corrections sont identiques octet pour octet à celles d\'avant la mise à jour ; aucune règle commune ne reste',!rs.m&&rs.eq===legacyEq&&rs.eqs==='{}',{m:rs.m,same:rs.eq===legacyEq,eqs:rs.eqs});
const dEnd=await H.digest(t,1),dE=H.diff(digOld,dEnd);
const lvEnd=await H.levels(t);
t.ok('E8c. après tout cela et la restauration, les '+Object.keys(digOld).length+' fiches se comportent exactement comme dans l\'ancienne version (et gardent les mêmes niveaux de vérification qu\'à l\'ouverture)',dE.length===0&&JSON.stringify(lvEnd)===JSON.stringify(lvNew),{n:dE.length,first:dE.slice(0,5)});
/* ---------- E9. export puis import (fusion prudente) : on peut retrouver ses corrections sur un autre appareil sans jamais écraser l'existant ---------- */
const expF=await t.ev(()=>window.EQADM.exportData());
const e9=await t.ev(([expF,g1,g2])=>{const A=window.EQADM,c=CXDBG.raw.cx(),before=JSON.stringify(c.eq);
 /* « autre appareil » : deux groupes absents, un groupe corrigé autrement */
 const keep1=JSON.stringify(c.eq[g1]),keep2=JSON.stringify(c.eq[g2]);delete c.eq[g1];delete c.eq[g2];
 const gOther=Object.keys(c.eq)[0],orig=JSON.stringify(c.eq[gOther]);c.eq[gOther].rel.push({id:'local-only',t:'qty',a:[c.eq[gOther].rel[0].a[0]],b:[],any:false,conds:[],min:null,max:9,per:null,o:null,note:'ajoutée sur cet appareil',at:1});const mod=JSON.stringify(c.eq[gOther]);
 const r=A.importData(expF),after=CXDBG.raw.cx().eq;
 return{r,back1:JSON.stringify(after[g1])===keep1,back2:JSON.stringify(after[g2])===keep2,conflictKept:JSON.stringify(after[gOther])===mod,total:Object.keys(after).length,bad:A.importData('pas du json'),bad2:A.importData(JSON.stringify({type:'autre'}))}},[expF,gen.byK[0][0].gid,gen.byK[1][0].gid]);
t.ok('E9. import d\'un fichier exporté : les 2 groupes absents sont ajoutés à l\'identique, le groupe corrigé autrement sur cet appareil est CONSERVÉ tel quel (conflit signalé, rien n\'est remplacé), les identiques sont ignorés',e9.r.added===2&&e9.r.conflicts===1&&e9.back1&&e9.back2&&e9.conflictKept,e9);
t.ok('E9b. un fichier qui n\'est pas une sauvegarde HAMMER est refusé avec un message',!!e9.bad.err&&!!e9.bad2.err,{bad:e9.bad,bad2:e9.bad2});
await H.admOpen(t,gen.byK[0][0].id);
await t.ev(()=>{const d=document.querySelector('#cxed details[data-eqo=bk]');if(d)d.open=true});
await t.p.setInputFiles('[data-eqimp]',{name:'corrections.json',mimeType:'application/json',buffer:Buffer.from(expF)});await t.wait(500);
const ui9=await H.admText(t);
t.ok('E9c. écran : choisir le fichier à importer affiche le résultat de la fusion (identiques ignorés, conflit conservé)',/Import terminé/.test(ui9)&&/identique/.test(ui9)&&/rien n'est remplacé/.test(ui9),ui9.slice(ui9.indexOf('Import')>=0?ui9.indexOf('Import'):0,(ui9.indexOf('Import')>=0?ui9.indexOf('Import'):0)+300));
await t.end()})()
