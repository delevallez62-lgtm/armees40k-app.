const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await ctx.route(/^https?:\/\/(?!localhost)/,r=>r.abort());const p=await ctx.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__dr=1});
await p.goto('http://localhost:8765/'+process.argv[2]);await p.waitForTimeout(3500);
const ok=(n,c,x)=>console.log((c?'✅ ':'❌ ')+n,c?'':JSON.stringify(x));const ev=(f,a)=>p.evaluate(f,a),wait=t=>p.waitForTimeout(t);
/* 1. arme à la fois de tir et de mêlée (Seigneur Lokhust : bâton de lumière) */
await ev(async()=>{await BIB.init();window.__majPop=1;document.querySelectorAll('#encov,.bib-ov,.ov').forEach(e=>e.remove());S.lists=[];const D=BLDSHARE.D;const I=D.units.find(u=>u.n==='Lokhust Destroyers'),C=D.units.find(u=>u.n==='Lokhust Lord');
 await BLDSHARE.importShared({name:'Nec',fac:'necrons',fmt:'',limit:2000,dets:[],units:[{lib:I.id,size:3,ch:[],qs:[],ex:{},subs:[{k:0,lib:C.id}]}],miss:0});BLDSTATE.scr='edit';BLDSTATE.step='3';tab='bld';draw()});
await wait(500);
await ev(()=>document.querySelector('[data-bld="edsub"]').click());await wait(600);
// retire tout puis choisit uniquement le bâton de lumière
const names=await ev(()=>[...document.querySelectorAll('[data-bld="wq"]')].map(x=>x.dataset.k+'|'+x.dataset.d));
await ev(()=>{[...document.querySelectorAll('[data-bld="wq"]')].filter(x=>+x.dataset.d<0).forEach(x=>x.click())});await wait(200);
await ev(()=>{const x=[...document.querySelectorAll('[data-bld="wq"]')].find(e=>/Bâton de lumière/.test(e.dataset.k)&&+e.dataset.d>0);if(x)x.click()});await wait(300);
await ev(()=>document.querySelector('[data-bld="ok"]').click());await wait(800);
const w=await ev(()=>S.lists[0].units[0].subs[0].weapons.map(x=>x.name+'|'+(/m[êe]l/i.test(x.range||'Mêlée')?'m':'t')));
ok('le bâton de lumière garde ses deux profils (tir ET mêlée)',w.filter(x=>/Bâton de lumière/.test(x)).length===2&&w.some(x=>/\|t$/.test(x))&&w.some(x=>/\|m$/.test(x)),{w,names});
await ev(()=>{S.cur=S.lists[0].id;tab='units';draw()});await wait(400);
await ev(()=>document.querySelector('.ldc').click());await wait(600);
const t=await ev(()=>document.querySelector('#md .pn').innerText);
ok('la fiche affiche les armes à distance ET de corps à corps',/ARMES À DISTANCE[\s\S]*Bâton de lumière[\s\S]*ARMES DE CORPS À CORPS[\s\S]*Bâton de lumière/.test(t),t.slice(0,400));
/* 2. pas de pop-up « dépasse » quand la modification ne change pas les points */
await ev(async()=>{document.querySelectorAll('#md .ov').forEach(e=>e.remove());S.lists=[];const D=BLDSHARE.D;const I=D.units.find(u=>u.n==='Intercessor Squad'),C=D.units.find(u=>u.n==='Captain');
 await BLDSHARE.importShared({name:'Limite',fac:'space-marines',fmt:'',limit:100,dets:[],units:[{lib:I.id,size:5,ch:[],qs:[],ex:{},subs:[{k:0,lib:C.id}]}],miss:0});BLDSTATE.cfg=null;BLDSTATE.scr='edit';BLDSTATE.step='3';tab='bld';draw()});
await wait(500);
const pts0=await ev(()=>S.lists[0].units[0].pts+S.lists[0].units[0].subs[0].pts);
await ev(()=>document.querySelector('[data-bld="edsub"]').click());await wait(500);
await ev(()=>document.querySelector('[data-bld="fig"]').click());await wait(400);await ev(()=>{document.querySelectorAll('details.bld-dr').forEach(d=>d.open=true)});await wait(150);
await ev(()=>{const x=[...document.querySelectorAll('[data-bld="figo"]')].find(e=>!e.disabled&&!e.classList.contains('on'));if(x)x.click()});await wait(300);
await ev(()=>document.querySelector('[data-bld="figback"]').click());await wait(300);
await ev(()=>document.querySelector('[data-bld="ok"]').click());await wait(800);
const pop=await ev(()=>/Unité non conforme|dépass/i.test(document.body.innerText.split('Mes armées')[0]+[...document.querySelectorAll('.ov,.bib-ov,#bpop,[class*=pop]')].map(e=>e.innerText).join(' ')));
const pts1=await ev(()=>S.lists[0].units[0].pts+S.lists[0].units[0].subs[0].pts);
ok('changement d\'arme sans effet sur les points : pas de pop-up « dépasse »',pts0===pts1&&!pop&&await ev(()=>S.lists[0].units[0].subs[0].cfg.figs.some(f=>Object.keys(f.c||{}).length)),{pts0,pts1,pop});
await b.close()})();
