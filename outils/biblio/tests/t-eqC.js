/* TEST C — équipements réservés à certaines figurines (Escouade d'Intercessors : le Sergent a ses propres remplacements, un Intercessor sur 5 peut porter un lance-grenades) :
   restrictions individuelles (par type de figurine), quantités, incompatibilités, et LIMITES DE VÉRIFICATION quand l'équipement n'est pas détaillé figurine par figurine. */
const H=require('./eqh.js');
(async()=>{const t=await H.start(process.argv[2]);
const U=await H.unit(t,'Intercessor Squad','space-marines');
console.log('TEST C — équipements réservés à certaines figurines : '+U.n+' ('+U.fac+')');
const before=await t.ev(id=>{const u=BLDSHARE.D.byId[id];return JSON.stringify([u.rw,u.mw,u.wp,u.pts])},U.id);
const K=await t.ev(id=>{const M=BIBLCK.eqe().model(BLDSHARE.D.byId[id]);return{serg:M.types[0].k,inter:M.types[1].k,rules:M.rules.map(r=>({types:r.types.map(i=>M.types[i].k),from:(r.from||[]).map(x=>x.n||x),alts:r.alts.map(a=>a.map(x=>x.n).join('+')),kind:r.kind,per:r.per}))}},U.id);
const W={ch:'e|chainsword',hf:'e|hand flamer',pp:'e|plasma pistol',pf:'e|power fist',gl:'e|grenade launcher',pw:'e|power weapon'};

/* C1. qui peut porter quoi : les options du Sergent ne sont pas celles des Intercessors */
t.ok('C1. règles lues : 2 remplacements réservés au Sergent, 1 ajout (1 pour 5 figurines) réservé aux Intercessors',K.rules.length===3&&K.rules[0].types.join()===K.serg&&K.rules[1].types.join()===K.serg&&K.rules[2].types.join()===K.inter&&K.rules[2].kind==='per'&&K.rules[2].per===5,K);

/* C2. restrictions individuelles créées dans L'Administratum (écran réel) */
await H.admOpen(t,U.id);
const r1=await H.uiRel(t,{t:'qty',a:W.ch,max:1,sc:'model',ty:[K.serg]});
const r2=await H.uiRel(t,{t:'inc',a:W.hf,b:[W.pf],sc:'model',ty:[K.serg]});
const r3=await H.uiRel(t,{t:'qty',a:W.gl,max:1,sc:'model',ty:[K.inter]});
const r4=await H.uiRel(t,{t:'qty',a:W.pp,max:0,sc:'model',ty:[K.inter]});/* garde-fou de portée : le Sergent doit rester libre de prendre un pistolet à plasma */
const c2=await t.ev(id=>{const u=BLDSHARE.D.byId[id],A=window.EQADM,M=BIBLCK.eqe().model(u);return{rel:((A.data(u)||{}).rel||[]).map(r=>[r.t,r.sc,(r.tn||[]).join()]),adm:(M.adm&&M.adm.rel||[]).map(r=>[r.t,r.sc,(r.ty||[]).join()])}},U.id);
t.ok('C2. 4 restrictions « certaines figurines seulement » enregistrées avec les figurines visées, et lues par le moteur',!r1.err&&!r2.err&&!r3.err&&!r4.err&&c2.rel.length===4&&c2.rel.every(r=>r[1]==='model')&&c2.adm.length===4,{r1,r2,r3,r4,c2});
const txt=await H.admText(t);
t.ok('C2b. l\'écran affiche la portée de chaque restriction (« Figurines : … »)',(txt.match(/Figurines : /g)||[]).length>=4,txt.slice(txt.indexOf('Restrictions entre'),txt.indexOf('Restrictions entre')+400));

/* C3. configurateur (écran réel), fiche du Sergent : quantités et incompatibilités individuelles */
await H.openFig(t,U,0);
await H.pick(t,0,0);let s=await H.figState(t);
t.ok('C3a. Sergent : Épée tronçonneuse prise à la place des Couteaux et poings → la seconde Épée tronçonneuse (à la place du fusil) est grisée (maximum 1 pour le Sergent) ; Arme énergétique et Lance-flammes à main restent libres',s.o['1:0']&&!s.o['1:0'].ok&&/maximum 1/.test(s.o['1:0'].why)&&s.o['1:3'].ok&&s.o['1:1'].ok&&s.o['1:2'].ok,s);
await H.pick(t,0,2);/* Arme énergétique à la place des Couteaux et poings */
await H.pick(t,0,2);/* (la désélectionne) */
await H.pick(t,0,1);/* Poing énergétique */
s=await H.figState(t);
t.ok('C3b. Sergent : avec le Poing énergétique, le Lance-flammes à main est grisé (incompatibles) ; Pistolet à plasma (visé par une autre figurine seulement) reste libre',s.o['1:1']&&!s.o['1:1'].ok&&/ne peut pas être pris avec/.test(s.o['1:1'].why)&&s.o['1:2']&&s.o['1:2'].ok&&s.o['1:0'].ok,s);

/* C4. fiche d'un Intercessor (effectif 10 : deux lance-grenades possibles par la règle du texte, un seul par la restriction) */
const U10=Object.assign({},U,{sz:10});
await H.openFig(t,U10,1);
s=await H.figState(t);const gl0=s.o['2:0'];
await H.pick(t,2,0);await H.back(t);
await t.ev(()=>{const b=document.querySelector('[data-bld="fig"][data-i="2"]');b&&b.click()});await t.wait(500);
s=await H.figState(t);
t.ok('C4. un premier Intercessor prend le lance-grenades ; pour un second Intercessor il est grisé (maximum 1 pour les Intercessors), alors que la règle du texte (1 pour 5) en autoriserait 2',gl0&&gl0.ok&&s.o['2:0']&&!s.o['2:0'].ok&&/maximum 1/.test(s.o['2:0'].why),{gl0,s});

/* C5. validateur avec équipement détaillé figurine par figurine : vérifié individuellement */
const c5=await t.ev(id=>{const E=BIBLCK.eqe(),u=BLDSHARE.D.byId[id],A=window.EQADM,M=E.model(u),sz=5;
 const mk=(sel,size)=>{size=size||sz;const f=E.newFigs(M,size);Object.keys(sel).forEach(k=>{const[fi,ri]=k.split('.').map(Number);f[fi].c[ri]=[sel[k]]});return{ref:'x',name:u.n,size,pts:0,cfg:{lib:u.id,size,figs:f,wq:{},wn:{},wg:{}},subs:[]}};
 const L=us=>({id:'lt',name:'T',units:us,bld:{dets:[],limit:2000},total:0}),L0=BIBAST.test.mkList('space-marines',2000,'T');L0.units=[];
 const dbl=mk({'0.0':0,'0.1':0}),inc=mk({'0.1':1,'0.0':1}),ok1=mk({'0.0':1,'0.1':2}),pistolSerg=mk({'0.1':2});
 const two=mk({'1.2':0,'2.2':0},10),one=mk({'1.2':0},10);
 const say=x=>JSON.stringify(BIBLCK.run(L([x])));
 return{dbl:BIBLCK.unitStatus(dbl).s,inc:BIBLCK.unitStatus(inc).s,ok1:BIBLCK.unitStatus(ok1),pistol:BIBLCK.unitStatus(pistolSerg).s,two:BIBLCK.unitStatus(two).s,one:BIBLCK.unitStatus(one).s,
  txtDbl:/maximum 1/.test(say(dbl)),txtInc:/ne peut pas être pris avec/.test(say(inc)),lg:[dbl,inc,two].map(x=>BIBAST.legalOf(L0,[x],[]).ok),lgOk:[ok1,pistolSerg,one].map(x=>BIBAST.legalOf(L0,[x],[]).ok)}},U.id);
t.ok('C5. équipement détaillé : 2 Épées tronçonneuses sur le Sergent, Poing + Lance-flammes, 2 lance-grenades sont refusés ; Poing + Pistolet à plasma, Pistolet à plasma seul, 1 lance-grenades sont acceptés et vérifiés entièrement',c5.dbl==='bad'&&c5.inc==='bad'&&c5.two==='bad'&&c5.ok1.s==='ok'&&c5.ok1.v==='full'&&c5.pistol==='ok'&&c5.one==='ok'&&c5.txtDbl&&c5.txtInc,c5);
t.ok('C5b. analyseur de listes : mêmes décisions que le validateur',c5.lg.every(x=>x===false)&&c5.lgOk.every(x=>x===true),c5);

/* C6. équipement NON détaillé figurine par figurine : le contrôle reste partiel et le dit — jamais « conforme » */
const c6=await t.ev(([id,W])=>{const E=BIBLCK.eqe(),u=BLDSHARE.D.byId[id],A=window.EQADM;
 const tot=wq=>({ref:'r',name:u.n,size:5,pts:0,cfg:{lib:u.id,size:5,wq,wn:{},wg:{}},equip:'',subs:[]});
 const L=us=>({id:'lt',name:'T',units:us,bld:{dets:[],limit:2000},total:0}),eqSec=rr=>(rr.sec.find(s=>s.id==='eq')||{items:[]}).items;
 const a=tot({'Chainsword':2}),b=tot({'Grenade Launcher':1}),ra=BIBLCK.run(L([a])),rb=BIBLCK.run(L([b]));
 /* une restriction valable pour TOUTE l'unité (sans figurine visée) reste contrôlable par totaux */
 A.saveRel(u,{t:'qty',a:[W.hf],max:1});const c=tot({'Hand Flamer':2}),rc=BIBLCK.run(L([c]));
 return{aSt:BIBLCK.unitStatus(a),aItems:eqSec(ra).map(i=>[i.lv,i.t,i.d||'']),bSt:BIBLCK.unitStatus(b).s,cItems:eqSec(rc).map(i=>[i.lv,i.t]),cSt:BIBLCK.unitStatus(c).s,
  conforme:JSON.stringify(eqSec(ra)).includes('conforme')||JSON.stringify(eqSec(rb)).includes('conforme')}},[U.id,W]);
t.ok('C6. 2 Épées tronçonneuses annoncées sans détail par figurine : AUCUNE erreur inventée, statut « partiel », et la restriction non contrôlable est nommée',c6.aSt.s==='part'&&c6.aSt.v==='partial'&&c6.aItems.length===1&&c6.aItems[0][0]==='part'&&/vérification partielle/.test(c6.aItems[0][1])&&/non contrôlables/.test(c6.aItems[0][2]),c6);
t.ok('C6b. jamais présenté comme « conforme » sans détail par figurine',!c6.conforme&&c6.bSt==='part',c6);
t.ok('C6c. une restriction valable pour toute l\'unité (Lance-flammes à main ≤ 1) est, elle, contrôlée par totaux : 2 → erreur',c6.cSt==='bad'&&c6.cItems.some(i=>i[0]==='bad'&&/maximum 1 dans l'unité/.test(i[1])),c6);

/* C7. moteur : états de vérification distincts, jamais partiel → complet */
const c7=await t.ev(id=>{const E=BIBLCK.eqe(),D=BLDSHARE.D,u=D.byId[id],A=window.EQADM,M=E.model(u),f=E.newFigs(M,5);
 const full=E.verify(u,5,f),need=E.verify(u,5,null),f2=E.newFigs(M,5);f2[0].c[0]=[0];f2[0].c[1]=[0];const bad=E.verify(u,5,f2);
 /* une fiche dont le texte n'est pas entièrement compris : « partiel » même avec le détail */
 let part=null;for(const x of D.units){if(!x.wp)continue;const m=E.model(x),sz=A.sz(x);if(m&&m.usable&&!m.reliable&&sz&&E.counts(m,sz)){const g=E.verify(x,sz,E.newFigs(m,sz));part={n:x.n,state:g.state,why:g.why.length};break}}
 return{full:full.state,need:need.state,needWhy:need.why,bad:bad.state,part}},U.id);
t.ok('C7. quatre états distincts : complet (détail + texte compris), à compléter (pas de détail), invalide (restriction violée), partiel (texte pas entièrement compris)',c7.full==='full'&&c7.need==='need'&&c7.bad==='bad'&&c7.part&&c7.part.state==='partial'&&c7.part.why>0,c7);

/* C7b. « remplace » ciblé sur un type de figurine : le lance-grenades prend la place du fusil bolter seulement pour les Intercessors */
const c7b=await t.ev(([id,K])=>{const A=window.EQADM,E=BIBLCK.eqe(),u=BLDSHARE.D.byId[id],sz=10;const names=f=>f.map(x=>x.n+'×'+x.q).join(', ');
 const run=ty=>{A.saveRel(u,{t:'rep',a:['e|grenade launcher'],b:['e|bolt rifle'],sc:'model',ty:[ty]});const M=E.model(u),f=E.newFigs(M,sz);f[1].c[2]=[0];const v=E.validate(M,sz,f);const out=names(v.final[1]);A.hist().filter(h=>h.ref&&h.ref.eq&&!h.undone).forEach(h=>A.undo(h.id));return out};
 const M0=E.model(u),f0=E.newFigs(M0,sz);f0[1].c[2]=[0];const plain=names(E.validate(M0,sz,f0).final[1]);
 return{plain,onInter:run(K.inter),onSerg:run(K.serg)}},[U.id,K]);
t.ok('C7b. « Grenade launcher remplace Bolt rifle » visant les Intercessors : l\'Intercessor perd son fusil en prenant le lance-grenades ; visant le Sergent, il le garde ; sans restriction l\'ajout se cumule',/Bolt Rifle/i.test(c7b.plain)&&/Grenade Launcher/i.test(c7b.plain)&&!/Bolt Rifle/i.test(c7b.onInter)&&/Grenade Launcher/i.test(c7b.onInter)&&/Bolt Rifle/i.test(c7b.onSerg),c7b);

/* C8. rien d'autre n'a changé dans la fiche */
const after=await t.ev(id=>{const u=BLDSHARE.D.byId[id];return JSON.stringify([u.rw,u.mw,u.wp,u.pts])},U.id);
t.ok('C8. armes, profils, points et textes officiels de la fiche : jamais modifiés',before===after);
await t.end()})()
