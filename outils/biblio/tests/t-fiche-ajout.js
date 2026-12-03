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
/* le profil « Warbiker » est maintenant complété par BSData : on le retire pour simuler un profil absent */
await ev(()=>{BLDSHARE.D.units.filter(x=>x.n==='Warbikers').forEach(u=>{u.pr=(u.pr||[]).filter(p=>!p._bsd)});return 1});
await open('Orks','warbiker',"Motards");
const t3=await ev(()=>document.querySelector('.bld-fi')?document.querySelector('.bld-fi').innerText:'');
ok('profil manquant dans les données (Warbikers) : signalé, pas masqué',/absent des données/.test(t3),t3.slice(0,200));
// 3b. Boyz : stats fournies (Boy PV1 + Boss Nob PV3) ajoutées à la bibliothèque, plus d'avertissement
await open('Orks','boyz',"Boyz");
const t3b=await ev(()=>document.querySelector('.bld-fi')?document.querySelector('.bld-fi').innerText.replace(/\n+/g,' '):'');
ok('Boyz : profils Boy (PV 1) et Nob (PV 3) présents, sans avertissement',!/absent des données/.test(t3b)&&/Boy/.test(t3b)&&/PV 1/.test(t3b.replace(/\s+/g,' '))||(/PV\s*1\b/.test(t3b)&&/PV\s*3\b/.test(t3b)),t3b.slice(0,260));
// 4. profils de la fiche de collection conservés à l'ajout
await ev(()=>{const D=BLDSHARE.D;S.coll['rtest']={ref:'rtest',name:'Boyz maison',stats:{M:'6"',E:'5',SV:'5+',PV:'1',CD:'7+',CO:'2'},weapons:[],equip:'',apt:'',kw:'',fkw:'Orks',text:[],xab:[],mdl:[],pts:85,nb:10,fac:'',subs:[{label:'Nob',name:'Nob de la bande',ref:'rtest-nob',stats:{M:'6"',E:'5',SV:'4+',PV:'3',CD:'7+',CO:'2'},weapons:[],equip:'',apt:'',kw:'',text:[],xab:[],mdl:[],pts:0,nb:1}]}});
await open('Orks','boyz maison',"Boyz maison").catch(()=>{});
const t4=await ev(()=>{const c=BLDSTATE.cfg;return{cfg:!!c,subs:c&&(c.subs||[]).map(s=>s.name),fiche:document.querySelector('.bld-fi')?document.querySelector('.bld-fi').innerText.slice(0,160):''}});
ok('profil d\'accompagnement de la fiche de collection repris à l\'ajout',t4.cfg&&(t4.subs||[]).includes('Nob de la bande')&&/Nob de la bande/.test(t4.fiche),t4);
// 5. fiche issue d'un import PDF (Boyz + Boss Nob) : les deux profils sont visibles à l'ajout et dans la fiche de la liste
await ev(()=>{S.coll['rpdf']={ref:'rpdf',name:'Boyz pdf',stats:{M:'6"',E:'5',SV:'5+',PV:'1',CD:'7+',CO:'2'},weapons:[],equip:'',apt:'',kw:'',fkw:'Orks',text:[],xab:[],mdl:[{n:'Boyz',eq:'',st:{M:'6"',E:'5',SV:'5+',PV:'1',CD:'7+',CO:'2'}},{n:'Boss Nob',eq:'',st:{M:'6"',E:'5',SV:'5+',PV:'3',CD:'7+',CO:'2'}}],pts:85,nb:10,subs:[]}});
await open('Orks','boyz pdf',"Boyz pdf").catch(()=>{});
const t5=await ev(()=>document.querySelector('.bld-fi')?document.querySelector('.bld-fi').innerText:'');
ok('fiche issue d\'un import PDF : le Boss Nob est visible à l\'ajout',/Boss Nob/.test(t5)&&!/absent des données/.test(t5),t5.slice(0,200));
// 6. unité de la bibliothèque à deux profils : visibles aussi dans la fiche de la liste
await ev(async()=>{S.lists=[];const D=BLDSHARE.D;const u=D.units.find(x=>x.n==='Breaka Boyz');await BLDSHARE.importShared({name:'B',fac:'orks',fmt:'',limit:5000,dets:[],units:[{lib:u.id,size:10,ch:[],qs:[],ex:{},subs:[]}],miss:0});S.cur=S.lists[0].id;BLDSTATE.cfg=null;BLDSTATE.scr='edit';tab='units';draw()});await wait(400);
await ev(()=>document.querySelector('.hv').click());await wait(400);
const t6=await ev(()=>document.querySelector('#md .pn').innerText);
ok('fiche de la liste (unité de la bibliothèque à deux profils) : Breaka Boy et Nob',/Nob/.test(t6)&&/Breaka Boy/i.test(t6),t6.slice(0,300));
// 7. fiche de bibliothèque déjà créée avec l'ancien profil (Nob PV 3) : mise à jour avec le profil Boy ajouté
const mig=await ev(async()=>{const D=BLDSHARE.D,u=D.units.find(x=>x.n==='Boyz');S.coll['rmig']={ref:'rmig',name:'Boyz',stats:{M:'6"',E:'5',SV:'5+',PV:'3',CD:'7+',CO:'2'},weapons:[],equip:'',apt:'',kw:'',fkw:'Orks',text:[],xab:[],mdl:[],pts:85,nb:0,subs:[],fromLib:1};BIB.LB().links['rmig']={id:u.id,h:u.h,v:'x',at:1,prof:0,applied:[],stale:false};try{BIBSNAP()}catch(e){}
 const m=S.coll['rmig'];return{pv:m.stats.PV,mdl:(m.mdl||[]).map(x=>x.n+':'+(x.st&&x.st.PV))}});
ok('fiche Boyz déjà créée : profil Boy (PV 1) appliqué sans toucher aux fiches modifiées',mig.pv==='1'&&mig.mdl.length===2,mig);
const nm=await ev(()=>{const D=BLDSHARE.D,u=D.units.find(x=>x.n==='Boyz');S.coll['rmig2']={ref:'rmig2',name:'Boyz',stats:{M:'6"',E:'5',SV:'5+',PV:'2',CD:'7+',CO:'2'},weapons:[],equip:'',apt:'',kw:'',fkw:'Orks',text:[],xab:[],mdl:[],pts:85,nb:0,subs:[],fromLib:1};BIB.LB().links['rmig2']={id:u.id,h:u.h,v:'x',at:1,prof:0,applied:[],stale:false};try{BIBSNAP()}catch(e){}return S.coll['rmig2'].stats.PV});
ok('fiche modifiée à la main (PV 2) : conservée',nm==='2',nm);
// 3c. stats fournies (Kommandos, Crisis…) : profils présents, plus d'avertissement
await open('Orks','kommando',"Kommandos");
const t3c=await ev(()=>document.querySelector('.bld-fi')?document.querySelector('.bld-fi').innerText.replace(/\s+/g,' '):'');
ok('Kommandos : Kommando (PV 1) et Nob (PV 3) présents, sans avertissement',!/absent des données/.test(t3c)&&/PV 1/.test(t3c)&&/PV 3/.test(t3c),t3c.slice(0,260));
// 8. avertissement à l'étape « Vérifier » : unité dont le profil d'un type de figurine manque (Kommandos)
const w8=await ev(async()=>{S.lists=[];const D=BLDSHARE.D,u=D.units.find(x=>x.n==='Warbikers');await BLDSHARE.importShared({name:'K',fac:'orks',fmt:'',limit:5000,dets:[],units:[{lib:u.id,size:10,ch:[],qs:[],ex:{},subs:[]}],miss:0});BLDSTATE.cfg=null;BLDSTATE.scr='edit';BLDSTATE.step='4';tab='bld';draw();return 1});await wait(500);
const t8=await ev(()=>{const r=BIBLCK.run(S.lists[0]);return r.sec.flatMap(s=>s.items).filter(x=>x.lv==='warn'&&/absentes de la bibliothèque/.test(x.t)).map(x=>x.u+' : '+x.t)});
ok('étape « Vérifier » : avertissement quand une unité n\'a pas les stats d\'un type de figurine',t8.length===1&&/Warbiker/.test(t8[0]),t8);
await b.close()})();
