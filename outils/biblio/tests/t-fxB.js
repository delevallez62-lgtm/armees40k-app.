/* TEST B — Vétérans Vanguard SANS bouclier (pistolets à plasma à la place) : aucune sauvegarde invulnérable artificielle ne reste affichée,
   ni dans le configurateur, ni dans le moteur ; passer du bouclier au pistolet à plasma retire l'effet. Écrans réels. */
const H=require('./fxh.js');
(async()=>{const t=await H.start(process.argv[2]);
const U=await H.unit(t,'Vanguard Veteran Squad with Jump Packs','space-marines');
console.log('TEST B — '+U.n+' sans bouclier ('+U.sz+' figurines)');
/* B1. équipement de base : aucune figurine n'a de sauvegarde invulnérable (ni effet, ni native) */
const b1=await t.ev(id=>{const u=BLDSHARE.D.byId[id],E=BIBLCK.eqe(),F=window.FXE,M=E.model(u),sz=window.EQADM.sz(u),f=E.newFigs(M,sz),v=E.validate(M,sz,f);return f.map((g,i)=>{const pr=(u.pr||[]).find(p=>M.types[g.t]&&String(p.n).toLowerCase()===String(M.types[g.t].name).toLowerCase())||u.pr[0],x=F.figure(u,M,sz,f,v,i,pr);return{cells:x.cells.length,list:x.list.length,mods:Object.keys(x.mods).length,pending:x.pending.length,active:x.active.length}})},U.id);
t.ok('B1. équipement de base : aucune des 5 figurines n\'a d\'effet actif, de sauvegarde invulnérable ou de caractéristique modifiée',b1.length===5&&b1.every(x=>!x.cells&&!x.list&&!x.mods&&!x.pending&&!x.active),b1);
/* B2. Sergent avec pistolet à plasma (au lieu du pistolet bolter lourd) */
await H.openFig(t,U,0,'edit');
const pl=await H.alt(t,'plasma pistol|pistolet à plasma');
await H.pick(t,pl.r,pl.a);
const s1=await H.fig(t);
t.ok('B2. Sergent avec pistolet à plasma : pas de sauvegarde invulnérable, pas de bloc d\'effets ; l\'arme garde son profil d\'arme',!s1.cells['Inv.']&&!s1.block&&s1.carry.some(c=>/plasma/i.test(c.n)&&!c.fx.length&&/PORTÉE/i.test(c.txt)),{cells:s1.cells,carry:s1.carry.map(c=>c.n+' | '+c.fx.length)});
/* B3. bouclier puis pistolet à plasma : le second remplace le premier (même pistolet) → l'effet disparaît, rien ne reste */
await H.pick(t,pl.r,pl.a);/* retire le plasma */
const sh=await H.alt(t,'combat shield|bouclier de combat');
await H.pick(t,sh.r,sh.a);
const s2=await H.fig(t);
const pl2=await H.alt(t,'plasma pistol|pistolet à plasma');
t.ok('B3. avec le bouclier, le pistolet à plasma n\'est plus proposé (même arme remplacée) : choix exclusifs gérés par le moteur existant',s2.cells['Inv.']&&pl2&&!pl2.ok,{inv:s2.cells['Inv.'],pl2});
await H.pick(t,sh.r,sh.a);/* retire le bouclier */
await H.pick(t,pl2.r,pl2.a);
const s3=await H.fig(t);
t.ok('B3b. bouclier retiré puis pistolet à plasma choisi : aucune sauvegarde invulnérable résiduelle',!s3.cells['Inv.']&&!s3.block&&s3.carry.some(c=>/plasma/i.test(c.n)),{cells:s3.cells});
/* B4. Vétérans : jusqu'à 2 pistolets à plasma pour 5 figurines (règle « par 5 ») ; aucune sauvegarde invulnérable */
await H.back(t);
await t.ev(()=>{const b=document.querySelector('[data-bld="fig"][data-i="1"]');b&&b.click()});await t.wait(500);
const pv=await H.alt(t,'plasma pistol|pistolet à plasma');
if(pv&&pv.ok)await H.pick(t,pv.r,pv.a);
const s4=await H.fig(t);
t.ok('B4. Vétéran avec pistolet à plasma : pas de sauvegarde invulnérable, pas d\'effet',!s4.cells['Inv.']&&!s4.block&&s4.carry.some(c=>/plasma/i.test(c.n)),{pv,cells:s4.cells});
/* B5. la configuration enregistrée dans la liste ne contient que l'équipement choisi : aucun effet n'y est stocké, les statistiques de la fiche ne sont pas modifiées */
await H.back(t);
const b5=await t.ev(()=>{const u=S.lists[0].units[0],c=u.cfg||{};return{figs:(c.figs||[]).length,keys:Object.keys(c),stats:u.stats,txt:JSON.stringify(c)}});
t.ok('B5. la configuration de la liste garde les 5 figurines et ne contient aucun effet stocké (ni « fx », ni sauvegarde invulnérable)',b5.figs===5&&!/"fx"|invuln|\binv\b/i.test(b5.txt),b5.keys);
t.ok('B6. les statistiques de la fiche dans la liste restent celles du profil (les caractéristiques finales sont recalculées à l\'affichage, jamais stockées)',JSON.stringify(b5.stats)===JSON.stringify({M:"12",E:"5",SV:"3+",PV:"2",CD:"6+",CO:"1"}),b5.stats);
await t.end()})();
