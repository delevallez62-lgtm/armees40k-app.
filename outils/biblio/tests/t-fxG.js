/* TEST G — mauvaises associations matériel ↔ arme : un bouclier (étendard, drone…) n'est jamais proposé comme une arme d'un autre genre (« Relic Shield » ≠ « Relic Weapon »,
   jamais un bolter), une ancienne association de ce type est signalée sans être effacée, et un effet d'équipement ne passe jamais par elle. Écrans réels. */
const H=require('./fxh.js');
(async()=>{const t=await H.start(process.argv[2]);
console.log('TEST G — garde-fou matériel ↔ arme');
/* G1. cas réel : « Relic Shield » du Capitaine à réacteur dorsal n'est plus proposé comme « Relic Weapon » */
const CJ=await H.unit(t,'Captain with Jump Pack','space-marines');
const g1=await t.ev(id=>{const u=BLDSHARE.D.byId[id],A=window.EQADM,an=A.analyse(u),x=an.names.find(n=>/relic shield/i.test(n.n)),cs=A.cands('Relic Shield',an.ent).map(c=>c.e.name);
 return{st:x&&x.st,labels:x&&x.fx&&x.fx.labels,cands:cs,weapons:an.ent.map(e=>e.name),P:an.P.map(p=>p.k+':'+p.name)}},CJ.id);
t.ok('G1. « Relic Shield » (Capitaine à réacteur dorsal) n\'est plus proposé comme « Relic Weapon » : aucune arme candidate, état « effet reconnu » (Points de vie +1), aucune alerte',
 g1.st==='fxe'&&g1.cands.length===0&&g1.weapons.some(w=>/relic weapon/i.test(w))&&!g1.P.some(p=>/relic shield/i.test(p)),g1);
/* G2. balayage de toutes les fiches : aucun nom de matériel simple n'a de proposition d'arme d'un autre genre */
const g2=await t.ev(()=>{const D=BLDSHARE.D,A=window.EQADM,F=window.FXE,bad=[];let n=0,none=0,maybe=0;
 for(const u of D.units){if(!u.wp||!((u.wp.opt||[]).length||u.wp.loadout))continue;let an;try{an=A.analyse(u)}catch(_){continue}if(!an)continue;
  const sent=n=>/\b(?:can be|can replace|can have|cannot|may be|is replaced|are replaced|be replaced|replaced with|equipped with|equipped \d|or)\b/i.test(n)||n.trim().split(/\s+/).length>7;
  an.names.forEach(x=>{if(/[,;]/.test(x.n)||sent(x.n))return;const gw=F.gearWords(x.n);if(!gw.length)return;n++;
   const cs=A.cands(x.n,an.ent);cs.forEach(c=>{const ww=F.gearWords(c.e.name);if(!gw.some(g=>ww.includes(g)))bad.push([u.n,x.n,'candidat',c.e.name])});
   if(x.st==='maybe'&&x.e){const ww=F.gearWords(x.e.name);if(!gw.some(g=>ww.includes(g)))bad.push([u.n,x.n,'maybe',x.e.name])}if(x.st==='none')none++;if(x.st==='maybe')maybe++})}
 return{n,bad:bad.slice(0,8),nbad:bad.length,none,maybe}});
t.ok('G2. sur toutes les fiches ('+g2.n+' noms de matériel simples) : aucune proposition d\'arme d\'un autre genre (ni candidate, ni « incertain »)',g2.n>150&&g2.nbad===0,g2);
/* G3. ancienne association erronée (bouclier relié à une arme sans rapport) : signalée, jamais effacée, et l'effet ne passe pas par elle */
const V=await H.unit(t,'Vanguard Veteran Squad with Jump Packs','space-marines');
const before=await t.ev(id=>JSON.stringify(window.EQADM.data(BLDSHARE.D.byId[id])||null),V.id);
const g3=await t.ev(id=>{const u=BLDSHARE.D.byId[id],A=window.EQADM,F=window.FXE,an0=A.analyse(u),sh=an0.names.find(n=>/combat shield/i.test(n.n)),w=an0.ent.find(e=>/heavy bolt pistol/i.test(e.name));
 const m=A.assoc(u,sh.key,sh.n,w.id,false);const an=A.analyse(u),x=an.names.find(n=>n.key===sh.key);
 /* figurine de base (pistolet bolter lourd, sans bouclier) : l'effet ne doit PAS s'appliquer à cause de l'association erronée */
 const E=BIBLCK.eqe(),M=E.model(u),sz=A.sz(u),f=E.newFigs(M,sz),v=E.validate(M,sz,f),fig=F.figure(u,M,sz,f,v,0,u.pr[0]);
 return{m,st:x.st,gear:x.gear,P:an.P.map(p=>p.k),cells:fig.cells.length,active:fig.active.length,key:sh.key}},V.id);
t.ok('G3. association erronée « Combat Shield → Heavy Bolt Pistol » : signalée « association entre un équipement sans profil et une arme : à vérifier », jamais effacée automatiquement',
 !g3.m&&g3.st==='assoc'&&g3.gear===true&&g3.P.includes('gearw'),g3);
t.ok('G3b. l\'effet du bouclier ne passe pas par cette association : un Sergent qui porte seulement le pistolet bolter lourd n\'a AUCUNE sauvegarde invulnérable',g3.cells===0&&g3.active===0,g3);
await H.admOpen(t,V.id);
const txt=await H.admText(t);
t.ok('G3c. Administratum : bandeau « association entre un équipement sans profil (bouclier, étendard…) et une arme : à vérifier » et boutons Supprimer / Équipement sans profil / Garder',
 /association entre un équipement sans profil \(bouclier, étendard…\) et une arme : à vérifier/.test(txt)&&/Supprimer l'association/.test(txt)&&/Équipement sans profil/.test(txt)&&/Garder cette association/.test(txt),txt.slice(0,300));
await t.p.click('[data-cx=equn]');await t.wait(300);
const g3b=await t.ev(id=>{const u=BLDSHARE.D.byId[id],A=window.EQADM,an=A.analyse(u),x=an.names.find(n=>/combat shield/i.test(n.n));return{st:x.st,P:an.P.map(p=>p.k)}},V.id);
t.ok('G3d. « Supprimer l\'association » : le nom retrouve son état « effet reconnu » et l\'alerte disparaît',g3b.st==='fxe'&&!g3b.P.includes('gearw'),g3b);
/* G4. « Garder cette association » : choix de l'administrateur respecté (plus signalé), mais l'effet ne passe toujours pas par elle */
const g4=await t.ev(id=>{const u=BLDSHARE.D.byId[id],A=window.EQADM,an0=A.analyse(u),sh=an0.names.find(n=>/combat shield/i.test(n.n)),w=an0.ent.find(e=>/heavy bolt pistol/i.test(e.name));A.assoc(u,sh.key,sh.n,w.id,false);return sh.key},V.id);
await H.admOpen(t,V.id);await t.p.click('[data-cx=eqgk]');await t.wait(300);
const g4b=await t.ev(id=>{const u=BLDSHARE.D.byId[id],A=window.EQADM,an=A.analyse(u),x=an.names.find(n=>/combat shield/i.test(n.n)),d=A.data(u);return{st:x.st,gear:x.gear,P:an.P.map(p=>p.k),gk:d&&d.assoc&&Object.values(d.assoc).some(a=>a.gk)}},V.id);
t.ok('G4. « Garder cette association » : l\'association est conservée (rien n\'est effacé) et n\'est plus signalée',g4b.st==='assoc'&&!g4b.gear&&!g4b.P.includes('gearw')&&g4b.gk,g4b);
const g4c=await t.ev(id=>{const u=BLDSHARE.D.byId[id],F=window.FXE,E=BIBLCK.eqe(),A=window.EQADM,M=E.model(u),sz=A.sz(u),f=E.newFigs(M,sz),v=E.validate(M,sz,f),fig=F.figure(u,M,sz,f,v,0,u.pr[0]);return{cells:fig.cells.length,active:fig.active.length}},V.id);
t.ok('G4b. même conservée, l\'association ne fait jamais porter l\'effet du bouclier à une figurine qui n\'a que le pistolet',g4c.cells===0&&g4c.active===0,g4c);
await t.ev(id=>{const u=BLDSHARE.D.byId[id],A=window.EQADM,an=A.analyse(u),x=an.names.find(n=>/combat shield/i.test(n.n));A.unassoc(u,x.key)},V.id);
/* G5. sélecteur d'arme d'un matériel : avertissement, « équipement sans profil » en tête, aucune étoile sur une arme sans rapport */
await H.admOpen(t,V.id);
await t.ev(()=>{const b=[...document.querySelectorAll('#cxed [data-cx=eqfxgo]')][0];b&&b.click()});await t.wait(200);
await t.ev(()=>{const d=document.querySelector('#cxed details[data-eqo=auto]');d&&(d.open=true)});await t.wait(150);
await t.ev(()=>{const b=document.querySelector('#cxed [data-cx=eqpick][data-k="combat shield"]');b&&b.click()});await t.wait(300);
const g5=await t.ev(()=>{const p=[...document.querySelectorAll('#cxed .eqgd')].find(d=>/Choisis l'arme existante/.test(d.textContent));return p?{txt:p.innerText.replace(/\s+/g,' '),stars:[...p.querySelectorAll('.eqch .b')].filter(b=>/★/.test(b.textContent)).length,none:!!p.querySelector('[data-cx=eqnone]'),first:(p.querySelector('.cxbt .b')||{textContent:''}).textContent}:null});
t.ok('G5. sélecteur d\'arme pour « Combat Shield » : avertissement « pas de profil d\'arme », bouton « Équipement sans profil » proposé en premier, aucune arme marquée ★',g5&&/pas de profil d'arme/.test(g5.txt)&&g5.none&&/Équipement sans profil/.test(g5.first)&&g5.stars===0,g5);
/* G6. aucune donnée de fiche modifiée */
await t.end()})();
