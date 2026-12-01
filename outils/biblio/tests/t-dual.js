const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await ctx.route(/^https?:\/\/(?!localhost)/,r=>r.abort());const p=await ctx.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__dr=1});
await p.goto('http://localhost:8765/'+process.argv[2]);await p.waitForTimeout(3500);
const ok=(n,c,x)=>console.log((c?'✅ ':'❌ ')+n,c?'':JSON.stringify(x));const ev=(f,a)=>p.evaluate(f,a),wait=t=>p.waitForTimeout(t);
const L=await ev(async()=>{await BIB.init();window.__majPop=1;return BLDDUAL()});
console.log('unités avec une arme au même nom en tir et en mêlée :',L.length);
ok('à la sélection, chaque arme double garde ses deux profils (tir + mêlée)',L.every(x=>!x.miss.length),L.filter(x=>x.miss.length).slice(0,5));
const o2=await ev(()=>BLDDUAL2());ok('options d\'armement donnant une arme double : les deux profils sont gardés ('+o2.checked+' options testées)',o2.bad.length===0&&o2.checked>0,o2.bad.slice(0,5));
/* affichage de la fiche (corps de la fenêtre) : on enregistre l'unité (ou le meneur) comme dans l'appli, puis on ouvre sa fiche */
const bad=[];let n=0,verif=0;
for(const u of L){
 await ev(async(u)=>{document.querySelectorAll('#md .ov,.ov').forEach(e=>e.remove());S.lists=[];const D=BLDSHARE.D;const C=D.units.find(x=>x.n==='Captain');
  const spec=u.char?{lib:C.id,size:1,ch:[],qs:[],ex:{},subs:[{k:0,lib:u.id}]}:{lib:u.id,size:u.size,ch:[],qs:u.qs,ex:{},subs:[]};
  const f=D.units.find(x=>x.id===u.id);const fac='space-marines';
  await BLDSHARE.importShared({name:'D',fac,fmt:'',limit:5000,dets:[],units:[spec],miss:0});S.cur=S.lists[0].id;BLDSTATE.cfg=null;tab='units';draw()},u);
 await wait(120);
 // le meneur/l'unité testé : sa fiche = carte meneur si char, sinon première carte
 await ev((c)=>{const el=c?document.querySelector('.ldc'):document.querySelector('.hv:not(.ldc)');if(el)el.click()},u.char);await wait(150);
 const t=await ev(()=>{const m=document.querySelector('#md .pn');return m?m.innerText:''});
 const ia=t.indexOf('ARMES À DISTANCE'),ib=t.indexOf('ARMES DE CORPS À CORPS');
 const eqd=await ev((ch)=>{const x=S.lists[0].units[0],s=ch?x.subs[0]:x;return (s.weapons||[]).map(w=>w.name.toLowerCase().replace(/[’']/g,"'"))},u.char);const has=u.dups.filter(d=>eqd.filter(w=>w.includes(d.fr.toLowerCase().replace(/[’']/g,"'"))).length>=2);if(!has.length)continue;if(ia<0||ib<0){bad.push({u:u.n,why:'sections absentes'});continue}
 const dist=ia<ib?t.slice(ia,ib):t.slice(ia),mel=ia<ib?t.slice(ib):t.slice(ib,ia);
 const eq=await ev((ch)=>{const x=S.lists[0].units[0],s=ch?x.subs[0]:x;return (s.weapons||[]).map(w=>w.name.toLowerCase())},u.char);u.dups.filter(d=>eq.filter(w=>w.replace(/[’']/g,"'").includes(d.fr.toLowerCase().replace(/[’']/g,"'"))).length>=2).forEach(d=>{verif++;const k=d.fr.toLowerCase().replace(/[’']/g,"'");const f=s=>s.toLowerCase().replace(/[’']/g,"'").includes(k);if(!(f(dist)&&f(mel)))bad.push({u:u.n,arme:d.fr,distance:f(dist),melee:f(mel)})});n++}

ok('la fiche affiche chaque arme double équipée dans « à distance » ET « corps à corps » ('+verif+' armes doubles, '+n+' unités)',bad.length===0,bad.slice(0,8));
await b.close()})();
