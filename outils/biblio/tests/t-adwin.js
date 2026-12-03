/* TEST — Administratum : fiche = liste des seuls points à traiter ; chaque point s'ouvre dans sa propre fenêtre ; recherche = tout visible. */
const H=require('./eqh.js');
(async()=>{const t=await H.start(process.argv[2]);console.log('TEST ADMINISTRATUM : FENÊTRES ET MASQUAGE');
await t.ev(async()=>{window.__cxall=0;await BIB.init();window.__majPop=1;tab='ctr';draw()});await t.wait(600);
const open=async(q)=>{await t.ev(()=>document.querySelector('[data-cx=tab][data-k=s]').click());await t.wait(300);await t.p.fill('[data-cx-q=main]',q);await t.wait(500);await t.ev(()=>document.querySelector('#cxres [data-cx=open]').click());await t.wait(600)};
await open('Boyz');
const all=await t.ev(()=>[...document.querySelectorAll('#cxed details.cxwin')].filter(d=>getComputedStyle(d).display!=='none').map(d=>d.dataset.cxo));
t.ok('W1. recherche manuelle : toutes les sections possibles de la fiche sont proposées ('+all.join(',')+')',all.length>=5,all);
await t.ev(()=>{document.querySelector('[data-cx=close]').click()});await t.wait(300);
/* ouverture hors recherche : seulement ce qui reste à traiter */
await t.ev(()=>{const u=BLDSHARE.D.units.find(x=>x.n==='Boyz');CXDBG.raw.cxOpen({t:'unit',id:u.id});draw()});await t.wait(500);
const vis=await t.ev(()=>{const L=[...document.querySelectorAll('#cxed details.cxwin')].map(d=>({k:d.dataset.cxo,shown:getComputedStyle(d).display!=='none',warn:/⚠/.test(d.querySelector('summary').textContent)}));return L});
t.ok('W2. hors recherche : une section n\'est visible que si elle a quelque chose à traiter ('+vis.map(x=>x.k+(x.shown?'+':'-')).join(' ')+')',vis.every(x=>x.shown===x.warn),vis);
t.ok('W2b. un bouton « 🔎 Voir tout ce qui est possible » est proposé',await t.ev(()=>/Voir tout ce qui est possible/.test(document.getElementById('cxed').textContent)));
await t.ev(()=>{document.querySelector('#cxed [data-cx=showall]').click()});await t.wait(300);
const all2=await t.ev(()=>[...document.querySelectorAll('#cxed details.cxwin')].every(d=>getComputedStyle(d).display!=='none'));
t.ok('W2c. « Voir tout » montre toutes les sections de la fiche',all2);
await t.ev(()=>{document.querySelector('[data-cx=close]').click()});await t.wait(300);
/* section = fenêtre au-dessus */
await open('Boyz');
await t.ev(()=>{document.querySelector('#cxed details[data-cxo=w] summary').click()});await t.wait(300);
const win=await t.ev(()=>{const d=document.querySelector('#cxed details[data-cxo=w]'),r=d.getBoundingClientRect();return{open:d.open,pos:getComputedStyle(d).position,full:r.width>=innerWidth-2&&r.height>=innerHeight-2,back:!!d.querySelector('[data-cx=dclose]')}});
t.ok('W3. toucher une ligne ouvre sa fenêtre plein écran par-dessus la fiche, avec « ← Retour à la fiche »',win.open&&win.pos==='fixed'&&win.full&&win.back,win);
await t.ev(()=>document.querySelector('#cxed details[data-cxo=w] [data-cx=dclose]').click());await t.wait(300);
const back=await t.ev(()=>!document.querySelector('#cxed details[data-cxo=w]').open);
t.ok('W4. « Retour à la fiche » referme la fenêtre',back);
/* traduction déjà confirmée non présentée hors recherche */
await t.ev(()=>{window.__cxall=0;CXDBG.raw.CXS.ed.all=false;draw()});
const hid=await t.ev(()=>{return typeof window.CXHIDE==='function'&&window.CXHIDE()===true});
t.ok('W5. hors recherche, les traductions déjà confirmées ne sont pas présentées',hid);
await t.end()})();
