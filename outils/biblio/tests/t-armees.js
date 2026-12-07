const {chromium}=require('playwright');const http=require('http'),fs=require('fs');
const S=process.env.SC+'/';const vp=process.argv[2]==='pc'?{width:1280,height:800}:{width:390,height:844};
const st={lists:[{id:"l1",name:"Nécrons Compétitif V11",units:[{ref:"u1",name:"Guerriers nécrons",size:10,pts:180}],dets:[],strats:[],total:2000},{id:"l2",name:"Anti-Custodes",units:[{ref:"u1",name:"Guerriers nécrons",size:10}],dets:[],strats:[],total:2000},{id:"l3",name:"Waaagh rapide",units:[{ref:"u2",name:"Boyz",size:10}],dets:[],strats:[],total:1000}],
 coll:{u1:{ref:"u1",name:"Guerriers nécrons",pts:180,nb:2,fac:"f1",stats:{},weapons:[],kw:"",equip:"",apt:"",text:[]},u2:{ref:"u2",name:"Boyz",pts:80,nb:3,fac:"f2",stats:{},weapons:[],kw:"",equip:"",apt:"",text:[]}},
 fac:[{id:"f1",name:"Nécrons",banner:""},{id:"f2",name:"Orks",banner:""}],cur:"",ban:{},imgs:{}};
http.createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(fs.readFileSync('armees.html'))}).listen(0,async function(){
const b=await chromium.launch();const ctx=await b.newContext({viewport:vp});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log('ERR',e.stack.slice(0,500))});
await ctx.addInitScript(s=>{localStorage.setItem('armees40k',JSON.stringify(s))},st);
await p.goto('http://localhost:'+this.address().port+'/');await p.waitForTimeout(1800);
const closeAll=()=>p.evaluate(()=>{document.querySelectorAll('.ov').forEach(o=>o.remove());[...document.querySelectorAll('button')].filter(b=>b.innerText.trim()==='Fermer').forEach(b=>b.click())});
await closeAll();
await p.evaluate(()=>document.querySelector('#gbn [data-tab="lists"],#nav [data-tab="lists"]').click());await p.waitForTimeout(900);await closeAll();await p.waitForTimeout(300);

const R=[];const ok=(n,c,x)=>{R.push((c?'✅ ':'❌ ')+n+(c?'':' '+JSON.stringify(x||'').slice(0,300)))};
const q=(f,a)=>p.evaluate(f,a);const w=ms=>p.waitForTimeout(ms);
const nl=()=>q(()=>S.lists.length);
const home=async()=>{await q(()=>document.querySelector('#gbn [data-tab="lists"],#nav [data-tab="lists"]').click());await w(600);await closeAll();await q(()=>{const b=document.querySelector('.ar-back');b&&b.click()});await w(250)};
ok('écran Armées : 2 cartes + bouton Ajouter',(await q(()=>[document.querySelectorAll('.ar-fc').length,!!document.querySelector('.ar-add[data-act=fnew]')])).join()==='2,true');
const bar=await q(()=>[...document.querySelectorAll('#gbn button')].map(b=>b.innerText.replace(/\n/g,' ').trim()));
ok('barre du bas exacte : '+bar.join('|'),bar.join('|')==='Accueil|Armées|Mode jeu|Outils|Stats',bar);
await q(()=>document.querySelector('.ar-fc').click());await w(400);await closeAll();
for(const [k,exp] of [['apercu','Mes listes'],['unites','Guerriers'],['listes','Nécrons Compétitif'],['apercu','pts']]){
 await q(k=>{const b=document.querySelector('.ar-ft [data-v="'+k+'"]');b&&b.click()},k);await w(300);
 ok('onglet '+k,(await q(()=>document.querySelector('.ar-d')?.innerText||'')).includes(exp));}
const n0=await nl();
await q(()=>document.querySelector('.ar-ft [data-v=listes]').click());await w(300);
await q(()=>document.querySelector('.ar-lh [data-ar=menu]').click());await w(300);
const acts=await q(()=>[...document.querySelectorAll('.ar-la button')].map(b=>b.innerText));ok('actions de la liste : '+acts.join(' / '),acts.length>=5,acts);

ok('Renommer / Supprimer présents (la duplication de liste n\'existe pas dans l\'appli)',acts.includes('Renommer')&&acts.includes('Supprimer'),acts);
await q(()=>document.querySelector('.ar-ln').click());await w(600);await closeAll();
console.log('onglet après « ouvrir une liste » :',await q(()=>tab));
await home();
await q(()=>{const b=document.querySelector('.ar-back');b&&b.click()});await w(200);await q(()=>document.querySelector('.ar-fc').click());await w(400);
await q(()=>document.querySelector('.ar-add[data-tab=bld]').click());await w(900);await closeAll();
ok('« Créer une liste » ouvre le constructeur',(await q(()=>tab))==='bld',await q(()=>tab));
for(const [lab,sel] of [['Collection','.ar-s[data-tab=coll]'],['Listes','.ar-s[data-v=lists]'],['Optimisation','.ar-s[data-ar=opt]']]){
 await home();await q(s=>{const b=document.querySelector(s);b&&b.click()},sel);await w(700);await closeAll();
 const t=await q(()=>tab);ok('sous-onglet '+lab+' → module « '+t+' »',!!t);}
await home();
await q(()=>{const b=document.querySelector('.ar-s[data-v=fac]');b&&b.click()});await w(300);
await q(()=>document.querySelector('.ar-add[data-act=fnew]').click());await w(500);
ok('« Ajouter une armée » : comportement existant',await q(()=>!!document.querySelector('.ov,.pn,[role=dialog],input,textarea')));
console.log(R.join('\n'));console.log('erreurs JS :',errs.length,errs.slice(0,3));await b.close();process.exit(0)})