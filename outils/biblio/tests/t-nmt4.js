/* TEST — traducteur neuronal : intégration dans L'Administratum (carte de gestion + blocs dans les éditeurs) */
const H=require('./eqh.js');
(async()=>{const t=await H.start(process.argv[2]);console.log('TEST NMT 4 — intégration Administratum');
await t.p.setViewportSize({width:390,height:800});
await t.ev(()=>{window.NMT_BASE='http://localhost:8765/nmt/'});
await t.ev(()=>{document.querySelectorAll('.ov,.bib-ov').forEach(e=>e.remove());tab='ctr';draw()});await t.wait(800);
await t.ev(()=>{const d=document.querySelector('details[data-cxod="nmt"]');if(d)d.open=true});await t.wait(300);
const c1=await t.ev(()=>{const c=document.getElementById('nmtcard');return c?c.innerText:null});
t.ok('A1. L\'Administratum contient la carte « Traducteur local » (dans le tiroir existant, pas de menu en plus)',!!c1&&/Traducteur local/i.test(c1),{c1:c1&&c1.slice(0,200)});
t.ok('A2. carte : état « non installé », bouton de téléchargement avec la taille',/non install|Télécharger le modèle \(4\d/i.test(c1||''),{c1:c1&&c1.slice(0,400)});
await t.ev(()=>NMT.install());await t.ev(()=>{CXDBG.raw.cxRedraw();const d=document.querySelector('details[data-cxod="nmt"]');if(d)d.open=true});await t.wait(900);
const c2=await t.ev(()=>{const c=document.getElementById('nmtcard');return c?c.innerText:''});
t.ok('A3. après installation : état « installé », vérifier / supprimer proposés',/install/i.test(c2)&&/Vérifier/.test(c2)&&/Supprimer/.test(c2),{c2:c2.slice(0,400)});
const ov=await t.ev(()=>{const c=document.getElementById('nmtcard');return c.scrollWidth<=c.clientWidth+1&&document.documentElement.scrollWidth<=window.innerWidth+1});
t.ok('A4. aucune barre de défilement horizontale sur 390 px',ov,{});
/* éditeurs réels : règle d'armée et stratagème */
const ed=await t.ev(async()=>{const out={};const rule=(BIB.D.rules||[]).find(x=>x.d&&x.d.length>60);const st=(BIB.D.str||[]).find(x=>x.fx&&x.fx.length>40);
 CXDBG.raw.cxOpen({t:'rule',id:rule.n});CXDBG.raw.cxRedraw();await new Promise(r=>setTimeout(r,300));out.rule=!!document.querySelector('.cxov .nmt[data-nk], #cx .nmt[data-nk], .nmt[data-nk]');
 const b=document.querySelector('.nmt[data-nk] [data-nmt="prop"]');out.btn=!!b;if(b){b.click();await new Promise(r=>setTimeout(r,3500));out.res=(document.querySelector('.nmt[data-nk]')||{}).innerText||''}
 CXDBG.raw.cxOpen({t:'strat',id:st.id});CXDBG.raw.cxRedraw();await new Promise(r=>setTimeout(r,300));out.strat=document.querySelectorAll('.nmt[data-nk]').length;return out});
t.ok('A5. éditeur d\'une règle d\'armée : le bloc « Traduction française » du traducteur est présent sous la description',ed.rule&&ed.btn,{rule:ed.rule,btn:ed.btn});
t.ok('A6. depuis cet éditeur, la proposition s\'affiche avec statut et vérifications',/TRADUCTION|FIABLE|INCERTAINE|À VÉRIFIER/i.test(ed.res||'')&&/✔|⚠|✖/.test(ed.res||''),{res:(ed.res||'').slice(0,400)});
t.ok('A7. éditeur d\'un stratagème : blocs du traducteur présents (effet / moment / restrictions)',ed.strat>=1,{n:ed.strat});
await t.end()})();
