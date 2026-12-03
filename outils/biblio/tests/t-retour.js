/* TEST — flèche « ← retour » : fenêtres (fiche d'unité, sélecteur, bibliothèque, Administratum, aide…) et écrans (liste ouverte, historique). */
const H=require('./eqh.js');
(async()=>{const t=await H.start(process.argv[2]);console.log('TEST RETOUR — flèche ← sur chaque écran et chaque fenêtre');
const u=await t.ev(()=>{const x=BLDSHARE.D.units.find(y=>y.n==='Intercessor Squad')||BLDSHARE.D.units[0];return{id:x.id,fac:x._c,sz:window.EQADM.sz(x)}});
await t.ev(async c=>{S.lists=[];await BLDSHARE.importShared({name:'T',fac:c.fac,fmt:'',limit:5000,dets:[],units:[{lib:c.id,size:c.sz,ch:[],qs:[],ex:{},subs:[]}],miss:0});tab='lists';draw()},u);await t.wait(500);
const st=()=>t.ev(()=>RETOUR.state());
const bkh=()=>t.ev(()=>{const b=document.getElementById('bkh');return !!b&&b.classList.contains('on')&&b.offsetParent!==null});
const click=sel=>t.ev(s=>{const b=document.querySelector(s);if(!b)return false;b.click();return true},sel);
const ovBack=()=>t.ev(()=>{const o=[...document.querySelectorAll('.ov,.bib-ov,#hpov,#encov,.cxov')].filter(r=>!r.closest('#dg')&&r.children.length);return o.map(r=>({cls:r.className||r.id,bk:!!r.querySelector('[data-bk]'),own:[...r.querySelectorAll('.mb button,.bib-top button,.top button')].some(b=>/^\s*←|retour/i.test(b.innerText))}))});
/* écran de départ */
t.ok('R1. écran « Mes listes » (niveau principal, vient de l\'accueil) : la flèche ramène à l\'accueil',await bkh()&&(await st()).target==='home',await st());
/* liste ouverte → Mes listes */
await click('[data-act=open]');await t.wait(500);
let s=await st();
t.ok('R2. liste ouverte : la flèche de l\'en-tête est visible et ramène à « Mes listes »',s.tab==='units'&&s.target==='lists'&&await bkh(),s);
/* fiche d'unité ouverte depuis la liste d'armée */
await click('[data-act=view]');await t.wait(500);
let o=await ovBack();
t.ok('R3. fiche d\'unité ouverte depuis la liste : flèche ← en haut à gauche de la fiche',o.length===1&&o[0].bk,o);
t.ok('R4. une seule flèche dans l\'en-tête de la fenêtre ; la flèche de l\'en-tête de l\'appli est masquée derrière la fenêtre',(await t.ev(()=>document.querySelectorAll('#md [data-bk]').length))===1&&!(await bkh()),{});
const ov=await t.ev(()=>{const m=document.querySelector('#md .mb');return m.scrollWidth<=m.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1});
t.ok('R5. 390 px : la barre de titre ne déborde pas',ov,{});
await click('#md [data-bk]');await t.wait(400);
o=await ovBack();s=await st();
t.ok('R6. clic sur ← : la fiche se ferme et on retrouve la liste d\'armée (même écran, même liste)',o.length===0&&s.tab==='units',{o,s});
/* mode modification de la fiche : son propre « ← Retour » existe, pas de doublon */
await click('[data-act=view]');await t.wait(400);await click('#md [data-act=edt]');await t.wait(400);
o=await ovBack();
t.ok('R7. fiche en modification : le « ← Retour » existant est conservé, pas de flèche en double',o.length===1&&o[0].own&&!o[0].bk,o);
await t.ev(()=>{document.querySelectorAll('.ov').forEach(e=>e.remove());ed=null;edit=false;try{modal()}catch(_){}});await t.wait(200);
/* sélecteur d'unités (ajouter une figurine) */
await click('[data-act=npick]');await t.wait(500);
o=await ovBack();
t.ok('R8. sélecteur « Ajouter une figurine » : flèche ←',o.length>=1&&o.every(x=>x.bk||x.own),o);
await click('[data-bk]');await t.wait(300);
t.ok('R9. ← ferme le sélecteur',(await ovBack()).length===0,await ovBack());
/* bibliothèque */
await t.ev(()=>{tab='coll';draw()});await t.wait(300);await click('[data-bib=home]');await t.wait(900);
t.ok('R10. écran de la bibliothèque (page, pas une fenêtre) : la flèche de l\'en-tête ramène à la Collection',(await st()).tab==='bib'&&(await st()).target==='coll'&&await bkh(),await st());
await click('[data-bib=unit]');await t.wait(700);
o=await ovBack();
t.ok('R11. fiche de la bibliothèque ouverte depuis la bibliothèque : flèche ←',o.length>=1&&o.every(x=>x.bk||x.own),o);
await t.ev(()=>{document.querySelectorAll('.bib-ov,#bibm,#bibp').forEach(e=>e.remove())});
/* Administratum */
await t.ev(id=>{document.querySelectorAll('.ov,.bib-ov').forEach(e=>e.remove());tab='ctr';draw();CXDBG.raw.cxOpen({t:'unit',id});CXDBG.raw.cxRedraw()},u.id);await t.wait(500);
o=await ovBack();
t.ok('R12. éditeur de l\'Administratum : flèche ← (ou retour propre)',o.length>=1&&o.every(x=>x.bk||x.own),o);
if(o.length){await click('.cxov [data-bk],[data-bk]');await t.wait(400);t.ok('R13. ← ferme l\'éditeur de l\'Administratum',(await ovBack()).length===0,await ovBack())}
/* historique des écrans */
await t.ev(()=>{tab='coll';draw()});await t.wait(300);await t.ev(()=>{tab='paint';draw()});await t.wait(300);
s=await st();
t.ok('R14. écrans principaux : la flèche ramène à l\'écran précédent (Peinture → Collection)',s.target==='coll'&&await bkh(),s);
await click('#bkh');await t.wait(400);s=await st();
t.ok('R15. clic sur la flèche de l\'en-tête : on est revenu à la Collection',s.tab==='coll',s);
let n=0;while(await bkh()&&n<10){await click('#bkh');await t.wait(300);n++}s=await st();
t.ok('R16. en appuyant sur la flèche à chaque écran, on remonte jusqu\'à l\'accueil (en '+n+' appuis) ; sur l\'accueil la flèche disparaît',s.tab==='home'&&!(await bkh())&&n<=8,{s,n});
/* débordement général */
t.ok('R17. aucun débordement horizontal de la page',await t.ev(()=>document.documentElement.scrollWidth<=innerWidth+1),{});
await t.end()})();
