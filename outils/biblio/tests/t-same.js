/* TEST — règle BSData « toutes les figurines ont la même arme » (Factionnaires / Lychguard) : on peut revenir à l'arme de base, appliqué à toutes les figurines. */
const H=require('./eqh.js');
(async()=>{const t=await H.start(process.argv[2]);console.log('TEST MÊME ARME POUR TOUTES (Factionnaires)');
await t.ev(async()=>{await BIB.init();window.__majPop=1;S.lists=[];const u=BLDSHARE.D.units.find(x=>x.n==='Lychguard');
 await BLDSHARE.importShared({name:'N',fac:'necrons',fmt:'',limit:5000,dets:[],units:[{lib:u.id,size:5,ch:[],qs:[],ex:{},subs:[]}],miss:0});BLDSTATE.scr='edit';BLDSTATE.step='3';tab='bld';draw()});await t.wait(500);
await t.ev(()=>document.querySelector('[data-bld="edit"]').click());await t.wait(500);
await t.ev(()=>document.querySelector('[data-bld="fig"]').click());await t.wait(500);
await t.ev(()=>document.querySelectorAll('details.bld-dr').forEach(d=>d.open=true));
await t.ev(()=>document.querySelector('[data-bld=figo]').click());await t.wait(500);
await t.ev(()=>document.querySelector('[data-bld=figtwin]').click());await t.wait(600);
await t.ev(()=>{document.querySelectorAll('details.bld-dr').forEach(d=>d.open=true)});
await t.ev(()=>document.querySelector('[data-bld=figbase]').click());await t.wait(700);
const txt=await t.ev(()=>document.body.innerText);
t.ok('S1. plus de fenêtre « Retour impossible » en anglais',!/Retour impossible|must have the same weapons/.test(txt),txt.slice(0,100));
const ts=await t.ev(()=>(document.querySelector('#ts')||{}).innerText||'');
t.ok('S2. le retour à l\'arme de base est appliqué aux 5 figurines, avec explication en français',/même arme/.test(ts)&&/5 figurines/.test(ts),ts);
await t.end()})();
