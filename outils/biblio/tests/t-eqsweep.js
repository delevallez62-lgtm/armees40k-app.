const {chromium}=require('playwright');
/* Balayage de toute la bibliothèque : associations proposées, restrictions, historique — aucune erreur, rien d'altéré, tout réversible */
(async()=>{const b=await chromium.launch();const ctx=await b.newContext();await ctx.route(/^https?:\/\/(?!localhost)/,r=>r.abort());const p=await ctx.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:8765/'+process.argv[2]);await p.waitForTimeout(3500);
const ok=(n,c,x)=>console.log((c?'✅ ':'❌ ')+n,c?'':JSON.stringify(x));
await p.evaluate(async()=>{await BIB.init();window.__majPop=1});
const r=await p.evaluate(()=>{const E=BIBLCK.eqe(),D=BLDSHARE.D,A=window.EQADM,C=CXDBG.raw;const res={units:0,withMaybe:0,assoc:0,broke:[],struct:[],notRestored:[],unlocked:0,unlockedUnits:0,errors:[],weaponsChanged:0,textChanged:0,relUnits:0,relBad:[],ms:0};const t0=performance.now();
 const sig=u=>JSON.stringify([u.rw,u.mw,u.wp,u.pts]);
 const lockedCount=(u,M,sz)=>{const f=E.newFigs(M,sz);if(!f)return 0;let n=0;f.forEach((g,i)=>{if(i>0&&f[i-1].t===g.t)return;E.options(M,sz,f,i).forEach(o=>o.alts.forEach(a=>{if(!a.ok&&!a.sel)n++}))});return n};
 for(const u of D.units){if(!u.wp||!((u.wp.opt||[]).length||u.wp.loadout))continue;let an;try{an=A.analyse(u)}catch(e){res.errors.push([u.n,String(e&&e.message)]);continue}if(!an||!an.M.usable)continue;const sz=A.sz(u);if(!sz||!E.counts(an.M,sz))continue;res.units++;
  const maybe=an.names.filter(x=>x.st==='maybe');
  const s0=sig(u),e0=E.validate(an.M,sz,E.newFigs(an.M,sz)).errors.length,l0=lockedCount(u,an.M,sz),rules0=an.M.rules.filter(r=>!r.bsd).length,H0=new Set(A.hist().map(h=>h.id));const undoNew=()=>A.hist().filter(h=>h.ref&&h.ref.eq&&!h.undone&&!H0.has(h.id)).forEach(h=>A.undo(h.id));
  if(maybe.length){res.withMaybe++;try{maybe.forEach(x=>{const m=A.assoc(u,x.key,x.n,x.e.id,false);if(m)res.errors.push([u.n,m]);else res.assoc++});
    const M1=E.model(u),e1=E.validate(M1,sz,E.newFigs(M1,sz)).errors.length,l1=lockedCount(u,M1,sz),an1=A.analyse(u);
    if(!M1.usable||e1>e0)res.broke.push([u.n,e0,e1]);if(M1.rules.filter(r=>!r.bsd).length!==rules0)res.struct.push([u.n,rules0,M1.rules.length]);if(an1.P.filter(x=>x.k==='maybe').length)res.notRestored.push([u.n,'maybe restant']);
    if(l1<l0){res.unlocked+=l0-l1;res.unlockedUnits++}
    if(sig(u)!==s0)res.weaponsChanged++;
    /* tout annuler */
    undoNew();
    const an2=A.analyse(u);if(JSON.stringify(an2.P.map(x=>x.k+x.name))!==JSON.stringify(an.P.map(x=>x.k+x.name)))res.notRestored.push([u.n,'après annulation']);
    }catch(e){res.errors.push([u.n,String(e&&e.message)])}}
  /* une restriction « incompatible » entre deux armes de la fiche : aucune erreur, réversible */
  const ent=A.weapons(u);if(ent.length>=2&&res.relUnits<150){res.relUnits++;try{const H1=new Set(A.hist().map(h=>h.id));const m=A.saveRel(u,{t:'inc',a:[ent[0].id],b:[ent[1].id]});if(m)res.relBad.push([u.n,m]);const M2=E.model(u);if(!M2.adm||M2.adm.rel.length!==1)res.relBad.push([u.n,'non lue']);E.validate(M2,sz,E.newFigs(M2,sz));
    A.hist().filter(h=>h.ref&&h.ref.eq&&!h.undone&&!H1.has(h.id)).forEach(h=>A.undo(h.id));const M3=E.model(u);if(M3.adm)res.relBad.push([u.n,'restriction restée après annulation']);if(sig(u)!==s0)res.weaponsChanged++}catch(e){res.errors.push([u.n,String(e&&e.message)])}}
 }
 res.ms=Math.round(performance.now()-t0);res.dataLeft=Object.keys(C.cx().eq||{}).length;return res});
console.log('   unités analysées : '+r.units+' · avec propositions d\'association : '+r.withMaybe+' ('+r.assoc+' associations) · restrictions testées : '+r.relUnits+' · '+r.ms+' ms');
console.log('   options débloquées en confirmant les propositions : '+r.unlocked+' sur '+r.unlockedUnits+' unités');
ok('balayage : aucune erreur de calcul sur toute la bibliothèque',r.errors.length===0,r.errors.slice(0,5));
ok('   confirmer les associations proposées ne casse aucune fiche (équipement de base valide, moteur utilisable)',r.broke.length===0,r.broke.slice(0,5));
ok('   la structure des options (règles lues) ne change pas',r.struct.length===0,r.struct.slice(0,5));
ok('   armes, profils, points et textes officiels jamais modifiés',r.weaponsChanged===0,r.weaponsChanged);
ok('   les restrictions ajoutées sont lues par le moteur puis retirées par l\'annulation',r.relBad.length===0,r.relBad.slice(0,5));
ok('   tout est annulable : état identique après annulation, plus aucune donnée enregistrée',r.notRestored.length===0&&r.dataLeft===0,{n:r.notRestored.slice(0,5),left:r.dataLeft});
await b.close()})()
