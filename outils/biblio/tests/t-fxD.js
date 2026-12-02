/* TEST D — plusieurs équipements aux effets différents : cumul (effets de caractéristiques différentes), non-empilement (même effet), priorité (valeur fixée puis ajouts),
   incompatibilité (choix exclusifs du moteur d'options), conditions d'activation et natives conservées. Écrans réels ; effets ajoutés à la main dans l'Administratum. */
const H=require('./fxh.js');
(async()=>{const t=await H.start(process.argv[2]);
const O=await H.unit(t,'Ogryn Bodyguard','astra-militarum');
console.log('TEST D — '+O.n+' (bouclier de brute · slabshield · massue de Bullgryn)');
/* D1. détection : deux équipements, deux effets de nature différente ; native conservée (Feel No Pain 6+ lu dans le nom de l'aptitude) */
const d1=await t.ev(id=>{const u=BLDSHARE.D.byId[id],F=window.FXE,R=F.resolve(u);return{cands:R.cands.map(c=>c.eq.n+'→'+F.label(c.a)+'['+c.st+']').sort(),natives:R.natives.map(n=>n.k+':'+n.v)}},O.id);
t.ok('D1. deux équipements, deux effets reconnus : Brute Shield → sauvegarde invulnérable 4+, Slabshield → Points de vie 7 ; Feel No Pain 6+ reste natif',
 d1.cands.join('|').toLowerCase()==='brute shield→sauvegarde invulnérable 4+[auto]|slabshield→points de vie 7[auto]'&&d1.natives.join()==='fnp:6',d1);
/* D2. choix exclusifs : un seul des deux boucliers à la fois (même option) */
await H.openFig(t,O,0,'edit');
const s0=await H.fig(t);
t.ok('D2. état de base : Insensible à la douleur 6+ natif, aucune sauvegarde invulnérable, PV 6 du profil',s0.cells['Insens.']&&s0.cells['Insens.'].v==='6+'&&/natif/.test(s0.cells['Insens.'].small)&&!s0.cells['Inv.']&&s0.cells['PV'].v==='6',s0.cells);
await H.pick(t,1,0);
const s1=await H.fig(t);
t.ok('D2b. bouclier de brute : sauvegarde invulnérable 4+ (équipement) ET Insensible à la douleur 6+ (native) ; PV inchangés',s1.cells['Inv.']&&s1.cells['Inv.'].v==='4+'&&/équipement/.test(s1.cells['Inv.'].small)&&s1.cells['Insens.']&&s1.cells['Insens.'].v==='6+'&&s1.cells['PV'].v==='6'&&!/profil/.test(s1.cells['PV'].small),s1.cells);
await H.pick(t,1,1);
const s2=await H.fig(t),st2=await H.figState(t);
t.ok('D2c. slabshield choisi à la place : l\'effet du bouclier de brute disparaît, PV 7 (profil 6 conservé en mémoire), native conservée ; les deux boucliers ne sont jamais portés ensemble',
 !s2.cells['Inv.']&&s2.cells['PV'].v==='7'&&/profil 6/.test(s2.cells['PV'].small)&&s2.cells['Insens.']&&s2.cells['Insens.'].v==='6+'&&st2.o['1:1'].on&&!st2.o['1:0'].on,{cells:s2.cells,st:st2.o});
/* D3. effets ajoutés à la main sur un troisième équipement (massue de Bullgryn) : sauvegarde invulnérable 5+ ; Points de vie +1 */
await H.fxOpen(t,O.id);
await H.fxClickCx(t,'eqfxadd');
await H.fxSet(t,'eq','Bullgryn maul');await H.fxSet(t,'ab','Ogryn Bodyguard');await H.fxSet(t,'kk','inv');
await t.ev(()=>{const i=document.querySelector('#fxf [data-fxf="kk"]');i.dispatchEvent(new Event('change',{bubbles:true}))});await t.wait(300);
await H.fxSet(t,'eq','Bullgryn maul');await H.fxSet(t,'ab','Ogryn Bodyguard');await H.fxSet(t,'kk','inv');await H.fxSet(t,'v',5);
await H.fxClickCx(t,'eqfxnsv');
const c3=await H.fxCards(t);
t.ok('D3. effet ajouté à la main : Bullgryn maul → sauvegarde invulnérable 5+, état « Ajouté par toi », source = aptitude choisie',c3.some(c=>/Bullgryn maul/i.test(c.eq)&&/Sauvegarde invulnérable 5\+/.test(c.label)&&/Ajouté par toi/.test(c.st)),c3.map(c=>c.eq+' '+c.label+' '+c.st));
await H.fxClickCx(t,'eqfxadd');
await H.fxSet(t,'eq','Bullgryn maul');await H.fxSet(t,'ab','Ogryn Bodyguard');await H.fxSet(t,'kk','stat:PV');
await t.ev(()=>{const i=document.querySelector('#fxf [data-fxf="kk"]');i.dispatchEvent(new Event('change',{bubbles:true}))});await t.wait(300);
await H.fxSet(t,'eq','Bullgryn maul');await H.fxSet(t,'ab','Ogryn Bodyguard');await H.fxSet(t,'op','imp');await H.fxSet(t,'v',1);
await H.fxClickCx(t,'eqfxnsv');
const c3b=await H.fxCards(t);
t.ok('D3b. second effet ajouté : Bullgryn maul → Points de vie +1 ; deux effets distincts pour le même équipement',c3b.filter(c=>/Bullgryn maul/i.test(c.eq)).length===2&&c3b.some(c=>/Points de vie \+1/.test(c.label)),c3b.map(c=>c.eq+' '+c.label));
/* D3c. jamais deux fois le même effet : ajouter à nouveau « Bullgryn maul → sauvegarde invulnérable 5+ » est refusé */
await H.fxClickCx(t,'eqfxadd');
await H.fxSet(t,'eq','Bullgryn maul');await H.fxSet(t,'ab','Ogryn Bodyguard');await H.fxSet(t,'kk','inv');await H.fxSet(t,'v',5);
await H.fxClickCx(t,'eqfxnsv');
const dup=await t.ev(()=>({err:(document.querySelector('#fxf .cxer')||{textContent:''}).textContent,n:[...document.querySelectorAll('#cxed .fxc[data-fxid]')].filter(c=>/Bullgryn maul/i.test(c.querySelector('.fxh b').textContent)).length}));
t.ok('D3c. le même effet ne peut pas être ajouté deux fois pour un même équipement (message explicite, une seule carte)',/existe déjà/.test(dup.err)&&dup.n===2,dup);
await H.fxClickCx(t,'eqfxcn');
/* D4. cumul : bouclier de brute (4+) + massue (5+) → une seule sauvegarde (la meilleure), jamais empilée ; slabshield (PV 7 fixé) + massue (+1) → 8 */
await H.openFig(t,O,0,'edit');
await H.pick(t,1,0);await H.pick(t,0,1);
const s4=await H.fig(t);
t.ok('D4. bouclier de brute (4+) + massue (5+) : une seule sauvegarde invulnérable (4+, la meilleure), jamais empilée ; l\'autre est signalée comme non cumulée',
 s4.cells['Inv.']&&s4.cells['Inv.'].v==='4+'&&s4.lines.filter(l=>/Sauvegarde invulnérable/.test(l)).length===2&&s4.lines.some(l=>/Sauvegarde invulnérable 5\+/.test(l)&&/une seule sauvegarde/.test(l)),{cells:s4.cells,lines:s4.lines});
t.ok('D4b. massue : Points de vie +1 (ajout) appliqué sur le profil (6 → 7) sans slabshield',s4.cells['PV']&&s4.cells['PV'].v==='7'&&/profil 6/.test(s4.cells['PV'].small),s4.cells['PV']);
await H.pick(t,1,1);/* slabshield remplace le bouclier de brute */
const s5=await H.fig(t);
t.ok('D4c. slabshield (PV 7 fixé) + massue (+1) : la valeur fixée s\'applique d\'abord, puis l\'ajout : PV 8 ; la sauvegarde 5+ de la massue reste seule',s5.cells['PV']&&s5.cells['PV'].v==='8'&&s5.cells['Inv.']&&s5.cells['Inv.'].v==='5+',s5.cells);
/* D5. condition d'activation : l'effet du bouclier de brute est inactif quand la massue est portée */
await H.fxOpen(t,O.id);
await H.fxAct(t,'eqfxed','Brute Shield','cond');
await t.ev(()=>{const i=document.querySelector('#fxf [data-fxf="without:Bullgryn maul"]');i.checked=true});
await H.fxClickCx(t,'eqfxsv');
const c5=await H.fxCards(t);
t.ok('D5. condition enregistrée : « sans Bullgryn maul » (texte français affiché), état « Confirmé et modifié »',c5.some(c=>/Brute Shield/i.test(c.eq)&&/Condition : sans/.test(c.txt)&&/Confirmé et modifié/.test(c.st)),c5.filter(c=>/Brute/i.test(c.eq)).map(c=>c.txt));
await H.openFig(t,O,0,'edit');
await H.pick(t,1,0);
const s6=await H.fig(t);
t.ok('D5b. bouclier de brute seul (sans massue) : l\'effet est actif (4+)',s6.cells['Inv.']&&s6.cells['Inv.'].v==='4+'&&/équipement/.test(s6.cells['Inv.'].small),s6.cells);
await H.pick(t,0,1);
const s7=await H.fig(t);
t.ok('D5c. avec la massue : la condition désactive l\'effet du bouclier de brute ; seule la sauvegarde 5+ de la massue reste',s7.cells['Inv.']&&s7.cells['Inv.'].v==='5+'&&!s7.lines.some(l=>/4\+/.test(l)&&/Brute Shield/.test(l)),{cells:s7.cells,lines:s7.lines});
await H.pick(t,0,1);
const s8=await H.fig(t);
t.ok('D5d. massue retirée : l\'effet du bouclier de brute redevient actif (4+) ; plus aucune trace de la massue',s8.cells['Inv.']&&s8.cells['Inv.'].v==='4+'&&!s8.lines.some(l=>/Bullgryn/i.test(l)),{cells:s8.cells,lines:s8.lines});
/* D6. historique : chaque action est annulable ; l'annulation rétablit l'état précédent */
const h=await t.ev(()=>{const l=CXDBG.raw.cx().hist.filter(x=>x.ref&&x.ref.fx).map(x=>x.label);return l.slice(0,6)});
t.ok('D6. chaque action sur les effets est enregistrée dans l\'historique avec un libellé clair (équipement, effet, condition)',h.length>=3&&h.every(x=>/Effet d'équipement|Association/.test(x))&&h.some(x=>/condition d'activation : sans/.test(x)),h);
const un=await t.ev(()=>{const c=CXDBG.raw.cx(),x=c.hist.find(y=>y.ref&&y.ref.fx&&/modifié/.test(y.label));const ok=CXDBG.raw.cxUndo(x.id);const R=window.FXE.resolve(BLDSHARE.D.units.find(u=>u.n==='Ogryn Bodyguard'));return{ok,cond:R.cands.filter(c=>/Brute/i.test(c.eq.n)).map(c=>!!c.cond)}});
t.ok('D6b. annuler la condition (historique) rétablit l\'effet sans condition',un.ok&&un.cond.every(x=>!x),un);
await t.end()})();
