/* TEST H — conservation et robustesse : sauvegarde automatique avant chaque modification d'effets, restauration (l'état actuel est lui-même sauvegardé), export, import par fusion
   (rien n'est remplacé), et un enregistrement corrompu ne bloque jamais le configurateur ni la sélection d'équipement. Écrans réels. */
const H=require('./fxh.js');
(async()=>{const t=await H.start(process.argv[2]);
const V=await H.unit(t,'Vanguard Veteran Squad with Jump Packs','space-marines'),O=await H.unit(t,'Ogryn Bodyguard','astra-militarum');
console.log('TEST H — sauvegardes, export / import, robustesse');
const dg0=await H.dataDigest(t);
/* H1. aucune donnée d'effets au départ : rien n'est migré, rien n'est créé tout seul */
const h0=await t.ev(()=>({fx:Object.keys(CXDBG.raw.cx().fx||{}).length,bak:(CXDBG.raw.cx().eqbak||[]).length}));
t.ok('H1. au départ : aucun enregistrement d\'effet (pas de migration automatique) ; la simple lecture d\'une fiche n\'en crée jamais',h0.fx===0,h0);
await H.fxOpen(t,V.id);await H.fxAct(t,'eqfxed','Combat Shield');await H.fxSet(t,'v',4);await H.fxClickCx(t,'eqfxsv');
const h1=await t.ev(()=>{const c=CXDBG.raw.cx();return{bak:(c.eqbak||[]).length,fx:Object.keys(c.fx||{}).length}});
t.ok('H2. première modification : l\'état d\'origine est vide (aucune correction), il n\'y a donc rien à sauvegarder ; l\'effet est enregistré',h1.bak===0&&h1.fx===1,h1);
/* seconde modification sur une autre fiche : une sauvegarde est faite AVANT, elle contient la première fiche d'effets */
await H.fxOpen(t,O.id);await H.fxAct(t,'eqfxsup','brute shield');
const h2=await t.ev(()=>{const c=CXDBG.raw.cx(),b=c.eqbak||[];return{n:b.length,reason:b[0]&&b[0].reason,fxInBackup:b[0]&&Object.keys(b[0].fx||{}).length,keep:b[0]&&b[0].keep,fx:Object.keys(c.fx||{}).length}});
t.ok('H2b. seconde modification : une sauvegarde est faite AVANT (elle contient la première fiche d\'effets), conservée en permanence (la première n\'est jamais effacée)',h2.n===1&&/avant modification des effets/.test(h2.reason)&&h2.fxInBackup===1&&h2.keep===true&&h2.fx===2,h2);
const ex=await t.ev(()=>JSON.parse(window.EQADM.exportData()));
t.ok('H3. l\'export contient les décisions d\'effets (2 fiches) avec leur structure (équipement, aptitude et empreinte du texte, effet, condition, auteur)',ex.type==='corrections-equipement'&&ex.fx&&Object.keys(ex.fx).length===2&&Object.values(ex.fx).every(f=>f.v===1&&Object.values(f.d).every(r=>r.eq&&r.ab&&r.ab.h&&r.a&&('cond' in r)&&r.by&&r.st)),Object.keys(ex.fx||{}));
/* H4. restauration : l'état de la sauvegarde revient (1 fiche d'effets, valeur 4+), l'état actuel est sauvegardé avant */
const h4=await t.ev(()=>{const c=CXDBG.raw.cx(),b=c.eqbak,first=b[b.length-1],n0=b.length,m=window.EQADM.restore(first.id);const c2=CXDBG.raw.cx();return{m,fx:Object.keys(c2.fx||{}),nb:(c2.eqbak||[]).length,n0,newest:(c2.eqbak||[])[0]&&c2.eqbak[0].reason,newestFx:(c2.eqbak||[])[0]&&Object.keys(c2.eqbak[0].fx||{}).length}});
t.ok('H4. restauration de la sauvegarde : l\'état d\'avant la seconde modification revient (une seule fiche d\'effets) ; l\'état précédent (2 fiches) est lui-même sauvegardé avant : restaurer ne détruit rien',!h4.m&&h4.fx.length===1&&h4.fx[0]===V.id&&h4.nb>h4.n0&&/avant restauration/.test(h4.newest)&&h4.newestFx===2,h4);
const eff=await t.ev(id=>window.FXE.resolve(BLDSHARE.D.byId[id]).cands.map(c=>c.st+':'+window.FXE.label(c.a)).join(),V.id);
t.ok('H4b. après restauration, la décision de la fiche (Combat Shield corrigé à 4+) est de nouveau en vigueur et la fiche Ogryn est revenue à la détection automatique',eff==='ok:Sauvegarde invulnérable 4+'&&(await t.ev(id=>window.FXE.resolve(BLDSHARE.D.byId[id]).cands.every(c=>c.st==='auto'),O.id)),eff);
/* H5. import par fusion : rien n'est remplacé ; nouveau = ajouté ; identique = ignoré ; différent = conflit (l'existant est gardé) */
const h5=await t.ev(exportTxt=>{const A=window.EQADM,r1=A.importData(exportTxt);const c=CXDBG.raw.cx();return{r1:{addedFx:r1.addedFx,same:r1.same,conf:r1.conflicts,err:r1.err},fx:Object.keys(c.fx||{}).length}},JSON.stringify(ex));
t.ok('H5. import du fichier exporté : la fiche absente (Ogryn) est ajoutée, la fiche identique (Vanguard) est ignorée, aucun conflit',h5.r1.addedFx===1&&h5.r1.same===1&&h5.r1.conf===0&&h5.fx===2&&!h5.r1.err,h5);
const h5b=await t.ev(exportTxt=>{const A=window.EQADM,r=A.importData(exportTxt);return{addedFx:r.addedFx,same:r.same,conf:r.conflicts}},JSON.stringify(ex));
t.ok('H5b. même import une seconde fois : rien n\'est ajouté, rien n\'est écrasé (fiches identiques)',h5b.addedFx===0&&h5b.conf===0,h5b);
/* même fiche, décision différente dans le fichier importé : l'existant est conservé et le conflit signalé */
const h5c=await t.ev(([exportTxt,id])=>{const o=JSON.parse(exportTxt),k=Object.keys(o.fx[id].d)[0];o.fx[id].d[k].a.v=3;const before=JSON.stringify(CXDBG.raw.cx().fx[id]);const r=window.EQADM.importData(JSON.stringify(o));return{addedFx:r.addedFx,conf:r.conflicts,kept:JSON.stringify(CXDBG.raw.cx().fx[id])===before}},[JSON.stringify(ex),V.id]);
t.ok('H5c. même fiche mais décision différente dans le fichier : conflit signalé, la décision locale est conservée (rien n\'est remplacé)',h5c.conf>=1&&h5c.kept,h5c);
/* H6. robustesse : un enregistrement corrompu ne bloque ni le configurateur ni la sélection */
await t.ev(id=>{const c=CXDBG.raw.cx();c.fx=c.fx||{};c.fx[id]={v:1,d:{broken:null,junk:"x",partial:{id:"partial",st:"ok"},weird:{id:"weird",st:"ok",a:{k:"stat",s:"ZZ",op:"add",v:"abc"},eq:null,ab:null}}};window.EQADM.backup&&0;try{window.FXE.changed()}catch(_){}},V.id);
await H.openFig(t,V,0,'edit');
const s0=await H.fig(t),sh=await H.alt(t,'combat shield|bouclier de combat');
t.ok('H6. enregistrements d\'effets corrompus (null, texte, champs absents) : la fiche de la figurine s\'affiche normalement et le bouclier reste sélectionnable',s0.head&&sh&&sh.ok&&/12"/.test((s0.cells['Mvt']||{}).v),{head:s0.head,sh});
await H.pick(t,sh.r,sh.a);
const s1=await H.fig(t);
t.ok('H6b. la sélection fonctionne malgré des données d\'effets illisibles (équipement ajouté, aucune exception)',s1.carry.some(c=>/bouclier de combat/i.test(c.n)),s1.carry.map(c=>c.n));
await H.fxOpen(t,V.id);
const sec=await H.fxSection(t);
t.ok('H6c. l\'Administratum s\'ouvre aussi (section d\'effets lisible, pas de plantage)',/Détection des effets d'équipement/.test(sec),sec.slice(0,120));
const dg1=await H.dataDigest(t),dd=H.diff(dg0,dg1);
t.ok('H7. aucune donnée de fiche modifiée par toutes ces opérations',dd.length===0,dd.slice(0,5));
await t.end()})();
