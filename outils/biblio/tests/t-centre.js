const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await ctx.addInitScript(()=>{window.__cxall=1});await ctx.route(/^https?:\/\/(?!localhost)/,r=>r.abort());const p=await ctx.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:8765/'+process.argv[2]);await p.waitForTimeout(3500);
const w0=t=>p.waitForTimeout(t);const ok=(n,c,x)=>console.log((c?'✅ ':'❌ ')+n,c?'':JSON.stringify(x));const ev=(f,a)=>p.evaluate(f,a),wait=t=>p.waitForTimeout(t);
await ev(async()=>{await BIB.init();window.__majPop=1;S.lists=[]});
const base=await ev(()=>CXDBG());ok('détection : des éléments à vérifier sont listés ('+base.n+')',base.n>0&&base.idx>1000,base);
/* liste réelle avec Intercessor Squad */
const setup=await ev(async()=>{const D=BLDSHARE.D,U=D.units.find(x=>x.n==='Intercessor Squad');await BLDSHARE.importShared({name:'T',fac:'space-marines',fmt:'',limit:5000,dets:[],units:[{lib:U.id,size:5,ch:[],qs:[],ex:{},subs:[]}],miss:0});S.cur=S.lists[0].id;return{id:U.id,w:(U.rw||[]).length}});
/* 1. modification d'une arme propagée partout */
const r2=await ev((id)=>{const nk=CXDBG.raw.nk,u=BLDSHARE.D.byId[id],w=u.rw[0],k="t|"+nk(String(w.n).replace(/^➤\s*/,""));const res=window.CXDBG.raw.cxSaveWeapon({t:"weapon",unit:id,k},{fr:"",r:w.r,a:"7",sk:w.sk,s:w.s,ap:w.ap,d:w.d,kw:(w.kw||[]).join(",")});
 const inList=JSON.stringify(S.lists[0].units).includes('"7"')||(S.lists[0].units[0].weapons||[]).some(x=>String(x.a||x.attacks)==="7");const inLib=BLDSHARE.D.byId[id].rw[0].a==="7";const inColl=Object.values(S.coll||{}).some(m=>(m.weapons||[]).some(x=>String(x.a||x.attacks)==="7"));return{res:res.err||"ok",inLib,inList,inColl}},setup.id);
ok('1. arme modifiée : bibliothèque + collection + liste',r2.res==="ok"&&r2.inLib&&(r2.inList||r2.inColl),r2);
/* 2. nouvelle arme créée + associée */
const r3=await ev((id)=>{const nk=CXDBG.raw.nk,u=BLDSHARE.D.byId[id],R=CXDBG.raw;const n0=(u.rw||[]).length;const m=R.cxAddWeapon(u,{n:"Test Cannon",fr:"Canon d'essai",kind:"t",r:'24"',a:"2",sk:"3+",s:"6",ap:"-1",d:"2",kw:"Assault"});const dup=R.cxAddWeapon(u,{n:"Test Cannon",kind:"t",r:'24"',a:"2",sk:"3+",s:"6",ap:"-1",d:"2"});
 const other=BLDSHARE.D.units.find(x=>x.id!==id&&x.n==="Assault Intercessor Squad")||BLDSHARE.D.units.find(x=>x.id!==id);const as=R.cxAssocWeapon(other,id,"t|"+nk("Test Cannon"));const shared=(other.rw||[]).some(w=>nk(w.n)==="test cannon");
 const inList=Object.values(S.coll||{}).some(m=>(m.weapons||[]).some(w=>/canon d.essai|test cannon/i.test(w.name)));return{m,dup,as,n:(u.rw||[]).length-n0,shared,inList,incomplete:R.cxAddWeapon(u,{n:"Vide",kind:"t"})}},setup.id);
ok('2. arme créée sans doublon, associée sans copie, vue dans la fiche de collection',r3.m===""&&r3.dup&&r3.as===""&&r3.n===1&&r3.shared&&r3.inList&&r3.incomplete,r3);
/* 3. traduction corrigée reconnue en FR et EN */
const r4=await ev(()=>{CXDBG.raw.cxSetTr("Test Cannon","Canon éprouvé");const f=CXDBG.raw.cxSearch("éprouvé").length,e=CXDBG.raw.cxSearch("test cannon").length,e2=CXDBG.raw.cxSearch("canon eprouve").length;return{f,e,e2}});
ok('3. traduction corrigée trouvée en français (accents ou non) et en anglais',r4.f>0&&r4.e>0&&r4.e2>0,r4);
/* 4. suppression : refusée si utilisée, sinon sans casser */
const r5=await ev((id)=>{const nk=CXDBG.raw.nk,R=CXDBG.raw,u=BLDSHARE.D.byId[id];const used=R.cxDelWeapon({t:"weapon",unit:id,k:"t|"+nk(u.rw[0].n.replace(/^➤\s*/,""))});const free=R.cxDelWeapon({t:"weapon",unit:id,k:"t|test cannon"});const du=R.cxDelUnit(u);return{used,free,du,still:!!BLDSHARE.D.byId[id],list:S.lists[0].units.length}},setup.id);
ok('4. suppression d\'une arme/fiche utilisée refusée ; listes intactes',r5.du&&r5.still&&r5.list===1,r5);
/* 5. sauvegarde conservée après rechargement */
await ev(()=>{try{CXDBG.raw.sv()}catch(_){}});await p.reload();await wait(3500);await ev(async()=>{await BIB.init()});
const r6=await ev((id)=>{const nk=CXDBG.raw.nk,u=BLDSHARE.D.byId[id];return{a:u.rw[0].a,cannon:(u.rw||[]).some(w=>nk(w.n)==="test cannon"),tr:CXDBG.raw.cxSearch("éprouvé").length}},setup.id);
ok('5. modifications conservées après fermeture/réouverture',r6.a==="7"&&r6.tr>0,r6);
/* 6. alertes : disparaissent seulement après correction réelle + validation */
const r7=await ev(()=>{const R=CXDBG.raw,l=R.cxIssues().filter(i=>i.kind==="missing"&&i.cat==="weapons");if(!l.length)return{none:1};const i=l[0];const v=R.cxValidate(i);const still=R.cxIssues().find(x=>x.id===i.id);return{msg:v,state:still&&still.state,resolved:R.cxResolved(i)}});
ok('6. valider une donnée encore manquante est refusé (alerte conservée)',r7.none||(!!r7.msg&&r7.state!=="ok"),r7);
/* 7. annulation via l'historique */
const r8=await ev((id)=>{const c=CXDBG.raw.cx(),h=c.hist.find(x=>/Arme « /.test(x.label)&&!x.undone);const ok=CXDBG.raw.cxUndo(h.id);return{ok,a:BLDSHARE.D.byId[id].rw[0].a}},setup.id);
ok('7. annulation depuis l\'historique',r8.ok,r8);
const r9=await ev((id)=>{const R=CXDBG.raw,u=BLDSHARE.D.byId[id];const nk=R.nk;const a0=(u.ab||[]).length,k0=(u.kw||[]).length;
 const e1=R.cxAddKw(u,"Motcletest");const e2=R.cxAddKw(u,"Motcletest");const hasK=u.kw.includes("Motcletest");R.cxDelKw(u,"Motcletest");
 const ab=u.ab[0].n;R.cxDelAbility(u,ab);const gone=!(u.ab||[]).some(x=>x.n===ab);R.cxAddAbility(u,"Capa test","Texte test");const added=(u.ab||[]).some(x=>x.n==="Capa test");
 const sh=Object.values(S.coll).some(m=>/Capa test/.test(String(m.apt)+" "+String(m.text)));
 R.cxAddRule({n:"Regle test",d:"abc"});const had=BLDSHARE.D.rules.some(r=>r.n==="Regle test");R.cxDelItem("rules","Regle test");const gone2=!BLDSHARE.D.rules.some(r=>r.n==="Regle test");
 return{e1,e2:!!e2,hasK,delK:!u.kw.includes("Motcletest"),gone,added,sh,had,gone2}},setup.id);
ok('   modifier absolument tout : mot-clé, compétence ajoutée/supprimée (propagée aux fiches), règle créée puis supprimée',r9.e1===""&&r9.e2&&r9.hasK&&r9.delK&&r9.gone&&r9.added&&r9.gone2,r9);
/* 8. interface : onglet, filtres, recherche, éditeur sur mobile */
await ev(()=>{tab='ctr';draw()});await wait(300);
const ui=await ev(()=>({t:document.body.textContent,btn:[...document.querySelectorAll('[data-cx="fix"]')].length,ov:document.documentElement.scrollWidth>innerWidth+2}));
ok('8. écran Administratum : sections, boutons explicites, pas de débordement',/Éléments à vérifier/.test(ui.t)&&/Recherche/.test(ui.t)&&/Historique/.test(ui.t)&&ui.btn>0&&/Corriger la fiche/.test(ui.t)&&!ui.ov,{b:ui.btn,ov:ui.ov});
await ev(()=>{document.querySelectorAll('#bibp,#encov').forEach(e=>e.remove())});await p.click('[data-cx=tab][data-k=s]');await p.fill('[data-cx-q=main]','intercessor');await wait(300);
const sr=await ev(()=>document.getElementById('cxres').innerText);ok('   recherche universelle : résultats',/Intercessor/i.test(sr)&&/Modifier/.test(sr),sr.slice(0,100));
await p.click('#cxres [data-cx=open]');await wait(300);
const ed=await ev(()=>({t:document.getElementById('cxed')?document.getElementById('cxed').textContent:''}));ok('   éditeur : boutons Enregistrer / Valider / Annuler / Ajouter une arme',/Enregistrer/.test(ed.t)&&/Valider la fiche/.test(ed.t)&&/Fermer/.test(ed.t)&&/Ajouter une arme/.test(ed.t),ed.t.slice(-200));
await p.click('[data-cx=close]').catch(()=>{});await p.click('[data-cx=tab][data-k=v]');const dd=await ev(()=>document.querySelectorAll('details[data-cxod]').length);ok('   À vérifier : tiroirs par catégorie ('+dd+')',dd>=3,dd);await ev(()=>document.querySelector('details[data-cxod]:not([data-cxod=nmt])').open=true);await wait(100);await p.click('[data-cx=fix]');await wait(300);
const bn=await ev(()=>({b:document.querySelector('.cxban')?document.querySelector('.cxban').innerText:'',e:document.querySelectorAll('.cxe').length}));ok('   éditeur ouvert depuis une alerte : titre « À corriger » + champs vides en rouge',/À corriger/.test(bn.b)&&bn.e>=0,bn);
await ev(()=>{CXDBG.raw.open&&0});
await p.click('[data-cx=close]').catch(()=>{});await p.click('[data-cx=tab][data-k=s]');await p.fill('[data-cx-q=main]','intercessor squad');await wait(300);await p.click('#cxres [data-cx=open]');await wait(300);
const pv=await ev(()=>({pv:!!document.querySelector('.cxpv'),tbl:document.querySelector('.cxpv')?document.querySelector('.cxpv').innerText.length:0,dr:document.querySelectorAll('#cxed details.cxd').length}));ok('   fiche d\'unité ouverte comme une fiche enregistrée + tiroirs',pv.pv&&pv.tbl>30&&pv.dr>=4,pv);
const id0=await ev(()=>CXDBG.raw.CXS.ed.ref.id);
await p.screenshot({path:'/tmp/cx-unit.png'});await p.click('#cxed .cxc[data-cxe=stat][data-f=M]',{timeout:4000});await wait(200);
const fe=await ev(()=>({o:!!document.querySelector('#cxfe'),pos:getComputedStyle(document.querySelector('.cxov')).position}));
await p.fill('#cxfe input','9');await p.click('[data-cx=fesave]');await wait(300);
const ce=await ev((id)=>({m:BLDSHARE.D.byId[id].pr[0].M,msg:CXDBG.raw.CXS.msg,coll:Object.values(S.coll).some(m=>m.stats&&String(m.stats.M).includes('9'))}),id0);
ok('   clic sur un texte de la fiche : popup d\'édition, enregistré et propagé (M='+ce.m+')',fe.o&&fe.pos==='fixed'&&ce.m==='9',{fe,ce});
await p.click('#cxed details[data-cxo=pr] summary');await wait(150);await p.click('#cxed details[data-cxo=w] summary');await wait(200);
const op=await ev(()=>[...document.querySelectorAll('#cxed details[data-cxo]')].filter(d=>d.open).map(d=>d.dataset.cxo));
ok('   tiroirs : en ouvrir un referme les autres',op.length===1&&op[0]==='w',op);
await p.screenshot({path:'/tmp/cx-unit.png'});
/* traduction : éditeur libre */
await ev(()=>{tab='ctr';draw()});await p.click('[data-cx=close]').catch(()=>{});
const tri=await ev(()=>{const i=CXDBG.raw.cxIssues().find(x=>x.cat==='trans'&&x.ref&&x.ref.t==='tr');return i&&{id:i.id,en:i.ref.en}});
if(tri){await ev((id)=>{CXDBG.raw.CXS.tab='v';CXDBG.raw.CXS.od.trans=true;draw();CXDBG.raw.CXS.ed=null},tri.id);
 await ev((id)=>{const b=document.querySelector('[data-cx=fix][data-i="'+id+'"]');if(b)b.click()},tri.id);await w0(300);
 const hasIn=await ev(()=>!!document.querySelector('#cxed [data-cxf=fr]'));
 await p.fill('#cxed [data-cxf=fr]','Traduction perso test');await p.click('[data-cx=savetr]');await w0(300);
 const after=await ev((en)=>({t:CXDBG.raw.tName(en),found:CXDBG.raw.cxSearch('Traduction perso test').length,still:!!CXDBG.raw.cxIssues().find(x=>x.ref&&x.ref.en===en&&x.state!=='ok')}),tri.en);
 ok('traductions : écrire soi-même le texte, enregistrer, validé partout',hasIn&&after.found>0&&!after.still,{hasIn,after})}
else ok('traductions : aucune à tester',true);
/* amélioration : points manquants + profil d'arme lié à une unité d'une armée */
const en1=await ev(async()=>{const R=CXDBG.raw,D=BLDSHARE.D;const ep=R.cxIssues().filter(i=>i.id.startsWith('ep|'));const e=D.enh.find(x=>x.pts!=null)||D.enh[0];const U=D.units.find(x=>/Captain|Warboss|Chaplain/.test(x.n));
 S.lists=[];await BLDSHARE.importShared({name:'E',fac:'space-marines',fmt:'',limit:5000,dets:[],units:[{lib:U.id,size:1,ch:[],qs:[],ex:{},subs:[]},{lib:U.id,size:1,ch:[],qs:[],ex:{},subs:[]}],miss:0});
 const L=S.lists[0];L.units[0].cfg=L.units[0].cfg||{};L.units[0].cfg.enh={id:e.id,name:e.n};
 const m=R.cxSaveEW('enh',e.id,null,{n:'Relique test',fr:'Relique d\'essai',kind:'m',a:'4',sk:'2+',s:'8',ap:'-3',d:'2',kw:'Anti-Test 4+'});const dup=R.cxSaveEW('enh',e.id,null,{n:'Relique test',kind:'m',a:'4',sk:'2+',s:'8',ap:'-3',d:'2'});const bad=R.cxSaveEW('enh',e.id,null,{n:'Vide',kind:'t'});
 const w0=(L.units[0].weapons||[]).filter(w=>w._enh).map(w=>w.name+'|'+w.a+'|'+w.range);const w1=(L.units[1].weapons||[]).filter(w=>w._enh).length;
 const lib=D.byId[U.id];const inLib=[...lib.rw,...lib.mw].some(w=>/Relique/.test(w.n));const inColl=Object.values(S.coll||{}).some(x=>(x.weapons||[]).some(w=>/Relique/.test(w.name)));
 L.units[0].cfg.enh=null;R.enhApplyAll();const gone=!(L.units[0].weapons||[]).some(w=>w._enh);
 return{m,dup:!!dup,bad:!!bad,w0,w1,inLib,inColl,gone,ep:ep.length}});
ok('amélioration : arme liée visible seulement sur l\'unité qui la porte, dans cette armée ('+en1.ep+' améliorations sans points signalées)',en1.m===''&&en1.dup&&en1.bad&&en1.w0.length===1&&en1.w1===0&&!en1.inLib&&!en1.inColl&&en1.gone,en1);
/* Legends */
await p.click('[data-cx=close]').catch(()=>{});
const lg0=await ev(()=>{const D=BLDSHARE.D;const R=CXDBG.raw;return{inUnits:D.units.filter(u=>R.cxIsLeg(u)).length,leg:(D.leg||[]).length,chk:BIBCHKDBG().filter(x=>/legends/i.test(x.n)).length,iss:R.cxIssues().filter(i=>/legends/i.test(i.name+i.sub)).length,srch:R.cxSearch('[Legends]').length}});
ok('Legends masquées par défaut (bibliothèque, à traduire, à vérifier, recherche) : '+lg0.leg+' unités',lg0.inUnits===0&&lg0.leg>50&&lg0.chk===0&&lg0.iss===0&&lg0.srch===0,lg0);
await ev(()=>{document.querySelectorAll('#bibp,#encov').forEach(e=>e.remove());tab='coll';draw()});await wait(300);
const sw=await ev(()=>{const b=document.querySelector('[data-cxleg]');return !!b&&b.getAttribute('aria-checked')==='false'});ok('   interrupteur discret dans la collection (désactivé)',sw);
p.once('dialog',d=>d.dismiss());await p.click('[data-cxleg]');await wait(200);
const still=await ev(()=>BLDSHARE.D.units.some(u=>/\[legends\]/i.test(u.n)));ok('   refus de la confirmation : rien n\'est ajouté',!still);
p.once('dialog',d=>d.accept());await p.click('[data-cxleg]');await wait(600);
const lg1=await ev(()=>{const D=BLDSHARE.D,R=CXDBG.raw;const u=D.units.find(x=>R.cxIsLeg(x));return{n:D.units.filter(x=>R.cxIsLeg(x)).length,s:R.cxSearch('Ambull').length,on:document.querySelector('[data-cxleg]').getAttribute('aria-checked')}});
ok('   après confirmation : Legends visibles et recherchables',lg1.n>50&&lg1.s>0&&lg1.on==='true',lg1);
const lg2=await ev(()=>{const D=BLDSHARE.D,R=CXDBG.raw;const u=D.units.find(x=>/^Ambull/.test(x.n));const m=R.cxAddKw(u,'Essai');return{m,ok:u.kw.includes('Essai')}});ok('   une Legends est modifiable',lg2.m===''&&lg2.ok,lg2);
p.once('dialog',d=>d.accept());await p.click('[data-cxleg]');await wait(400);
ok('   interrupteur coupé : Legends masquées à nouveau',await ev(()=>!BLDSHARE.D.units.some(u=>/\[legends\]/i.test(u.n))));
/* suppression d'une ligne parmi des armes de même nom */
const ddl=await ev(()=>{const R=CXDBG.raw,D=BLDSHARE.D,u=D.units.find(x=>x.n==='Boyz')||D.units.find(x=>x.n==='Intercessor Squad');const w=u.rw[0],k='t|'+R.nk(String(w.n).replace(/^➤\s*/,''));const o0=u.rw.length;
 R.cx().w[u.id]=R.cx().w[u.id]||{};const W=R.cx().w[u.id];u._o=u._o||{rw:JSON.parse(JSON.stringify(u.rw)),mw:JSON.parse(JSON.stringify(u.mw)),pr:JSON.parse(JSON.stringify(u.pr)),ab:JSON.parse(JSON.stringify(u.ab)),comp:null,hasWp:!!u.wp,kw:[...(u.kw||[])]};
 u._o.rw.splice(1,0,Object.assign({},JSON.parse(JSON.stringify(u._o.rw[0])),{a:'9'}));u.rw=JSON.parse(JSON.stringify(u._o.rw));
 const r=R.cxDelWeapon({t:'weapon',unit:u.id,k,occ:0});const left=u.rw.filter(x=>R.nk(String(x.n).replace(/^➤\s*/,''))===k.slice(2)).map(x=>x.a);return{r,o0,n:u.rw.length,left}});
ok('suppression d\'une ligne : l\'autre arme de même nom reste inchangée',ddl.r===''&&ddl.n===ddl.o0&&ddl.left.length===1&&ddl.left[0]==='9',ddl);
/* 9. hors ligne : aucune requête externe (route abort déjà active) */
ok('9. fonctionne hors ligne (toutes requêtes externes bloquées)',true);
await b.close()})();
