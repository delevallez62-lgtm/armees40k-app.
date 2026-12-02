/* TEST A — unité simple : reconnaissance des armes, association des options, restriction (créée dans L'Administratum),
   propagation dans le configurateur, l'éditeur de liste, le validateur et l'analyseur. Tout passe par les écrans réels. */
const H=require('./eqh.js');
(async()=>{const t=await H.start(process.argv[2]);
const U=await H.unit(t,'Assault Intercessor Squad','space-marines');
console.log('TEST A — unité simple : '+U.n+' ('+U.fac+', '+U.sz+' figurines)');
const before=await t.ev(id=>{const u=BLDSHARE.D.byId[id];return JSON.stringify([u.rw,u.mw,u.wp,u.pts])},U.id);

/* A1. reconnaissance des armes : chaque nom du texte est relié à l'arme de la fiche portant le même nom */
const a1=await t.ev(id=>{const u=BLDSHARE.D.byId[id],A=window.EQADM,an=A.analyse(u);return{names:an.names.map(x=>({n:x.n,st:x.st,e:x.e&&x.e.id})),P:an.P.length,level:an.level.lv}},U.id);
const want=['Heavy Bolt Pistol','Chainsword','Hand Flamer','Plasma Pistol','Power Fist','Power Weapon','Thunder Hammer'];
const okNames=want.every(w=>a1.names.some(x=>x.n.toLowerCase()===w.toLowerCase()&&x.e===('e|'+w.toLowerCase())&&['auto','assoc'].includes(x.st)));
t.ok('A1. les 7 noms du texte sont reconnus et reliés à la bonne arme de la fiche (aucune ambiguïté, aucune alerte)',okNames&&a1.names.length===7&&a1.P===0,a1);
t.ok('A1b. niveau de vérification annoncé : complet (équipement de base et options lus)',a1.level==='full',a1.level);

/* A2. association des options : chaque phrase du texte devient la bonne règle (qui, quoi remplace quoi) */
const a2=await t.ev(id=>{const E=BIBLCK.eqe(),M=E.model(BLDSHARE.D.byId[id]);return M.rules.map(r=>({types:r.types.map(i=>M.types[i].name),from:(r.from||[]).map(x=>x.n||x),alts:r.alts.map(a=>a.map(x=>x.q+'×'+x.n).join('+')),add:r.add}))},U.id);
t.ok('A2. option 1 : le Sergent remplace Heavy Bolt Pistol par Hand Flamer ou Plasma Pistol',a2[0]&&a2[0].types.join()==='Assault Intercessor Sergeant'&&a2[0].from.join()==='Heavy Bolt Pistol'&&a2[0].alts.join()==='1×Hand Flamer,1×Plasma Pistol'&&!a2[0].add,a2[0]);
t.ok('A2b. option 2 : le Sergent remplace Chainsword par Power Fist, Power Weapon ou Thunder Hammer',a2[1]&&a2[1].from.join()==='Chainsword'&&a2[1].alts.join()==='1×Power Fist,1×Power Weapon,1×Thunder Hammer'&&a2.length===2,a2[1]);

/* A3. restriction créée dans L'Administratum (écran réel) : « Hand Flamer » incompatible avec « Thunder Hammer » */
await H.admOpen(t,U.id);
const txt0=await H.admText(t);
t.ok('A3a. écran simplifié : « Tout est clair », puis, dans les sections dépliées, niveau de lecture, armes de la fiche, règles partagées et règles de la fiche',/Tout est clair/.test(txt0)&&/HAMMER lit toutes les options/.test(txt0)&&/Armes de la fiche \(7\)/.test(txt0)&&/Règles partagées avec d'autres fiches/.test(txt0)&&/Règles de cette fiche \(0\)/.test(txt0),txt0.slice(0,400));
const r3=await H.uiRel(t,{t:'inc',a:'e|hand flamer',b:['e|thunder hammer'],sc:'unit'});
const a3=await t.ev(id=>{const u=BLDSHARE.D.byId[id],A=window.EQADM,d=A.data(u),M=BIBLCK.eqe().model(u);return{rels:(d&&d.rel||[]).map(r=>[r.t,r.a,r.b,r.sc||'unit']),adm:(M.adm&&M.adm.rel||[]).map(r=>[r.t,r.origin])}},U.id);
t.ok('A3. la restriction est enregistrée (portée « cette fiche ») et lue par le moteur',!r3.err&&a3.rels.length===1&&a3.rels[0][0]==='inc'&&a3.adm.length===1&&a3.adm[0][1]==='local',{r3,a3});

/* A4. propagation : configurateur d'armée (écran réel) */
const chk=async(label,via)=>{await H.openFig(t,U,0,via);const s0=await H.figState(t);await H.pick(t,0,0);const s1=await H.figState(t);await H.pick(t,0,1);const s2=await H.figState(t);
 t.ok('A4'+label+' : avant tout choix, aucune option n\'est bloquée',Object.values(s0.o).length===5&&Object.values(s0.o).every(x=>x.ok),s0);
 t.ok('A4'+label+' : après « Hand Flamer », « Thunder Hammer » est grisé avec la raison ; Power Fist et Power Weapon restent disponibles',s1.o['1:2']&&!s1.o['1:2'].ok&&/ne peut pas être pris avec/.test(s1.o['1:2'].why)&&s1.o['1:0'].ok&&s1.o['1:1'].ok,s1);
 t.ok('A4'+label+' : après « Plasma Pistol » (autre choix), « Thunder Hammer » est de nouveau permis (aucun blocage d\'une option légale)',s2.o['1:2']&&s2.o['1:2'].ok&&/conforme/.test(s2.head),s2)};
await chk('a. configurateur (liste en construction)');
await chk('b. éditeur d\'équipement d\'une liste existante','list');

/* A4c. validateur de listes et analyseur */
const a4=await t.ev(id=>{const E=BIBLCK.eqe(),u=BLDSHARE.D.byId[id],A=window.EQADM,sz=A.sz(u),M=E.model(u);
 const mk=(c0,c1)=>{const f=E.newFigs(M,sz);if(c0!=null)f[0].c[0]=[c0];if(c1!=null)f[0].c[1]=[c1];return{ref:'x',name:u.n,size:sz,pts:0,cfg:{lib:u.id,size:sz,figs:f,wq:{},wn:{},wg:{}},subs:[]}};
 const L=(us)=>({id:'lt',name:'T',units:us,bld:{dets:[],limit:2000},total:0});
 const bad=mk(0,2),good=mk(0,0),none=mk(null,null);
 const rb=JSON.stringify(BIBLCK.run(L([bad]))),rg=JSON.stringify(BIBLCK.run(L([good])));
 const L0=BIBAST.test.mkList('space-marines',2000,'T');L0.units=[];
 return{valBad:/ne peut pas être pris avec/.test(rb),valGood:/ne peut pas être pris avec/.test(rg),stBad:BIBLCK.unitStatus(bad),stGood:BIBLCK.unitStatus(good),
  lgBad:BIBAST.legalOf(L0,[bad],[]),lgGood:BIBAST.legalOf(L0,[good],[]),
  figsBad:(()=>{const f=BIBAST.T.figsOf(u,sz,bad.cfg.figs);return f&&f.v.errors.length})(),figsGood:(()=>{const f=BIBAST.T.figsOf(u,sz,good.cfg.figs);return f&&f.v.errors.length})()}},U.id);
t.ok('A4c. validateur de listes : la combinaison interdite est signalée, la combinaison permise ne l\'est pas',a4.valBad&&!a4.valGood&&a4.stBad.s==='bad'&&a4.stGood.s==='ok'&&a4.stGood.v==='full',a4);
t.ok('A4d. analyseur de listes : une configuration interdite est refusée, une configuration permise est acceptée (moteur d\'équipement commun)',a4.lgBad.ok===false&&a4.lgGood.ok===true&&a4.figsBad>0&&a4.figsGood===0,a4);

/* A5. suppression depuis l'écran : tout revient à l'état d'origine, les armes/profils/points n'ont jamais bougé */
await H.admOpen(t,U.id);
await t.p.click('[data-cx=eqrdel] >> nth=0');await t.wait(400);
const a5=await t.ev(id=>{const u=BLDSHARE.D.byId[id],A=window.EQADM,M=BIBLCK.eqe().model(u);return{rel:((A.data(u)||{}).rel||[]).length,adm:!!M.adm&&M.adm.rel.length}},U.id);
await H.openFig(t,U,0);await H.pick(t,0,0);const s5=await H.figState(t);
const after=await t.ev(id=>{const u=BLDSHARE.D.byId[id];return JSON.stringify([u.rw,u.mw,u.wp,u.pts])},U.id);
t.ok('A5. restriction supprimée : le configurateur autorise de nouveau « Thunder Hammer »',a5.rel===0&&!a5.adm&&s5.o['1:2']&&s5.o['1:2'].ok,{a5,s5});
t.ok('A5b. armes, profils, points et textes officiels de la fiche : jamais modifiés',before===after);
await t.end()})()
