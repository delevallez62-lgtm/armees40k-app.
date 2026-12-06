const {chromium}=require('playwright');
/* Administratum : options d'équipement — associations d'armes, restrictions, propagation (configurateur, validateur), historique, fiches identiques */
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await ctx.addInitScript(()=>{try{localStorage.setItem('hammer-cdk-force','list')}catch(_){}});await ctx.route(/^https?:\/\/(?!localhost)/,r=>r.abort());const p=await ctx.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
p.on('dialog',d=>d.accept());
await p.goto('http://localhost:8765/'+process.argv[2]);await p.waitForTimeout(3500);
const ok=(n,c,x)=>console.log((c?'✅ ':'❌ ')+n,c?'':JSON.stringify(x));const ev=(f,a)=>p.evaluate(f,a),wait=t=>p.waitForTimeout(t);
await ev(async()=>{await BIB.init();window.__majPop=1;S.lists=[];document.querySelectorAll('#bibp,#encov').forEach(e=>e.remove())});

/* ---- 1. association : un nom du texte non reconnu (« 2 twin heavy flamers ») relié à l'arme existante ---- */
const t1=await ev(()=>{const E=BIBLCK.eqe(),D=BLDSHARE.D,A=window.EQADM;let pick=null;
 for(const u of D.units){if(!u.wp||!(u.wp.opt||[]).length)continue;const an=A.analyse(u);if(!an||!an.M.usable)continue;
  const bad=an.names.filter(x=>x.st==='maybe'&&/^\d/.test(x.n)&&x.where.some(w=>w.t==='from'));if(!bad.length)continue;
  const sz=A.sz(u);if(!sz||!E.counts(an.M,sz))continue;const rid=bad[0].where.find(w=>w.t==='from').r,r=an.M.rules[rid];
  const j=E.newFigs(an.M,sz).findIndex(f=>r.types.includes(f.t));if(j<0)continue;pick={id:u.id,name:bad[0].n,key:bad[0].key,e:bad[0].e,rid,sz,j,gid:A.gid(u)};break}
 if(!pick)return null;
 const u=D.byId[pick.id],M=E.model(u),mk=()=>{const f=E.newFigs(M2(),pick.sz);f[pick.j].c[pick.rid]=[0];return f},M2=()=>E.model(u);
 const before=(()=>{const M=E.model(u),f=E.newFigs(M,pick.sz);f[pick.j].c[pick.rid]=[0];const v=E.validate(M,pick.sz,f);return{err:v.errors.length,msg:(v.errors[0]||{}).msg}})();
 const rwBefore=JSON.stringify([u.rw,u.mw,u.wp]);
 const res=A.assoc(u,pick.key,pick.name,pick.e.id,false);
 const after=(()=>{const M=E.model(u),f=E.newFigs(M,pick.sz);f[pick.j].c[pick.rid]=[0];const v=E.validate(M,pick.sz,f);return{err:v.errors.length,final:v.final[pick.j].map(x=>x.n+'×'+x.q)}})();
 const st=A.analyse(u).names.find(x=>x.key===pick.key);
 return{pick:{id:pick.id,n:u.n,name:pick.name,to:pick.e.name,gid:pick.gid,fac:u._c,sz:pick.sz,rid:pick.rid,key:pick.key,eid:pick.e.id,j:pick.j},res,before,after,st:st&&st.st,untouched:rwBefore===JSON.stringify([u.rw,u.mw,u.wp])}});
if(!t1)console.log('⚠ aucun cas de test d\'association trouvé');
else{console.log('   unité de test : '+t1.pick.n+' · « '+t1.pick.name+' » → « '+t1.pick.to+' »');
 ok('1. association : l\'option devenait impossible, elle fonctionne après avoir relié le nom à l\'arme existante',t1.res===''&&t1.before.err>0&&t1.after.err===0&&t1.st==='assoc',t1);
 ok('   les armes, profils et textes de la fiche sont restés intacts',t1.untouched,t1)}

/* ---- 1b. configurateur (interface réelle) : l'option était verrouillée faute d'association, elle se débloque ---- */
if(t1){const c=t1.pick;
 const open1=async()=>{await ev(async(c)=>{S.lists=[];document.querySelectorAll('.ov,.bib-ov,#encov,#bibp').forEach(e=>e.remove());await BLDSHARE.importShared({name:'Y',fac:c.fac,fmt:'',limit:5000,dets:[],units:[{lib:c.id,size:c.sz,ch:[],qs:[],ex:{},subs:[]}],miss:0});BLDSTATE.scr='edit';BLDSTATE.step='3';tab='bld';draw()},c);await wait(400);
  await ev(()=>document.querySelector('[data-bld="edit"]').click());await wait(500);await ev(()=>document.querySelector('[data-bld="fig"]').click());await wait(500)};
 const stt=()=>ev((c)=>{const bs=[...document.querySelectorAll('[data-bld="figo"][data-r="'+c.rid+'"]')];return{n:bs.length,free:bs.filter(b=>!b.disabled).length,why:(document.querySelector('.bld-why')||{}).textContent||''}},c);
 await ev((c)=>{const A=window.EQADM,u=BLDSHARE.D.byId[c.id];A.unassoc(u,c.key)},c);
 await open1();const b0=await stt();
 await ev((c)=>{const A=window.EQADM,u=BLDSHARE.D.byId[c.id];A.assoc(u,c.key,c.name,c.eid,false)},c);
 await open1();const b1=await stt();
 ok('1b. configurateur : avant l\'association l\'option de « '+c.n+' » est verrouillée, après elle est disponible',b0.n>0&&b0.free<b0.n&&b1.free>b0.free,{b0,b1});
 await ev(()=>{S.lists=[];document.querySelectorAll('#bldm,.bib-ov,#bibp,#encov,.ov').forEach(e=>e.remove());BLDSTATE.cfg=null;tab='ctr';draw()});await wait(300)}

/* ---- 2. restrictions : incompatible, obligatoire, remplace, exclusif, conditionnel, quantités ---- */
const t2=await ev(()=>{const E=BIBLCK.eqe(),D=BLDSHARE.D,A=window.EQADM,out={};
 /* unité avec deux options d'ajout/remplacement donnant deux armes différentes sur une même figurine */
 let pick=null;for(const u of D.units){if(!u.wp||!(u.wp.opt||[]).length)continue;const M=E.model(u);if(!M||!M.usable||M.rules.length<2||M.adm)continue;const sz=A.sz(u);if(!sz||!E.counts(M,sz))continue;
  const ent=A.weapons(u);if(ent.length<4)continue;const byB=n=>ent.find(e=>lb(e.name)===lb(n));function lb(s){return BIBLCK.eqe&&CXDBG.raw.nk(String(s).replace(/s$/,''))}
  const f0=E.newFigs(M,sz);
  /* deux règles distinctes, applicables à la même figurine, qui peuvent se cumuler */
  for(let i=0;i<M.rules.length&&!pick;i++)for(let k=i+1;k<M.rules.length&&!pick;k++){const r1=M.rules[i],r2=M.rules[k];if(r1.add!==r2.add&&0)continue;const ty=r1.types.find(t=>r2.types.includes(t));if(ty==null)continue;
   const j=f0.findIndex(f=>f.t===ty);if(j<0)continue;
   for(let a1=0;a1<r1.alts.length&&!pick;a1++)for(let a2=0;a2<r2.alts.length&&!pick;a2++){const t=JSON.parse(JSON.stringify(f0));t[j].c[i]=[a1];t[j].c[k]=[a2];const v=E.validate(M,sz,t);if(v.errors.length)continue;
    const n1=r1.alts[a1][0].n,n2=r2.alts[a2][0].n,e1=ent.find(e=>E.itemTxt&&lbk(e.name)===lbk(n1)),e2=ent.find(e=>lbk(e.name)===lbk(n2));function lbk(s){return CXDBG.raw.nk(String(s).replace(/^➤\s*/,'').replace(/s$/,''))}
    if(e1&&e2&&e1.id!==e2.id)pick={u,id:u.id,M,sz,j,i,k,a1,a2,e1,e2,n1,n2}}}
  if(pick)break}
 if(!pick)return null;const u=pick.u;out.unit=u.n;out.e1=pick.e1.name;out.e2=pick.e2.name;
 const cfg=(M,ca)=>{const f=E.newFigs(M,pick.sz);f[pick.j].c[pick.i]=[pick.a1];f[pick.j].c[pick.k]=[pick.a2];return f};
 const vErr=()=>{const M=E.model(u);return E.validate(M,pick.sz,cfg(M)).errors};
 out.base=vErr().length;
 /* A. incompatible */
 let m=A.saveRel(u,{t:'inc',a:[pick.e1.id],b:[pick.e2.id]});out.incSave=m;const eInc=vErr();out.inc=eInc.length&&/ne peut pas être pris avec/.test(eInc[0].msg)&&eInc[0].adm?1:0;
 /* l'option devient indisponible dans le configurateur */
 {const M=E.model(u),f=E.newFigs(M,pick.sz);f[pick.j].c[pick.i]=[pick.a1];const op=E.options(M,pick.sz,f,pick.j).find(o=>o.rule.id===pick.k);out.incOpt=op&&op.alts[pick.a2]&&!op.alts[pick.a2].ok&&/ne peut pas être pris avec/.test(op.alts[pick.a2].why)}
 /* validateur de légalité d'une liste */
 {const L={id:'lt',name:'T',units:[{ref:'x',name:u.n,size:pick.sz,pts:0,cfg:{lib:u.id,size:pick.sz,figs:cfg(E.model(u)),wq:{},wn:{},wg:{}},subs:[]}],bld:{dets:[],limit:2000},total:0};const rr=BIBLCK.run(L);out.val=JSON.stringify(rr).includes('Restriction ajoutée dans L')||JSON.stringify(rr).includes('ne peut pas être pris avec')}
 const dInc=A.data(u).rel[0].id;A.delRel(u,dInc);out.incDel=vErr().length===out.base;
 /* B. obligatoirement avec : e1 exige un 3e équipement absent */
 const other=A.weapons(u).find(e=>e.id!==pick.e1.id&&e.id!==pick.e2.id);
 A.saveRel(u,{t:'req',a:[pick.e1.id],b:[other.id]});const eReq=vErr();out.req=eReq.length&&/nécessite/.test(eReq[0].msg)?1:0;A.delRel(u,A.data(u).rel[0].id);
 /* C. remplace : e2 remplace e1 → e1 disparaît de l'équipement */
 A.saveRel(u,{t:'rep',a:[pick.e2.id],b:[pick.e1.id]});{const M=E.model(u),v=E.validate(M,pick.sz,cfg(M));const items=v.final[pick.j].map(x=>CXDBG.raw.nk(x.n));out.rep=!items.some(n=>n.replace(/s$/,'')===CXDBG.raw.nk(pick.e1.name).replace(/s$/,''))&&items.length>0&&v.errors.length===0}A.delRel(u,A.data(u).rel[0].id);
 /* D. choix exclusif : e1 et e2 ne se prennent pas ensemble */
 A.saveRel(u,{t:'exc',a:[pick.e1.id],b:[pick.e2.id,other.id]});{const e=vErr();out.exc=e.length&&/Choix exclusif/.test(e[0].msg)?1:0}A.delRel(u,A.data(u).rel[0].id);
 /* E. conditionnel : e1 seulement si la figurine porte l'équipement « other » */
 A.saveRel(u,{t:'cnd',a:[pick.e1.id],conds:[{t:'w',has:true,w:other.id}]});{const e=vErr();out.cnd=e.length&&/n'est possible que si la figurine porte/.test(e[0].msg)?1:0}A.delRel(u,A.data(u).rel[0].id);
 A.saveRel(u,{t:'cnd',a:[pick.e1.id],conds:[{t:'size',op:'>=',n:pick.sz+5}]});{const e=vErr();out.cndSize=e.length&&/compte au moins/.test(e[0].msg)?1:0}A.delRel(u,A.data(u).rel[0].id);
 /* F. quantités */
 A.saveRel(u,{t:'qty',a:[pick.e1.id],max:0});{const e=vErr();out.qtyMax=e.length&&/maximum 0/.test(e[0].msg)?1:0}A.delRel(u,A.data(u).rel[0].id);
 A.saveRel(u,{t:'qty',a:[pick.e1.id],min:pick.sz+3});{const e=vErr();out.qtyMin=e.length&&/minimum/.test(e[0].msg)?1:0}A.delRel(u,A.data(u).rel[0].id);
 /* modifier / supprimer indépendamment */
 A.saveRel(u,{t:'inc',a:[pick.e1.id],b:[pick.e2.id]});A.saveRel(u,{t:'qty',a:[pick.e1.id],max:5});const ids=A.data(u).rel.map(r=>r.id);
 A.saveRel(u,{id:ids[1],t:'qty',a:[pick.e1.id],max:7});out.edit=A.data(u).rel.find(r=>r.id===ids[1]).max===7&&A.data(u).rel.length===2;A.delRel(u,ids[0]);out.delOne=A.data(u).rel.length===1&&A.data(u).rel[0].id===ids[1];
 /* contradictions et doublons refusés */
 out.dupRefused=!!A.saveRel(u,{t:'qty',a:[pick.e1.id],max:7});
 A.saveRel(u,{t:'req',a:[pick.e1.id],b:[pick.e2.id]});A.saveRel(u,{t:'inc',a:[pick.e1.id],b:[pick.e2.id]});out.contra=A.problems(A.data(u),A.weapons(u)).some(x=>x.k==='contra');
 out.sameBoth=!!A.saveRel(u,{t:'inc',a:[pick.e1.id],b:[pick.e1.id]});out.noB=!!A.saveRel(u,{t:'inc',a:[pick.e1.id],b:[]});
 /* historique : annulation de toutes ces modifications */
 const H=A.hist().filter(h=>h.ref&&h.ref.eq&&!h.undone);out.hist=H.length;out.histShape=!!(H[0]&&H[0].before!==undefined&&H[0].after!==undefined&&H[0].at&&H[0].ref.unit);
 let n=0;H.forEach(h=>{if(A.undo(h.id))n++});out.undone=n;const d2=A.data(u);out.afterUndo=!d2||(!(d2.rel||[]).length&&!Object.keys(d2.assoc||{}).length);
 out.errAfterUndo=vErr().length===out.base;
 return out});
if(!t2)console.log('⚠ aucun cas de test de restriction trouvé');
else{console.log('   unité de test : '+t2.unit+' · « '+t2.e1+' » / « '+t2.e2+' »');
 ok('2A. incompatible : combinaison refusée, option indisponible dans le configurateur, signalée par le validateur',t2.incSave===''&&t2.inc&&t2.incOpt&&t2.val&&t2.incDel,t2);
 ok('2B. obligatoirement avec',t2.req===1,t2);
 ok('2C. remplace : l\'arme remplacée disparaît, rien ne s\'ajoute',!!t2.rep,t2);
 ok('2D. choix exclusif',t2.exc===1,t2);
 ok('2E. conditionnel (équipement porté, effectif)',t2.cnd===1&&t2.cndSize===1,t2);
 ok('2F. quantités minimale / maximale',t2.qtyMax===1&&t2.qtyMin===1,t2);
 ok('2G. chaque restriction modifiable et supprimable indépendamment ; doublons et erreurs refusés',!!t2.edit&&!!t2.delOne&&t2.dupRefused&&t2.sameBoth&&t2.noB,t2);
 ok('2H. relations contradictoires détectées',!!t2.contra,t2);
 ok('2I. historique : valeur précédente, nouvelle valeur, fiche, date ; tout est annulable',t2.hist>5&&t2.histShape&&t2.undone===t2.hist&&t2.afterUndo&&t2.errAfterUndo,t2)}

/* ---- 2J. configurateur d'armée (interface réelle) : la combinaison devient impossible, puis possible à nouveau ---- */
const t7=await ev(()=>{const E=BIBLCK.eqe(),D=BLDSHARE.D,A=window.EQADM;
 for(const u of D.units){if(!u.wp||!(u.wp.opt||[]).length)continue;const M=E.model(u);if(!M||!M.usable||M.rules.length<2||M.adm)continue;const sz=A.sz(u);if(!sz||!E.counts(M,sz))continue;const ent=A.weapons(u);if(ent.length<4)continue;
  const f0=E.newFigs(M,sz),lbk=s=>CXDBG.raw.nk(String(s).replace(/^➤\s*/,'').replace(/s$/,''));
  const j=0;for(let i=0;i<M.rules.length;i++)for(let k=i+1;k<M.rules.length;k++){const r1=M.rules[i],r2=M.rules[k];if(!r1.types.includes(f0[j].t)||!r2.types.includes(f0[j].t))continue;
   for(let a1=0;a1<r1.alts.length;a1++)for(let a2=0;a2<r2.alts.length;a2++){const t=JSON.parse(JSON.stringify(f0));t[j].c[i]=[a1];t[j].c[k]=[a2];if(E.validate(M,sz,t).errors.length)continue;
    const e1=ent.find(e=>lbk(e.name)===lbk(r1.alts[a1][0].n)),e2=ent.find(e=>lbk(e.name)===lbk(r2.alts[a2][0].n));if(e1&&e2&&e1.id!==e2.id)return{id:u.id,n:u.n,fac:u._c,sz,i,k,a1,a2,e1:e1.id,e2:e2.id,n1:e1.name,n2:e2.name}}}}
 return null});
if(!t7)console.log('⚠ pas de cas pour le test du configurateur');
else{
 const open7=async()=>{await ev(async(c)=>{S.lists=[];document.querySelectorAll('.ov,.bib-ov,#encov,#bibp').forEach(e=>e.remove());await BLDSHARE.importShared({name:'Z',fac:c.fac,fmt:'',limit:5000,dets:[],units:[{lib:c.id,size:c.sz,ch:[],qs:[],ex:{},subs:[]}],miss:0});BLDSTATE.scr='edit';BLDSTATE.step='3';tab='bld';draw()},t7);await wait(400);
  await ev(()=>document.querySelector('[data-bld="edit"]').click());await wait(500);await ev(()=>document.querySelector('[data-bld="fig"]').click());await wait(500)};
 const st=async()=>ev((c)=>{const q=(r,a)=>document.querySelector('[data-bld="figo"][data-r="'+r+'"][data-a="'+a+'"]');const b1=q(c.i,c.a1),b2=q(c.k,c.a2);return{b1:!!b1&&!b1.disabled,b2:!!b2&&!b2.disabled,why:b2&&b2.closest('.bld-fcw')?(b2.closest('.bld-fcw').querySelector('.bld-why')||{}).textContent||'':''}},t7);
 await ev(async(c)=>{const A=window.EQADM,u=BLDSHARE.D.byId[c.id];A.saveRel(u,{t:'inc',a:[c.e1],b:[c.e2]})},t7);
 await open7();await ev((c)=>{const b=document.querySelector('[data-bld="figo"][data-r="'+c.i+'"][data-a="'+c.a1+'"]');b&&b.click()},t7);await wait(400);
 const s1=await st();
 ok('2J. configurateur : après avoir choisi « '+t7.n1+' », « '+t7.n2+' » est grisée avec la raison (unité : '+t7.n+')',s1.b2===false&&/ne peut pas être pris avec/.test(s1.why),s1);
 await ev(async(c)=>{const A=window.EQADM,u=BLDSHARE.D.byId[c.id];A.delRel(u,A.data(u).rel[0].id)},t7);
 await open7();await ev((c)=>{const b=document.querySelector('[data-bld="figo"][data-r="'+c.i+'"][data-a="'+c.a1+'"]');b&&b.click()},t7);await wait(400);
 const s2=await st();
 ok('   la restriction supprimée, le configurateur autorise de nouveau la combinaison (aucune autre correction nécessaire)',s2.b2===true,s2);
 await ev(()=>{S.lists=[];document.querySelectorAll('#bldm,.bib-ov,#bibp,#encov,.ov').forEach(e=>e.remove());BLDSTATE.cfg=null;tab='ctr';draw()});await wait(300)}
/* ---- 3. fiches identiques : les corrections valent pour tous les jumeaux ---- */
const t3=await ev(()=>{const E=BIBLCK.eqe(),D=BLDSHARE.D,A=window.EQADM;let pick=null;
 for(const u of D.units){if(!u.wp||!(u.wp.opt||[]).length)continue;const tw=A.twins(u);if(!tw.length)continue;const M=E.model(u);if(!M||!M.usable)continue;const ent=A.weapons(u);if(ent.length<2)continue;const e1=ent[0],e2=ent[1];if(!A.weapons(tw[0]).some(x=>x.id===e1.id)||!A.weapons(tw[0]).some(x=>x.id===e2.id))continue;pick={u,tw:tw[0],e1,e2};break}
 if(!pick)return null;A.saveRel(pick.u,{t:'inc',a:[pick.e1.id],b:[pick.e2.id]});const M=E.model(pick.tw);const seen=!!(M.adm&&M.adm.rel.length===1);A.delRel(pick.u,A.data(pick.u).rel[0].id);const gone=!(E.model(pick.tw).adm&&E.model(pick.tw).adm.rel.length);
 return{u:pick.u.n,fac:pick.u._c,twin:pick.tw.n,facT:pick.tw._c,seen,gone}});
if(t3)ok('3. fiches identiques ('+t3.u+' ['+t3.fac+'] = '+t3.twin+' ['+t3.facT+']) : la correction est visible sur toutes',t3.seen&&t3.gone,t3);else console.log('⚠ pas de jumeaux testables');

/* ---- 4. interface : Administratum → Recherche → fiche → Options d'équipement ---- */
await ev(()=>{tab='ctr';draw()});await wait(300);
await p.click('[data-cx=tab][data-k=s]');await wait(150);
await p.fill('[data-cx-q=main]','Baneblade');await wait(300);
await p.click('#cxres [data-cx=open]');await wait(400);
const ui1=await ev(()=>({drawer:!!document.querySelector('#cxed details[data-cxo=eq]'),btn:/Répondre aux questions|Voir les options d'équipement/.test(document.getElementById('cxed').textContent)}));
ok('4a. la fiche de l\'unité contient la rubrique « Options d\'équipement »',ui1.drawer&&ui1.btn,ui1);
await p.click('#cxed details[data-cxo=eq] summary');await wait(200);
await p.click('[data-cx=eqopen]');await wait(400);
const ui2=await ev(()=>{const t=document.getElementById('cxed');return{sections:['Armes','Restrictions','Équipements','Ce que HAMMER a compris','Réglages avancés','Armes de la fiche'].every(s=>t.textContent.includes(s)),noFiche:!t.querySelector('.cxpv .cxst')&&!/ pts/.test(t.textContent.replace(/Restriction|Descriptions/g,'')),actions:/Oui, c'est cette arme|La relier à une arme existante|Tout est clair|Laisser/.test(t.textContent)||!!t.querySelector('.eqchip'),nav:!!t.querySelector('[data-cx=eqstep][data-n=next]'),ov:document.documentElement.scrollWidth>innerWidth+2}});
await p.click('.eqstp[data-n="2"]');await wait(250);
const ui2b=await ev(()=>({addRel:/ajouter une restriction/i.test(document.getElementById('cxed').textContent)}));
await p.click('.eqstp[data-n="3"]');await wait(250);
const ui2c=await ev(()=>({save:/Terminé/.test(document.getElementById('cxed').textContent),addEq:/Créer la fiche d'un équipement/.test(document.getElementById('cxed').textContent)}));
Object.assign(ui2,ui2b,ui2c);
ok('4b. écran en trois étapes (armes, restrictions, équipements), « Suivant », ce que HAMMER a compris, réglages avancés — sans figurines ni points ; ajout de restriction (étape 2), création de fiche d\'équipement et « Terminé » (étape 3) ; pas de débordement',ui2.sections&&ui2.noFiche&&ui2.actions&&ui2.nav&&ui2.addRel&&ui2.addEq&&ui2.save&&!ui2.ov,ui2);
/* répondre à une question depuis l'écran : un nom non reconnu devient « associé » */
await p.click('.eqstp[data-n="1"]');await wait(250);
await ev(()=>{document.querySelectorAll('#cxed details[data-eqd]').forEach(d=>{d.open=true})});
const nm=await ev(()=>{const c=document.querySelector('#cxed .eqq.maybe, #cxed .eqq.none');return c?{name:c.querySelector('.eqh b').textContent.replace(/[«»]/g,'').trim(),key:(c.querySelector('[data-k]')||{dataset:{}}).dataset.k,quick:!!c.querySelector('[data-cx=eqas]')}:null});
if(nm){if(nm.quick)await p.click('#cxed .eqq [data-cx=eqas] >> nth=0');else{await p.click('#cxed .eqq [data-cx=eqpick] >> nth=0');await wait(300);await p.click('#cxed .eqpick [data-cx=eqas] >> nth=0')}await wait(400);
 const ui3=await ev(k=>{const A=window.EQADM,u=BLDSHARE.D.byId[CXDBG.raw.CXS.ed.ref.id],x=A.analyse(u).names.find(z=>z.key===k);return{st:x&&x.st,msg:/C'est noté/.test(document.getElementById('cxed').textContent)}},nm.key);
 ok('4c. répondre à la question depuis l\'écran : le nom passe à « associé » (« '+nm.name+' ») et le message « C\'est noté » s\'affiche',ui3.st==='assoc'&&ui3.msg,ui3)}
else console.log('⚠ aucune question de nom dans cette fiche');
/* ajouter une restriction depuis l'interface */
await p.click('.eqstp[data-n="2"]');await wait(250);await p.click('.cxbt > [data-cx=eqrnew]:not([data-o])');await wait(300);
const ents=await ev(()=>[...document.querySelectorAll('#eqf select[data-cxf=a] option')].map(o=>o.value).filter(Boolean));
await ev((v)=>{const s=document.querySelector('#eqf select[data-cxf=a]');s.value=v[0];},ents);
await ev((v)=>{const c=[...document.querySelectorAll('#eqf [data-cxf^="b:"]')].find(x=>x.dataset.cxf!=='b:'+v[0]);if(c)c.checked=true},ents);
await p.click('[data-cx=eqfsave]');await wait(400);
const ui4=await ev(()=>({rel:[...document.querySelectorAll('#cxed .eqr')].map(x=>x.textContent).join(' | ').slice(0,200),n:document.querySelectorAll('#cxed .eqr').length}));
ok('4d. restriction ajoutée depuis l\'écran (incompatible) puis listée avec Modifier / Supprimer',ui4.n>=1&&/ne peut pas être portée avec/.test(ui4.rel),ui4);
await p.click('[data-cx=eqredit] >> nth=0');await wait(300);
const ui5=await ev(()=>!!document.querySelector('#eqf')&&/Modifier la règle/.test(document.getElementById('eqf').textContent));
await p.click('[data-cx=eqfcancel]');await wait(200);
ok('4e. modifier une restriction rouvre le formulaire prérempli',ui5);
await p.click('[data-cx=eqrdel] >> nth=0');await wait(400);
const ui6=await ev(()=>document.querySelectorAll('#cxed .eqr').length);
ok('4f. supprimer une restriction',ui6===0,ui6);
/* retour à la recherche : une autre unité */
await p.click('.eqstp[data-n="3"]');await wait(250);await p.click('[data-cx=eqsave]');await wait(200);await ev(()=>document.querySelectorAll('.cxwin[open]').forEach(d=>d.open=false));await wait(200);await p.click('[data-cx=close]');await wait(200);
await p.fill('[data-cx-q=main]','Boyz');await wait(300);await p.click('#cxres [data-cx=open]');await wait(400);
const ui7=await ev(()=>!!document.querySelector('#cxed details[data-cxo=eq]'));
ok('4g. retour à la recherche puis autre unité : même outil disponible',ui7);

/* ---- 4h. alertes de L'Administratum : fiches dont les options ne sont pas reconnues ---- */
await p.click('[data-cx=eqsave]').catch(()=>{});await p.click('[data-cx=close]').catch(()=>{});await wait(200);
const iss=await ev(()=>{const t0=performance.now();CXDBG.raw.cxIssues();const ms=Math.round(performance.now()-t0);const l=CXDBG.raw.cxIssues().filter(i=>i.cat==='equip');return{ms,n:l.length,first:l[0]&&{id:l[0].id,name:l[0].name,title:l[0].title,ref:l[0].ref}}});
ok('4h. une catégorie « Options d\'équipement : questions » liste les fiches à corriger ('+iss.n+' lignes, '+iss.ms+' ms)',iss.n>20&&!!iss.first&&iss.first.ref.eq===1,iss);
await p.click('[data-cx=tab][data-k=v]');await wait(200);await ev(()=>{CXDBG.raw.CXS.od.equip=true;draw()});await wait(200);
await ev(()=>{const b=document.querySelector('details[data-cxod=equip] [data-cx=fix]');b&&b.click()});await wait(400);
const fx=await ev(()=>({t:(document.querySelector('#cxed b')||{}).textContent||'',eq:!!document.querySelector('#cxed .eqsec')}));
ok('   « Corriger la fiche » ouvre directement le mode correction des options d\'équipement',/Options d'équipement :/.test(fx.t)&&fx.eq,fx);
await p.click('[data-cx=close]');await wait(200);
/* ---- 4i. contrôle par totaux (liste importée sans équipement figurine par figurine) ---- */
const tot=await ev(()=>{const D=BLDSHARE.D,A=window.EQADM;let u=D.units.find(x=>x.n==='Intercessor Squad');const ent=A.weapons(u);const bp=ent[0];A.saveRel(u,{t:'qty',a:[bp.id],max:1});
 const L={id:'lt2',name:'T2',units:[{ref:'r',name:u.n,size:5,pts:0,cfg:{lib:u.id,size:5,wq:{[bp.ws[0].n.replace(/^➤\s*/,'')]:3},wn:{},wg:{}},equip:'',subs:[]}],bld:{dets:[],limit:2000},total:0};
 const rr=JSON.stringify(BIBLCK.run(L));const hit=/maximum 1 dans l/.test(rr);A.delRel(u,A.data(u).rel[0].id);const rr2=JSON.stringify(BIBLCK.run(L));return{hit,after:/maximum 1 dans l/.test(rr2),name:bp.name}});
ok('4i. validateur par totaux : une quantité maximale est contrôlée aussi pour une liste sans équipement figurine par figurine ('+tot.name+')',tot.hit&&!tot.after,tot);
/* ---- 4j. arme supprimée de la fiche : la restriction est signalée, jamais appliquée à l'aveugle ---- */
const dg=await ev(()=>{const D=BLDSHARE.D,A=window.EQADM,E=BIBLCK.eqe();const u=D.units.find(x=>x.n==='Intercessor Squad');const ent=A.weapons(u);A.saveRel(u,{t:'inc',a:[ent[0].id],b:[ent[1].id]});
 const cx=CXDBG.raw.cx();const d=A.data(u);d.rel[0].b=['e|arme disparue'];CXDBG.raw.sv();E.reset();const M=E.model(u);const pr=A.problems(d,A.weapons(u));const out={dangling:pr.some(x=>x.k==='dangling'),skipped:!(M.adm&&M.adm.rel.length)};d.rel=[];E.reset();return out});
ok('4j. restriction visant une arme absente de la fiche : signalée et ignorée par le moteur',dg.dangling&&dg.skipped,dg);
/* ---- 5. sélection d'un nom dans le texte (mots touchés) et nom écrit à la main ---- */
await p.click('[data-cx=tab][data-k=s]');await wait(150);await p.fill('[data-cx-q=main]','Boyz');await wait(300);await p.click('#cxres [data-cx=open]');await wait(400);
await ev(()=>{const d=document.querySelector('#cxed details[data-cxo=eq]');if(d&&!d.open)d.open=true});await wait(150);await p.click('[data-cx=eqopen]');await wait(300);
await ev(()=>{document.querySelectorAll('#cxed details[data-eqd]').forEach(d=>{d.open=true})});await wait(150);
await p.click('[data-cx=eqwo] >> nth=0');await wait(300);
const nw=await ev(()=>document.querySelectorAll('#cxed .eqw').length);
await p.click('#cxed .eqw >> nth=3');await wait(100);await p.click('#cxed .eqw >> nth=4');await wait(150);
const frag=await ev(()=>{const b=document.querySelector('#cxed .eqgd b');return b?b.textContent:''});
ok('5. sélection d\'un nom dans le texte (mot de début, mot de fin) : '+frag,nw>5&&/«/.test(frag),{nw,frag});
const bad=await ev(()=>{const u=BLDSHARE.D.units.find(x=>x.n==='Boyz');return window.EQADM.addName(u,'mot qui nest pas dans le texte',0)});
ok('   un nom absent du texte est refusé',!!bad,bad);

/* ---- 6. conservation après fermeture / réouverture ---- */
const saved=await ev(()=>{const A=window.EQADM,u=BLDSHARE.D.units.find(x=>x.n==='Boyz'),ent=A.weapons(u);A.saveRel(u,{t:'qty',a:[ent[0].id],max:3});CXDBG.raw.sv();return{gid:A.gid(u),n:A.data(u).rel.length}});
await p.reload();await wait(3500);await ev(async()=>{await BIB.init()});
const re=await ev(()=>{const A=window.EQADM,u=BLDSHARE.D.units.find(x=>x.n==='Boyz');const d=A.data(u);const M=BIBLCK.eqe().model(u);return{n:d&&d.rel.length,adm:!!(M&&M.adm&&M.adm.rel.length)}});
ok('6. corrections conservées après fermeture et réouverture, et lues par le moteur',re.n===saved.n&&re.adm,re);
await b.close()})()
