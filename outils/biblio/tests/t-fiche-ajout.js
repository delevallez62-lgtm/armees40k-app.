const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await ctx.route(/^https?:\/\/(?!localhost)/,r=>r.abort());const p=await ctx.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.addInitScript(()=>{window.__dr=1});
await p.goto('http://localhost:8765/'+process.argv[2]);await p.waitForTimeout(3500);
const ok=(n,c,x)=>console.log((c?'✅ ':'❌ ')+n,c?'':JSON.stringify(x));const ev=(f,a)=>p.evaluate(f,a),wait=t=>p.waitForTimeout(t);
const open=async(fac,q,name)=>{await ev(async([fac])=>{await BIB.init();window.__majPop=1;document.querySelectorAll('.ov,.bib-ov,#encov').forEach(e=>e.remove());tab='bld';BLDSTATE.scr='home';BLDSTATE.cfg=null;draw()},[fac]);await wait(250);
 await ev(([fac])=>{document.getElementById('bldn').value='T';const f=document.getElementById('bldfac');f.value=[...f.options].find(o=>o.text===fac).value;document.getElementById('bldlim').value='2000'},[fac]);
 await ev(()=>document.querySelector('[data-bld="create"]').click());await wait(300);
 await ev(()=>{const t=document.querySelector('[data-bld="step"][data-s="3"]');if(t)t.click()});await wait(200);
 await ev(()=>document.querySelector('[data-bld="add"]').click());await wait(250);
 await ev(q=>{const i=document.getElementById('bldq');i.value=q;i.dispatchEvent(new Event('input',{bubbles:true}))},q);await wait(350);
 await ev(n=>{const c=[...document.querySelectorAll('#bldm .bld-c')].find(x=>x.querySelector('b').innerText===n);c.click()},name);await wait(500)};
// 1. fiche réelle au clic sur l'unité du catalogue
await open('Space Marines','intercessor',"Escouade d'Intercessors");
const t1=await ev(()=>document.body.innerText);
ok('clic sur une unité du catalogue : fiche réelle (stats + armes de base)',/FICHE DE L.UNITÉ/.test(t1)&&/\bM\b[\s\S]{0,20}6/.test(t1)&&/ARMES À DISTANCE/.test(t1)&&/ARMES DE CORPS À CORPS/.test(t1)&&/Pistolet bolter/.test(t1),t1.slice(0,300));
ok('… avec le choix des équipements juste en dessous',/ÉQUIPEMENT DES FIGURINES/.test(t1)||/Équipement/.test(t1),0);
// 2. unité à plusieurs profils : tous visibles
await open('Orks','breaka',"Breaka Boyz");
const t2=await ev(()=>document.querySelector('.bld-fi')?document.querySelector('.bld-fi').innerText:'');
ok('unité à deux profils (Breaka Boy + Nob) : les deux profils sont visibles',/Nob/.test(t2)&&(t2.match(/\bM\b/g)||[]).length>=2,t2.slice(0,200));
// 3. profil de modèle absent des données : signalé
await open('Orks','boyz',"Boyz");
const t3=await ev(()=>document.querySelector('.bld-fi')?document.querySelector('.bld-fi').innerText:'');
ok('profil manquant dans les données (Boy) : signalé, pas masqué',/absent des données/.test(t3),t3.slice(0,200));
// 4. profils de la fiche de collection conservés à l'ajout
await ev(()=>{const D=BLDSHARE.D;S.coll['rtest']={ref:'rtest',name:'Boyz maison',stats:{M:'6"',E:'5',SV:'5+',PV:'1',CD:'7+',CO:'2'},weapons:[],equip:'',apt:'',kw:'',fkw:'Orks',text:[],xab:[],mdl:[],pts:85,nb:10,fac:'',subs:[{label:'Nob',name:'Nob de la bande',ref:'rtest-nob',stats:{M:'6"',E:'5',SV:'4+',PV:'3',CD:'7+',CO:'2'},weapons:[],equip:'',apt:'',kw:'',text:[],xab:[],mdl:[],pts:0,nb:1}]}});
await open('Orks','boyz maison',"Boyz maison").catch(()=>{});
const t4=await ev(()=>{const c=BLDSTATE.cfg;return{cfg:!!c,subs:c&&(c.subs||[]).map(s=>s.name),fiche:document.querySelector('.bld-fi')?document.querySelector('.bld-fi').innerText.slice(0,160):''}});
ok('profil d\'accompagnement de la fiche de collection repris à l\'ajout',t4.cfg&&(t4.subs||[]).includes('Nob de la bande')&&/Nob de la bande/.test(t4.fiche),t4);
await b.close()})();
