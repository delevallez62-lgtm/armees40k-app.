/* TEST A — Vétérans Vanguard à réacteur dorsal : le bouclier de combat est reconnu dans les options, relié à l'aptitude « Combat Shield »,
   l'effet « sauvegarde invulnérable 5+ » est créé, sélectionnable avec la lame relique, et retiré quand le bouclier est retiré.
   Tout passe par les écrans réels (Administratum, configurateur d'armée). */
const H=require('./fxh.js');
(async()=>{const t=await H.start(process.argv[2]);
const U=await H.unit(t,'Vanguard Veteran Squad with Jump Packs','space-marines');
console.log('TEST A — '+U.n+' ('+U.fac+', '+U.sz+' figurines)');
const dg0=await H.dataDigest(t);

/* A1. détection : équipement des options ↔ aptitude, caractéristique lue dans le texte */
const a1=await t.ev(id=>{const u=BLDSHARE.D.byId[id],F=window.FXE,R=F.resolve(u),an=window.EQADM.analyse(u),sh=an.names.find(x=>/combat shield/i.test(x.n));
 return{cands:R.cands.map(c=>({eq:c.eq.n,ab:c.ab.n,st:c.st,tier:c.tier,label:F.label(c.a),txt:c.ab.d,k:c.a.k,v:c.a.v})),shield:sh&&{st:sh.st,labels:sh.fx&&sh.fx.labels},P:an.P.map(p=>p.k+':'+p.name),weapons:an.ent.map(e=>e.name),natives:R.natives}},U.id);
t.ok('A1. le bouclier de combat est reconnu dans les options et relié à l\'aptitude « Combat Shield » : un seul effet « sauvegarde invulnérable 5+ » reconnu automatiquement (nom identique)',
 a1.cands.length===1&&a1.cands[0].eq==='Combat Shield'&&a1.cands[0].ab==='Combat Shield'&&a1.cands[0].k==='inv'&&a1.cands[0].v===5&&a1.cands[0].st==='auto'&&a1.cands[0].tier===1&&/5\+ InvSv/.test(a1.cands[0].txt),a1.cands);
t.ok('A1b. l\'effet cite le texte source de l\'aptitude (« This model has a 5+ InvSv ») ; aucune caractéristique n\'est créée hors du texte',a1.cands[0]&&/This model has a 5\+ InvSv/.test(a1.cands[0].txt),a1.cands[0]);
t.ok('A1c. le bouclier n\'est pas une arme : il reste hors de la liste des armes de la fiche, son état est « effet reconnu » (plus « non associé »), aucune alerte à son sujet',
 a1.shield&&a1.shield.st==='fxe'&&!a1.weapons.some(w=>/shield/i.test(w))&&!a1.P.some(p=>/combat shield/i.test(p)),{shield:a1.shield,weapons:a1.weapons,P:a1.P});
t.ok('A1d. aucune caractéristique native n\'est inventée pour cette fiche (pas de sauvegarde invulnérable dans le profil ni dans les aptitudes sans équipement)',a1.natives.length===0,a1.natives);

/* A2. Administratum : section « Détection des effets d'équipement » */
await H.fxOpen(t,U.id);
const sec=await H.fxSection(t),cards=await H.fxCards(t);
t.ok('A2. section « Détection des effets d\'équipement » : équipement détecté, aptitude, caractéristique identifiée, niveau de confiance, état de validation',
 /Détection des effets d'équipement/.test(sec)&&cards.length===1&&cards[0].eq==='Combat Shield'&&/Sauvegarde invulnérable 5\+/.test(cards[0].label)&&/Reconnu automatiquement/.test(cards[0].st)&&/confiance élevée/.test(cards[0].st)&&/Aptitude : « Combat Shield »/.test(cards[0].txt),cards);
t.ok('A2b. actions proposées : modifier la caractéristique, modifier la condition, supprimer l\'association, réutiliser sur d\'autres fiches, texte source',
 ['eqfxed','eqfxsup','eqfxcp'].every(a=>cards[0].btn.includes(a))&&/Texte source/.test(cards[0].txt)&&/Modifier la condition/.test(cards[0].txt),cards[0]);
await t.p.click('#cxed details[data-fxo] summary');await t.wait(250);
const src=await t.ev(()=>{const d=document.querySelector('#cxed details[data-fxo]');return{open:d.open,txt:d.innerText}});
t.ok('A2c. le texte source de l\'aptitude est consultable (original et phrase lue)',src.open&&/This model has a 5\+ InvSv/.test(src.txt),src);

/* A3. configurateur d'armée : Sergent sans bouclier → aucune sauvegarde invulnérable ; avec bouclier → 5+ ; la lame relique reste portée */
await H.openFig(t,U,0,'edit');
const s0=await H.fig(t),sh=await H.alt(t,'combat shield|bouclier de combat');
t.ok('A3. Sergent sans bouclier : pas de sauvegarde invulnérable affichée, pas de bloc d\'effets ; le bouclier est proposé et sélectionnable (option « tous les modèles »)',!s0.cells['Inv.']&&!s0.block&&sh&&sh.ok&&!sh.on,{cells:s0.cells,sh});
t.ok('A3b. le Sergent porte d\'abord un pistolet bolter lourd et une lame relique',s0.carry.some(c=>/lame relique/i.test(c.n))&&s0.carry.some(c=>/pistolet bolter lourd/i.test(c.n)),s0.carry.map(c=>c.n));
await H.pick(t,sh.r,sh.a);
const s1=await H.fig(t);
t.ok('A3c. avec le bouclier de combat : sauvegarde invulnérable 5+ affichée, issue de l\'équipement (et non du profil)',s1.cells['Inv.']&&s1.cells['Inv.'].v==='5+'&&/équipement/.test(s1.cells['Inv.'].small),s1.cells);
t.ok('A3d. le bouclier ET la lame relique sont portés en même temps ; le bouclier reste dans « Ce que porte » avec son effet (jamais un profil d\'arme)',
 s1.carry.some(c=>/lame relique/i.test(c.n))&&s1.carry.some(c=>/bouclier de combat/i.test(c.n)&&c.fx.some(f=>/Sauvegarde invulnérable 5\+/.test(f)))&&!s1.carry.some(c=>/pistolet bolter lourd/i.test(c.n)),s1.carry);
t.ok('A3e. bloc « Effets d\'équipement » : effet, équipement et aptitude source',s1.block&&s1.lines.some(l=>/Sauvegarde invulnérable 5\+/.test(l)&&/Combat Shield/.test(l)),s1.lines);
t.ok('A3f. les autres caractéristiques du profil sont inchangées (Mvt 12", End. 5, Svg 3+, PV 2, Cd 6+, CO 1)',['Mvt','End.','Svg','PV','Cd','CO'].every((k,i)=>s1.cells[k]&&s1.cells[k].v===['12"','5','3+','2','6+','1'][i]&&!/profil/.test(s1.cells[k].small)),s1.cells);
/* lame relique remplacée par un marteau tonnerre : le bouclier reste actif */
const th=await H.alt(t,'thunder hammer|marteau tonnerre');
if(th){await H.pick(t,th.r,th.a)}
const s2=await H.fig(t);
t.ok('A3g. bouclier + marteau tonnerre (lame relique remplacée) : sauvegarde invulnérable 5+ toujours active',s2.cells['Inv.']&&s2.cells['Inv.'].v==='5+'&&s2.carry.some(c=>/marteau/i.test(c.n)),{cells:s2.cells,carry:s2.carry.map(c=>c.n)});
/* un Vétéran (figurine 2) n'a pas le bouclier : aucune sauvegarde invulnérable */
await H.back(t);await t.ev(i=>{const b=document.querySelector('[data-bld="fig"][data-i="'+i+'"]');b&&b.click()},2);await t.wait(500);
const sv=await H.fig(t);
t.ok('A3h. un Vétéran sans bouclier n\'a aucune sauvegarde invulnérable (l\'effet suit l\'équipement de CHAQUE figurine)',!sv.cells['Inv.']&&!sv.block,sv.cells);

/* A4. le bouclier est retiré : l'effet disparaît (le Sergent redevient ce qu'il était) */
await H.back(t);await t.ev(()=>{const b=document.querySelector('[data-bld="fig"][data-i="0"]');b&&b.click()});await t.wait(500);
const sh2=await H.alt(t,'combat shield|bouclier de combat');
await H.pick(t,sh2.r,sh2.a);
const s3=await H.fig(t);
t.ok('A4. bouclier retiré : plus de sauvegarde invulnérable, plus de bloc d\'effets ; le pistolet bolter lourd est revenu',!s3.cells['Inv.']&&!s3.block&&s3.carry.some(c=>/pistolet bolter lourd/i.test(c.n)),{cells:s3.cells,carry:s3.carry.map(c=>c.n)});

/* A5. jamais bloqué : refuser l'association dans l'Administratum retire l'effet, le bouclier reste sélectionnable */
await H.fxOpen(t,U.id);
await H.fxAct(t,'eqfxsup','Combat Shield');
const cards2=await H.fxCards(t),sec2=await H.fxSection(t);
t.ok('A5. association supprimée (refusée) : l\'effet n\'est plus actif, il est listé dans « Associations refusées » et peut être rétabli',cards2.length===1&&/Refusé/.test(cards2[0].st)&&cards2[0].btn.includes('eqfxdl')&&/Associations refusées \(1\)/.test(sec2),cards2);
const a5n=await t.ev(id=>{const an=window.EQADM.analyse(BLDSHARE.D.byId[id]),x=an.names.find(n=>/combat shield/i.test(n.n));return{st:x.st,P:an.P.map(p=>p.k+':'+p.name)}},U.id);
t.ok('A5a. après refus de l\'association, le nom du bouclier est « équipement sans profil, effet refusé » : la décision de l\'administrateur ne crée aucune nouvelle alerte',a5n.st==='fxk'&&!a5n.P.some(p=>/combat shield/i.test(p)),a5n);
await H.openFig(t,U,0,'edit');
const sh3=await H.alt(t,'combat shield|bouclier de combat');await H.pick(t,sh3.r,sh3.a);
const s4=await H.fig(t);
t.ok('A5b. effet refusé : le bouclier reste sélectionnable (jamais bloqué par un effet non reconnu) mais n\'apporte aucune sauvegarde',sh3&&sh3.ok&&s4.carry.some(c=>/bouclier de combat/i.test(c.n))&&!s4.cells['Inv.']&&!s4.block,{sh3,cells:s4.cells,carry:s4.carry.map(c=>c.n)});
/* A6. persistance et rétablissement */
const keep=await H.fxData(t);
await t.load(process.argv[2]);
const keep2=await H.fxData(t);
t.ok('A6. la décision est enregistrée durablement (elle survit au rechargement de l\'appli)',JSON.stringify(keep[U.id].d)===JSON.stringify(keep2[U.id].d)&&Object.values(keep2[U.id].d)[0].st==='ko',keep2[U.id]);
await H.fxOpen(t,U.id);
await H.fxAct(t,'eqfxdl','Combat Shield');
const cards3=await H.fxCards(t);
t.ok('A6b. « Rétablir » : l\'effet revient à la détection automatique (actif) et plus aucun enregistrement local n\'est conservé',cards3.length===1&&/Reconnu automatiquement/.test(cards3[0].st)&&!(await H.fxData(t))[U.id],cards3);
await H.openFig(t,U,0,'edit');
const sh4=await H.alt(t,'combat shield|bouclier de combat');await H.pick(t,sh4.r,sh4.a);
const s5=await H.fig(t);
t.ok('A6c. effet rétabli : sauvegarde invulnérable 5+ de nouveau appliquée dans le configurateur',s5.cells['Inv.']&&s5.cells['Inv.'].v==='5+',s5.cells);

/* A6d. portée par type de figurine : l'effet réservé aux Vétérans (pas au Sergent) */
await H.fxOpen(t,U.id);
await H.fxAct(t,'eqfxed','Combat Shield');
const tyKey=await t.ev(()=>{const i=[...document.querySelectorAll('#fxf [data-fxf^="ty:"]')].find(x=>/Vanguard Veteran with Jump Pack/i.test(x.parentElement.textContent)&&!/Sergeant/i.test(x.parentElement.textContent));if(i)i.checked=true;return i?i.dataset.fxf:null});
await H.fxClickCx(t,'eqfxsv');
const c6=await H.fxCards(t);
t.ok('A6d. effet limité au type « Vanguard Veteran with Jump Pack » (condition « figurines : … » affichée)',tyKey&&/Condition : figurines : Vanguard Veteran with Jump Pack/.test(c6[0].txt),{tyKey,txt:c6[0].txt.slice(0,200)});
await H.openFig(t,U,0,'edit');
const sh6=await H.alt(t,'combat shield|bouclier de combat');await H.pick(t,sh6.r,sh6.a);
const s6=await H.fig(t);
await H.back(t);await t.ev(()=>{const b=document.querySelector('[data-bld="fig"][data-i="2"]');b&&b.click()});await t.wait(500);
const sh7=await H.alt(t,'combat shield|bouclier de combat');await H.pick(t,sh7.r,sh7.a);
const s7=await H.fig(t);
t.ok('A6e. le Sergent avec bouclier n\'a plus la sauvegarde (effet réservé aux Vétérans) alors qu\'un Vétéran avec bouclier a Inv. 5+ : l\'effet suit le type de figurine',!s6.cells['Inv.']&&s7.cells['Inv.']&&s7.cells['Inv.'].v==='5+',{sergent:s6.cells['Inv.'],veteran:s7.cells['Inv.']});
await H.fxOpen(t,U.id);await H.fxAct(t,'eqfxdl','Combat Shield');
const c7=await H.fxCards(t);
t.ok('A6f. « Rétablir » : retour à la détection automatique (sans restriction de type)',c7.length===1&&/Reconnu automatiquement/.test(c7[0].st)&&!/Condition/.test(c7[0].txt),c7[0]&&c7[0].txt.slice(0,160));
/* A7. rien n'a été modifié dans les données : profils, armes, options, aptitudes, points de toutes les fiches */
const dg1=await H.dataDigest(t),diffU=H.diff(dg0,dg1);
t.ok('A7. aucune donnée de fiche n\'a changé (profils, armes, options, aptitudes, points) : l\'effet est une catégorie à part, jamais une arme',diffU.length===0,diffU.slice(0,5));
await t.end()})();
