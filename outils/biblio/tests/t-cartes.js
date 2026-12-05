/* TEST — cartes d'équipement (Intercessors) : tiroirs, sélection via le moteur existant, blocages, récapitulatif, images locales, mode liste. */
process.env.CDK='1';
const H=require('./eqh.js');const fs=require('fs');
(async()=>{const t=await H.start(process.argv[2]);console.log('TEST CARTES D\'ÉQUIPEMENT (Intercessor Squad)');
const u=await H.unit(t,'Intercessor Squad','space-marines');
await H.openFig(t,u,0,'edit');await t.wait(400);
const open=()=>t.ev(()=>[...document.querySelectorAll('.cdd.open')].map(x=>x.dataset.cd));
const sum=k=>t.ev(k=>{const s=document.querySelector('.cdd[data-cd="'+k+'"] .cdht small');return s?s.textContent:null},k);
t.ok('C1. les tiroirs sont tous fermés par défaut, avec un résumé',(await open()).length===0&&/Fusils? bolter/i.test(await sum('r')||''),await sum('r'));
await t.ev(()=>document.querySelector('[data-bld=cdr][data-k=r]').click());await t.wait(300);
t.ok('C2. un appui ouvre le tiroir',(await open()).join()==='r',await open());
await t.ev(()=>document.querySelector('[data-bld=cdr][data-k=m]').click());await t.wait(300);
t.ok('C3. ouvrir un autre tiroir referme le premier',(await open()).join()==='m',await open());
const cards=await t.ev(()=>[...document.querySelectorAll('.cdd[data-cd=m] .cdc')].map(c=>({n:c.querySelector('.cdn').textContent,tag:c.querySelector('.cdt').textContent,on:c.classList.contains('on')})));
t.ok('C4. cartes de mêlée : nom, état et au moins une carte équipée',cards.length>=2&&cards.some(c=>c.on&&/ÉQUIPÉ/.test(c.tag)),cards);
/* sélection : même résultat que l'ancien gestionnaire (figo) */
const before=await t.ev(()=>JSON.stringify(BLDSTATE&&0));
await t.ev(()=>{const b=[...document.querySelectorAll('.cdd[data-cd=m] [data-bld=figo]')].find(x=>!x.disabled);b.click()});await t.wait(500);
t.ok('C5. après un choix, le tiroir se referme et le résumé change',(await open()).length===0&&!/Couteaux et poings/.test(await sum('m')||'')&&/✓/.test(await sum('m')||''),await sum('m'));
const hd=await t.ev(()=>({ok:!!document.querySelector('.cdsv.ok,.cdsv.part'),btn:document.querySelector('.cdok').disabled,lines:[...document.querySelectorAll('.cdsl span')].map(x=>x.textContent)}));
t.ok('C6. récapitulatif valide, bouton « Confirmer » actif',hd.ok&&!hd.btn&&hd.lines.length>=2,hd);
/* retour à l'arme de base via la carte de base */
await t.ev(()=>document.querySelector('[data-bld=cdr][data-k=m]').click());await t.wait(300);
await t.ev(()=>document.querySelector('.cdd[data-cd=m] [data-bld=figbase]').click());await t.wait(500);
t.ok('C7. la carte de base ramène l\'équipement d\'origine',/Couteaux et poings/.test(await sum('m')||''),await sum('m'));
/* restrictions : lance-grenades (1 maximum) — la 2e figurine voit la carte bloquée avec une explication */
await t.ev(()=>document.querySelector('[data-bld=fignav][data-i="1"]').click());await t.wait(400);
await t.ev(()=>document.querySelector('[data-bld=cdr][data-k=s]').click());await t.wait(300);
await t.ev(()=>document.querySelector('.cdd[data-cd=s] [data-bld=figo]').click());await t.wait(500);
await t.ev(()=>document.querySelector('[data-bld=fignav][data-i="2"]').click());await t.wait(400);
await t.ev(()=>document.querySelector('[data-bld=cdr][data-k=s]').click());await t.wait(300);
const lk=await t.ev(()=>{const c=document.querySelector('.cdd[data-cd=s] .cdc');return{off:c.classList.contains('off'),dis:c.querySelector('.cdm').disabled,why:(c.querySelector('.cdw')||{}).textContent||'',tag:c.querySelector('.cdt').textContent}});
t.ok('C8. 1 seul lance-grenades : la carte est bloquée et explique pourquoi',lk.off&&lk.dis&&lk.why.length>5,lk);
t.ok('C9. un clic sur une carte bloquée ne change rien',await t.ev(()=>{const b=document.querySelector('.cdd[data-cd=s] .cdm');b.click();return document.querySelector('.cdd[data-cd=s] .cdc').classList.contains('off')}));
/* confirmation désactivée quand l'équipement est invalide (état forcé directement dans les données) */
await t.ev(()=>{const c=BLDSTATE.cfg;c.figs.forEach((f,i)=>{if(i>0){f.c=f.c||{};f.c[2]=[0]}})});
await t.ev(()=>document.querySelector('[data-bld=cmode]').click());await t.wait(300);await t.ev(()=>document.querySelector('[data-bld=cmode]').click());await t.wait(400);
const forced=await t.ev(()=>{const b=document.querySelector('.cdok');return b?b.disabled:'nobtn'});
t.ok('C10. équipement invalide → « Confirmer » désactivé et erreur affichée',forced===true&&await t.ev(()=>/corriger/i.test(document.querySelector('.cdsv').textContent)),forced);
/* images : générique, import, hors ligne après rechargement, suppression */
t.ok('C11. sans image importée : dessin représentatif (≈) ou icône générique, + bouton image',await t.ev(()=>!!document.querySelector('.cdi.rep, .cdi.gen')&&!!document.querySelector('[data-bld=cimg]')));
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADq0qgAAAAABJRU5ErkJggg==','base64');fs.writeFileSync('/tmp/wimg.png',png);
await t.ev(()=>{BLDSTATE.cdr=null});await t.ev(()=>document.querySelector('[data-bld=cimg]').click());await t.wait(300);
const [fc]=await Promise.all([t.p.waitForEvent('filechooser'),t.ev(()=>document.querySelector('#cdim [data-a=pick]').click())]);await fc.setFiles('/tmp/wimg.png');await t.wait(700);
t.ok('C12. aperçu avant validation',await t.ev(()=>!!document.querySelector('#cdim .cdprev img')&&!!document.querySelector('#cdim [data-a=ok]')));
const wid=await t.ev(()=>document.querySelector('[data-bld=cimg]').dataset.w);
await t.ev(()=>document.querySelector('#cdim [data-a=ok]').click());await t.wait(600);
t.ok('C13. image enregistrée, associée à l\'identifiant exact de l\'arme',await t.ev(w=>CDK.imgs.has(w)&&!!document.querySelector('.cdi.has img'),wid),wid);
await t.p.reload();await t.wait(3500);await t.ev(async()=>{await BIB.init()});
const idb=await t.ev(w=>new Promise(r=>{const q=indexedDB.open('hammer-wimg',1);q.onsuccess=()=>{const g=q.result.transaction('i').objectStore('i').get(w);g.onsuccess=()=>r(!!g.result)}}),wid);
t.ok('C14. l\'image survit au rechargement (stockage local, hors ligne)',idb);
await t.ev(w=>{const m=document.querySelector('[data-bld=cimg][data-w="'+w+'"]');return 0},wid);
/* catalogue : familles, provenance, priorité de l'image importée, confirmation, rétablissement */
const fam=await t.ev(()=>{const f=n=>{const x=CDK.famOf(CDK.wid(n));return x?x.k:null};return{a:f('Bolt Rifle'),b:f('Fusil bolter'),c:f('Tesla cannon'),d:f('Bolt of Tzeentch'),e:f('Close combat weapon'),g:f('Power sword'),h:f('Épée énergétique')}});
t.ok('C16. « Bolt Rifle » et « Fusil bolter » → même identifiant, même famille (bolter)',fam.a==='bolter'&&fam.b==='bolter',fam);
t.ok('C17. pas de rapprochement hasardeux : canon tesla, Bolt of Tzeentch et arme de mêlée standard restent génériques',fam.c===null&&fam.d===null&&fam.e===null,fam);
const inf=await t.ev(w=>({p:CDK.imgInfo(w),g:CDK.imgInfo('w:close combat weapon','blade')}),'w:bolt rifle');
t.ok('C18. provenance et statut : proche (dessin HAMMER) vs générique, jamais « officielle »',inf.p.st==='proche'&&/original/i.test(inf.p.src)&&inf.g.st==='generique'&&!/officiel/i.test(JSON.stringify(inf)),inf);
await t.ev(async()=>{await CDK.iput('w:bolt rifle','data:image/png;base64,iVBORw0KGgo=')});
t.ok('C19. une image importée est prioritaire sur le dessin automatique',await t.ev(()=>CDK.imgInfo('w:bolt rifle').st==='perso'));
await t.ev(async()=>{await CDK.idel('w:bolt rifle')});
t.ok('C20. supprimer l\'image perso rétablit l\'association automatique',await t.ev(()=>CDK.imgInfo('w:bolt rifle').st==='proche'));
/* mode liste conservé */
await t.ev(()=>{localStorage.setItem('hammer-cdk-mode','list')});
await H.openFig(t,u,0,'edit');await t.wait(300);
t.ok('C15. le mode liste (ancien affichage) reste disponible',await t.ev(()=>!document.querySelector('.cdk')&&document.querySelectorAll('details.bld-dr').length>0));
await t.end()})();
