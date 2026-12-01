const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await ctx.route(/^https?:\/\/(?!localhost)/,r=>r.abort());const p=await ctx.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:8765/'+process.argv[2]);await p.waitForTimeout(3500);
const ok=(n,c,x)=>console.log((c?'✅ ':'❌ ')+n,c?'':JSON.stringify(x));const w=t=>p.waitForTimeout(t);
await p.evaluate(()=>{document.querySelectorAll('#bibp,#encov').forEach(e=>e.remove());tab='mis';draw()});await w(400);
await p.evaluate(()=>document.querySelectorAll('details.cmp').forEach(d=>d.open=true));await p.click('[data-x=fnew]',{timeout:5000});await w(300);await p.fill('#gxo [data-f=nm]','Dossier test');await p.click('[data-x=fsave]');await w(400);

await p.evaluate(()=>{const f=[...document.querySelectorAll('[data-x=ftog]')].pop();f.click()});await w(300);await p.click('[data-x=msnew]');await w(400);
await p.click('[data-x=msline]');await w(200);await p.click('[data-x=msline]');await w(200);await p.click('[data-x=msline]');await w(200);await p.click('[data-x=msline]');await w(200);
const n=await p.evaluate(()=>document.querySelectorAll('#gxo [data-l]').length);ok('missions : plus de 3 lignes de points ('+n+')',n===5,n);
await p.click('[data-x=d2add]');await w(200);await p.fill('#gxo [data-d2="0"]','Description en plus');await p.click('[data-x=msldel][data-i="1"]');await w(200);
const st=await p.evaluate(()=>({l:document.querySelectorAll('#gxo [data-l]').length,d2:(document.querySelector('#gxo [data-d2="0"]')||{}).value}));ok('   ligne supprimée, description supplémentaire gardée',st.l===4&&st.d2==='Description en plus',st);
await p.fill('#gxo [data-l="1"]','Autre moyen de marquer');await p.click('[data-x=mssave]');await w(400);
const sv=await p.evaluate(()=>{const c=S.mx.cms.slice(-1)[0];const b=(window.__msd||[]).find(x=>x.id===c.id);return{lines:c.lines.length,tx:c.lines[1].tx,d2:c.d2,built:b?b.cond.length:null,d:b?b.d:null}});
ok('   enregistré : 4 lignes (2 renseignées) + description supplémentaire dans la mission jouable',sv.lines===4&&sv.tx==='Autre moyen de marquer'&&sv.built===2&&/Description en plus/.test(sv.d||''),sv);
/* cartes secondaires */
await p.evaluate(()=>{tab='mis';draw()});await w(300);await p.evaluate(()=>{document.querySelectorAll('#gxo,.gx').forEach(e=>{})});

await p.evaluate(()=>{document.querySelectorAll('[data-gx=close]').forEach(x=>x.click())});await w(200);
await p.evaluate(()=>{document.querySelectorAll('[data-x=mtab]')[1].click()});await w(300);
await p.evaluate(()=>{document.querySelectorAll('details.cmp').forEach(d=>d.open=true)});
await p.click('[data-x=fnew]');await w(300);await p.fill('#gxo [data-f=nm]','Dossier sec');await p.click('[data-x=fsave]');await w(400);
await p.evaluate(()=>{const f=[...document.querySelectorAll('[data-x=ftog]')].pop();f.click()});await w(300);
await p.click('[data-x=sxnew]');await w(400);
await p.click('[data-x=sxmore]');await w(200);await p.click('[data-x=sxmore]');await w(200);await p.click('[data-x=d2add]');await w(200);
await p.fill('#gxo [data-f=tx]','Premier moyen');await p.fill('#gxo [data-xl="0"]','Deuxième moyen');await p.fill('#gxo [data-xlp="0"]','4');await p.fill('#gxo [data-d2="0"]','Note en plus');
await p.click('[data-x=sxmdel][data-i="1"]');await w(200);
const e1=await p.evaluate(()=>({x:document.querySelectorAll('#gxo [data-xl]').length,v:document.querySelector('#gxo [data-xl="0"]').value,d2:document.querySelector('#gxo [data-d2="0"]').value}));
ok('secondaires : lignes de points et descriptions supplémentaires (ajout/suppression)',e1.x===1&&e1.v==='Deuxième moyen'&&e1.d2==='Note en plus',e1);
await p.click('[data-x=sxsave]');await w(400);
const s2=await p.evaluate(()=>{const c=S.mx.csx.slice(-1)[0];return{more:c.more&&c.more.length,pts:c.more&&c.more[0].pts,d2:c.d2}});
ok('   enregistré dans la carte',s2.more===1&&s2.pts===4&&s2.d2&&s2.d2[0]==='Note en plus',s2);
await b.close()})()
