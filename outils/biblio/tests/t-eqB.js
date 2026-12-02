/* TEST B — unité à plusieurs armes interchangeables (Char de Combat Leman Russ) : armes disponibles, remplacements autorisés,
   combinaison interdite / combinaisons autorisées / quantité maximale (créées dans L'Administratum), aucun blocage d'une option légale,
   aucune combinaison interdite qui passe : toutes les 90 configurations possibles sont comparées à un calcul indépendant. */
const H=require('./eqh.js');
(async()=>{const t=await H.start(process.argv[2]);
const U=await H.unit(t,'Leman Russ Battle Tank','astra-militarum');
console.log('TEST B — armes interchangeables : '+U.n+' ('+U.fac+')');
const before=await t.ev(id=>{const u=BLDSHARE.D.byId[id];return JSON.stringify([u.rw,u.mw,u.wp,u.pts])},U.id);
const W={hb:'e|heavy bolter',hf:'e|heavy flamer',mm:'e|multi melta',pc:'e|plasma cannon',st:'e|heavy stubber',sb:'e|storm bolter',hk:'e|hunter killer missile',lc:'e|lascannon'};

/* B1. armes disponibles et remplacements autorisés (avant toute restriction) */
const b1=await t.ev(id=>{const u=BLDSHARE.D.byId[id],A=window.EQADM,E=BIBLCK.eqe(),M=E.model(u),an=A.analyse(u),sz=A.sz(u);
 const alt=[];M.rules.forEach(r=>r.alts.forEach((_,ai)=>{const f=E.newFigs(M,sz);f[0].c[r.id]=[ai];alt.push(E.validate(M,sz,f).errors.length)}));
 return{ent:an.ent.map(e=>e.id).sort(),P:an.P.length,rules:M.rules.map(r=>({from:(r.from||[]).map(x=>x.n||x),alts:r.alts.map(a=>a.map(x=>x.q+'×'+x.n).join('+')),add:r.add})),altErr:alt,rel:M.reliable}},U.id);
t.ok('B1. armes de la fiche : les 10 armes attendues, tous les noms du texte reconnus',b1.ent.length===10&&Object.values(W).every(w=>b1.ent.includes(w))&&b1.P===0,b1.ent);
t.ok('B1b. 4 règles : Lascannon → Heavy bolter / Heavy flamer ; ajouts : 2 de (heavy bolters, heavy flamers, multi-meltas, plasma cannons) ; Heavy stubber / Storm bolter ; Hunter-killer',b1.rules.length===4&&b1.rules[0].from.join()==='lascannon'&&b1.rules[0].alts.join()==='1×heavy bolter,1×heavy flamer'&&b1.rules[1].add&&b1.rules[1].alts.length===4&&b1.rules[2].alts.join()==='1×heavy stubber,1×storm bolter'&&b1.rules[3].alts.join()==='1×hunter-killer missile',b1.rules);
t.ok('B1c. chacun des 9 remplacements / ajouts est autorisé tel quel',b1.altErr.length===9&&b1.altErr.every(x=>x===0),b1.altErr);

/* B2. trois restrictions créées dans L'Administratum : combinaison interdite, quantité maximale, combinaisons autorisées */
await H.admOpen(t,U.id);
const r1=await H.uiRel(t,{t:'fbd',a:W.hf,b:[W.mm,W.st],sc:'unit'});
const r2=await H.uiRel(t,{t:'qty',a:W.hf,max:2,sc:'unit'});
const r3=await H.uiRel(t,{t:'alw',sets:[[W.hk],[W.st],[W.hk,W.st],[W.sb]],sc:'unit'});
const b2=await t.ev(id=>{const u=BLDSHARE.D.byId[id],A=window.EQADM,M=BIBLCK.eqe().model(u);return{n:((A.data(u)||{}).rel||[]).map(r=>r.t),adm:(M.adm&&M.adm.rel||[]).map(r=>r.t)}},U.id);
t.ok('B2. combinaison interdite (Heavy flamer + Multi-melta + Heavy stubber), quantité maximale (Heavy flamer ≤ 2) et combinaisons autorisées enregistrées et lues par le moteur',!r1.err&&!r2.err&&!r3.err&&b2.n.join()==='fbd,qty,alw'&&b2.adm.join()==='fbd,qty,alw',{r1,r2,r3,b2});
const txt=await H.admText(t);
t.ok('B2b. l\'écran les liste en clair (combinaison interdite, quantité, combinaisons permises) avec leur portée',/Combinaison interdite/.test(txt)&&/Seules ces combinaisons sont permises/.test(txt)&&/maximum 2/.test(txt)&&/Combinaison \(cette fiche\)/.test(txt),txt.slice(txt.indexOf('Restrictions entre'),txt.indexOf('Restrictions entre')+500));

/* B3. exhaustif : les 90 configurations possibles, comparées à un calcul indépendant des trois restrictions */
const b3=await t.ev(([id,W])=>{const u=BLDSHARE.D.byId[id],A=window.EQADM,E=BIBLCK.eqe(),M=E.model(u),sz=A.sz(u);
 const alts=[[['hb'],['hf']],[['hb','hb'],['hf','hf'],['mm','mm'],['pc','pc']],[['st'],['sb']],[['hk']]];
 const oracle=sel=>{const have={};['lc'].forEach(k=>have[k]=1);sel.forEach((a,ri)=>{if(a<0)return;const it=alts[ri][a];if(ri===0)delete have.lc;it.forEach(k=>have[k]=(have[k]||0)+1)});
  const P=k=>(have[k]||0)>0;if(P('hf')&&P('mm')&&P('st'))return false;if((have.hf||0)>2)return false;if(P('hk')&&P('sb'))return false;return true};
 const out={n:0,legalOk:0,illegalOk:0,legalBlocked:[],illegalLeak:[],optMismatch:[],optN:0};
 const sels=[];for(let a=-1;a<2;a++)for(let b=-1;b<4;b++)for(let c=-1;c<2;c++)for(let d=-1;d<1;d++)sels.push([a,b,c,d]);
 const mk=sel=>{const f=E.newFigs(M,sz);sel.forEach((a,ri)=>{if(a>=0)f[0].c[ri]=[a]});return f};
 sels.forEach(sel=>{out.n++;const ok=oracle(sel),err=E.validate(M,sz,mk(sel)).errors.length;if(ok&&!err)out.legalOk++;else if(!ok&&err)out.illegalOk++;else if(ok&&err)out.legalBlocked.push(sel.join());else out.illegalLeak.push(sel.join())});
 /* options proposées à la figurine à partir de chaque configuration légale : « choisissable » ⇔ la configuration obtenue est légale */
 sels.filter(oracle).forEach(sel=>{const f=mk(sel),opts=E.options(M,sz,f,0);opts.forEach(o=>o.alts.forEach(a=>{const s2=sel.slice();s2[o.rule.id]=a.ai;out.optN++;const want=oracle(s2),got=!!(a.ok||a.sel);if(want!==got)out.optMismatch.push(sel.join()+' → r'+o.rule.id+'.'+a.ai+' attendu '+want+' obtenu '+got)}))});
 return out},[U.id,W]);
t.ok('B3. les 90 configurations : toutes les légales sont acceptées (aucun blocage), toutes les interdites sont refusées (aucune fuite)',b3.n===90&&b3.legalBlocked.length===0&&b3.illegalLeak.length===0&&b3.legalOk+b3.illegalOk===90&&b3.illegalOk>0,b3);
t.ok('B3b. options offertes au configurateur : pour chaque configuration légale, chaque option est proposée si et seulement si elle mène à une configuration légale ('+b3.optN+' cas)',b3.optMismatch.length===0&&b3.optN>300,b3.optMismatch.slice(0,4));

/* B4. configurateur d'armée (écran réel) */
await H.openFig(t,U,0);
await H.pick(t,1,1);let s=await H.figState(t);
t.ok('B4a. après « 2 Heavy flamers » (ajout), « Heavy flamer » à la place du Lascannon est grisé (maximum 2) ; « Heavy bolter » reste disponible',s.o['0:1']&&!s.o['0:1'].ok&&/maximum 2/.test(s.o['0:1'].why)&&s.o['0:0'].ok,s);
await H.pick(t,1,1);/* désélectionne */
await H.pick(t,0,1);await H.pick(t,1,2);s=await H.figState(t);
t.ok('B4b. Heavy flamer + Multi-melta : « Heavy stubber » est grisé (combinaison interdite) ; « Storm bolter » reste disponible',s.o['2:0']&&!s.o['2:0'].ok&&/n'est pas permise/.test(s.o['2:0'].why)&&s.o['2:1'].ok,s);
await H.pick(t,2,1);s=await H.figState(t);
t.ok('B4c. Storm bolter choisi : « Hunter-killer » est grisé (combinaison non autorisée) ; changer pour Heavy stubber le libère',s.o['3:0']&&!s.o['3:0'].ok&&/Combinaison non autorisée/.test(s.o['3:0'].why),s);
await H.pick(t,2,1);s=await H.figState(t);/* désélectionne le Storm bolter */
t.ok('B4d. Storm bolter retiré, « Hunter-killer » est de nouveau permis ; le bandeau reste « Équipement conforme »',s.o['3:0']&&s.o['3:0'].ok&&/conforme/.test(s.head),s);

/* B5. validateur et analyseur */
const b5=await t.ev(id=>{const E=BIBLCK.eqe(),u=BLDSHARE.D.byId[id],A=window.EQADM,sz=A.sz(u),M=E.model(u);
 const mk=sel=>{const f=E.newFigs(M,sz);sel.forEach((a,ri)=>{if(a>=0)f[0].c[ri]=[a]});return{ref:'x',name:u.n,size:sz,pts:0,cfg:{lib:u.id,size:sz,figs:f,wq:{},wn:{},wg:{}},subs:[]}};
 const L=us=>({id:'lt',name:'T',units:us,bld:{dets:[],limit:2000},total:0}),L0=BIBAST.test.mkList('astra-militarum',2000,'T');L0.units=[];
 const bad=[mk([1,2,0,-1]),mk([1,1,-1,-1]),mk([-1,-1,1,0])],good=mk([1,3,1,-1]);
 return{bad:bad.map(x=>BIBLCK.unitStatus(x).s),good:BIBLCK.unitStatus(good),lgBad:bad.map(x=>BIBAST.legalOf(L0,[x],[]).ok),lgGood:BIBAST.legalOf(L0,[good],[]).ok,
  txt:bad.map(x=>JSON.stringify(BIBLCK.run(L([x]))).match(/n'est pas permise|maximum 2|Combinaison non autorisée/)||[''])}},U.id);
t.ok('B5. validateur : Heavy flamer×1+Multi-melta+Stubber, 3 Heavy flamers, Storm bolter+Hunter-killer → 3 erreurs signalées ; une configuration permise → aucun reproche',b5.bad.every(x=>x==='bad')&&b5.good.s==='ok'&&b5.txt.every(x=>x[0]),b5);
t.ok('B5b. analyseur : les 3 configurations interdites sont refusées, la permise est acceptée',b5.lgBad.every(x=>x===false)&&b5.lgGood===true,b5);

/* B6. fiche jumelle (même texte, autre faction) : mêmes corrections ; armes, profils, points intacts */
const b6=await t.ev(id=>{const D=BLDSHARE.D,A=window.EQADM,u=D.byId[id],tw=A.twins(u);return{n:tw.length,names:tw.map(x=>x.n+' ('+x._c+')'),rel:tw.map(x=>{const M=BIBLCK.eqe().model(x);return M.adm?M.adm.rel.length:0})}},U.id);
t.ok('B6. la fiche identique d\'une autre faction bénéficie des mêmes restrictions sans refaire le travail',b6.n>=1&&b6.rel.every(x=>x===3),b6);
const after=await t.ev(id=>{const u=BLDSHARE.D.byId[id];return JSON.stringify([u.rw,u.mw,u.wp,u.pts])},U.id);
t.ok('B6b. armes, profils, points et textes officiels de la fiche : jamais modifiés',before===after);
await t.end()})()
