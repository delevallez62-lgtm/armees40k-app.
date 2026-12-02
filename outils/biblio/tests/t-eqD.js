/* TEST D — propagation entre fiches : plusieurs fiches ont la MÊME phrase d'option et la MÊME arme (identifiant + profil vérifiés).
   Une restriction commune créée depuis la fiche A doit alimenter B, C… sans refaire le travail ; une restriction propre à une fiche
   ou à une figurine ne doit PAS se propager ; les fiches à profil d'arme différent, sans l'arme, exclues ou d'une autre phrase ne sont pas touchées.
   Contrôle exhaustif sur toute la bibliothèque : l'ensemble des fiches qui appliquent la règle = exactement l'ensemble annoncé. */
const H=require('./eqh.js');
(async()=>{const t=await H.start(process.argv[2]);
const AM='astra-militarum',GC='genestealer-cults';
const A=await H.unit(t,'Leman Russ Battle Tank',AM),TW=await H.unit(t,'Leman Russ Battle Tank',GC),B=await H.unit(t,'Leman Russ Demolisher',AM),C=await H.unit(t,'Chimera',AM),
 DF=await H.unit(t,'Malcador',AM),MS=await H.unit(t,'Crassus',AM),OT=await H.unit(t,'Armageddon-pattern Medusa',AM),EX=await H.unit(t,'Macharius',AM);
console.log('TEST D — propagation : A='+A.n+', B='+B.n+', C='+C.n+', jumeau (même texte, autre faction)='+TW.n+' ('+TW.fac+'), profil différent='+DF.n+', sans l\'arme='+MS.n+', autre phrase='+OT.n+', exclue='+EX.n);
const SB='e|storm bolter',HK='e|hunter killer missile',ST='e|heavy stubber';
/* Dans une fiche : où se trouvent « Storm bolter » et « Hunter-killer missile » (règle, alternative) → sert au configurateur */
const where=(id,nameA,nameB)=>t.ev(([id,a,b])=>{const u=BLDSHARE.D.byId[id],M=BIBLCK.eqe().model(u),find=n=>{for(const r of M.rules)for(let ai=0;ai<r.alts.length;ai++)if(r.alts[ai].some(x=>CXDBG.raw.nk(x.n).replace(/s$/,'')===n))return{r:r.id,a:ai};return null};return{x:find(a),y:find(b)}},[id,nameA,nameB]);
/* même configuration (Storm bolter + Hunter-killer) évaluée par le moteur : nombre d'erreurs de restriction */
const pairErr=(id,a,b)=>t.ev(([id,a,b])=>{const u=BLDSHARE.D.byId[id],E=BIBLCK.eqe(),M=E.model(u),sz=window.EQADM.sz(u);if(!M||!M.usable||!sz||!E.counts(M,sz))return null;
 const find=n=>{for(const r of M.rules)for(let ai=0;ai<r.alts.length;ai++)if(r.alts[ai].some(x=>CXDBG.raw.nk(x.n).replace(/s$/,'')===n))return{r:r.id,a:ai,t:r.types};return null};
 const x=find(a),y=find(b);if(!x||!y||x.r===y.r)return null;const f=E.newFigs(M,sz),j=f.findIndex(g=>x.t.includes(g.t)&&y.t.includes(g.t));if(j<0)return null;f[j].c[x.r]=[x.a];f[j].c[y.r]=[y.a];
 return E.validate(M,sz,f).errors.filter(e=>e.adm).length},[id,a,b]);
const admN=id=>t.ev(id=>{const M=BIBLCK.eqe().model(BLDSHARE.D.byId[id]);return M.adm?M.adm.rel.map(r=>r.t+':'+r.origin):[]},id);
/* configurateur : choisit « x » puis dit si « y » est encore possible */
const cfgBlocks=async(c,nameX,nameY,via)=>{const w=await where(c.id,nameX,nameY);if(!w.x||!w.y)return{na:true};await H.openFig(t,c,0,via);const s0=await H.figState(t);await H.pick(t,w.x.r,w.x.a);const s1=await H.figState(t);const k=w.y.r+':'+w.y.a;return{before:s0.o[k]&&s0.o[k].ok,after:s1.o[k]&&s1.o[k].ok,why:s1.o[k]&&s1.o[k].why,head:s1.head}};

/* D0. conditions de l'essai : états de vérification calculés par l'application, fiche par fiche */
const D0=await t.ev(([a,id,sbH])=>{const A=window.EQADM,u=BLDSHARE.D.byId[id],s=A.sents(u).find(x=>/heavy stubber/i.test(x.t)),rel={sh:s.k,o:s.i,a:[a],b:[sbH],conds:[]},c=A.candidates(u,rel),st=x=>{const f=c.find(z=>z.u.id===x);return f?f.st:'absente'};return{o:s.i,n:{ok:c.filter(x=>x.st==='ok').length,diff:c.filter(x=>x.st==='diff').length,miss:c.filter(x=>x.st==='miss').length},ids:Object.fromEntries(Object.entries({B:'B',C:'C'}).map(([k])=>[k,0]))}},[SB,A.id,HK]);
const st=await t.ev(([ids,a,b,id0])=>{const A=window.EQADM,u=BLDSHARE.D.byId[id0],s=A.sents(u).find(x=>/heavy stubber/i.test(x.t)),c=A.candidates(u,{sh:s.k,o:s.i,a:[a],b:[b],conds:[]});const o={};Object.keys(ids).forEach(k=>{const f=c.find(z=>z.u.id===ids[k]);o[k]=f?f.st+(f.twin?'+jumeau':''):'absente'});return o},[{B:B.id,C:C.id,TW:TW.id,DF:DF.id,MS:MS.id,OT:OT.id,EX:EX.id},SB,HK,A.id]);
t.ok('D0. conditions : B, C, la fiche exclue et le jumeau sont « vérifiées » ; Malcador a la phrase mais un Storm bolter au profil différent ; Crassus n\'a pas l\'arme ; la Méduse n\'a pas la phrase',st.B==='ok'&&st.C==='ok'&&st.EX==='ok'&&st.TW==='ok+jumeau'&&st.DF==='diff'&&st.MS==='miss'&&st.OT==='absente',st);
const base=await H.digest(t,3);
const bp0=await cfgBlocks(B,'storm bolter','hunter killer missile');
t.ok('D0b. avant toute restriction : dans le configurateur de B, « Hunter-killer » reste disponible après « Storm bolter »',bp0.before===true&&bp0.after===true,bp0);

/* D1. création depuis A (écran réel) : restriction commune « Storm bolter incompatible avec Hunter-killer », fiche EX décochée */
await H.admOpen(t,A.id);
const r1=await H.uiRel(t,{t:'inc',a:SB,b:[HK],sc:'common',o:D0.o,off:[EX.id],note:'essai D',peek:async()=>t.ev(()=>{const c=document.getElementById('eqcands');return c?c.textContent:''})});
const tab=r1.peek||'';
t.ok('D1. le tableau montre les fiches vérifiées, celles au profil d\'arme différent (non appliquées tant qu\'on ne les approuve pas) et celles sans l\'arme',/fiches? vérifiée/.test(tab)&&/profil différent/.test(tab)&&/Malcador/.test(tab)&&/sans cette arme/.test(tab)&&/Crassus/.test(tab),tab.slice(0,500));
const D1=await t.ev(id=>{const c=CXDBG.raw.cx(),S=Object.values(c.eqs||{});const s=S[0];return{n:S.length,t:s&&s.t,a:s&&s.a,b:s&&s.b,ex:s&&s.ex,force:s&&s.force,from:s&&s.from&&s.from.unit,sg:s&&Object.keys(s.sg||{}),sh:!!(s&&s.sh),localA:((c.eq[window.EQADM.gid(BLDSHARE.D.byId[id])]||{}).rel||[]).length}},A.id);
t.ok('D1b. une seule règle commune enregistrée (armes + signatures vérifiées + phrase d\'origine), fiche exclue notée, aucune copie locale inutile sur A',!r1.err&&D1.n===1&&D1.t==='inc'&&D1.sg.length===2&&D1.sh&&D1.ex.join()===EX.id&&D1.from===A.id&&D1.localA===0,{r1:{err:r1.err,msg:r1.msg},D1});

/* D2. propagation vérifiée : écran du configurateur pour A, le jumeau, B et C ; fiches non concernées inchangées */
const res={};for(const [k,c] of Object.entries({A,TW,B,C}))res[k]=await cfgBlocks(c,'storm bolter','hunter killer missile');
t.ok('D2. configurateur : sur A, son jumeau, B et C, après « Storm bolter » le « Hunter-killer » est grisé avec la raison — sans avoir refait la restriction',Object.values(res).every(x=>x.before===true&&x.after===false&&/ne peut pas être pris avec/.test(x.why||'')),res);
const nores={};for(const [k,c] of Object.entries({DF,EX,OT}))nores[k]=await cfgBlocks(c,'storm bolter','hunter killer missile');
t.ok('D2b. configurateur : Malcador (profil d\'arme différent), Macharius (exclue) et la Méduse (autre phrase) ne sont PAS touchés',Object.values(nores).every(x=>x.after===true),nores);
const ms=await pairErr(MS.id,'storm bolter','hunter killer missile');
t.ok('D2c. Crassus (sans Hunter-killer) : la règle ne s\'applique pas, aucune erreur',ms===null||ms===0,ms);
/* validateur et analyseur sur B */
const D2=await t.ev(([id,sb,hk])=>{const E=BIBLCK.eqe(),u=BLDSHARE.D.byId[id],M=E.model(u),sz=1,find=n=>{for(const r of M.rules)for(let ai=0;ai<r.alts.length;ai++)if(r.alts[ai].some(x=>CXDBG.raw.nk(x.n).replace(/s$/,'')===n))return{r:r.id,a:ai};return null};
 const x=find('storm bolter'),y=find('hunter killer missile'),f=E.newFigs(M,sz);f[0].c[x.r]=[x.a];f[0].c[y.r]=[y.a];const f2=E.newFigs(M,sz);f2[0].c[x.r]=[x.a];
 const mk=ff=>({ref:'x',name:u.n,size:sz,pts:0,cfg:{lib:u.id,size:sz,figs:ff,wq:{},wn:{},wg:{}},subs:[]}),L0=BIBAST.test.mkList('astra-militarum',2000,'T');L0.units=[];
 return{bad:BIBLCK.unitStatus(mk(f)).s,ok:BIBLCK.unitStatus(mk(f2)).s,lgBad:BIBAST.legalOf(L0,[mk(f)],[]).ok,lgOk:BIBAST.legalOf(L0,[mk(f2)],[]).ok}},[B.id,SB,HK]);
t.ok('D2d. validateur et analyseur de listes (fiche B) : Storm bolter + Hunter-killer refusés, Storm bolter seul accepté',D2.bad==='bad'&&D2.ok==='ok'&&D2.lgBad===false&&D2.lgOk===true,D2);
/* exhaustif : sur TOUTE la bibliothèque, qui applique la règle ? exactement les fiches annoncées */
const ex=await t.ev(async([id,a,b,exId])=>{const D=BLDSHARE.D,A=window.EQADM,E=BIBLCK.eqe(),u=D.byId[id],s=A.sents(u).find(x=>/heavy stubber/i.test(x.t)),c=A.candidates(u,{sh:s.k,o:s.i,a:[a],b:[b],conds:[]});
 const want=new Set([id].concat(c.filter(x=>x.st==='ok'&&x.u.id!==exId).map(x=>x.u.id)));const got=new Set(),n={both:0};
 for(const x of D.units){if(!x.wp||!((x.wp.opt||[]).length||x.wp.loadout))continue;const M=E.model(x);if(M&&M.adm&&M.adm.rel.some(r=>r.t==='inc'&&r.origin==='common'))got.add(x.id)}
 return{want:want.size,got:got.size,missing:[...want].filter(k=>!got.has(k)).length,extra:[...got].filter(k=>!want.has(k)).map(k=>D.byId[k].n+' '+D.byId[k]._c)}},[A.id,SB,HK,EX.id]);
t.ok('D2e. toute la bibliothèque : la règle commune est appliquée à exactement les '+ex.want+' fiches vérifiées (ni plus, ni moins)',ex.want>=40&&ex.missing===0&&ex.extra.length===0,ex);
const lib=await t.ev(([id,a,b,exId])=>{const D=BLDSHARE.D,A=window.EQADM,E=BIBLCK.eqe(),u=D.byId[id],s=A.sents(u).find(x=>/heavy stubber/i.test(x.t)),c=A.candidates(u,{sh:s.k,o:s.i,a:[a],b:[b],conds:[]});
 const want=new Set([id].concat(c.filter(x=>x.st==='ok'&&x.u.id!==exId).map(x=>x.u.id)));
 const pair=x=>{const M=E.model(x),sz=A.sz(x);if(!M||!M.usable||!sz||!E.counts(M,sz))return null;const find=n=>{for(const r of M.rules)for(let ai=0;ai<r.alts.length;ai++)if(r.alts[ai].some(z=>CXDBG.raw.nk(z.n).replace(/s$/,'')===n))return{r:r.id,a:ai,t:r.types};return null};
  const p=find('storm bolter'),q=find('hunter killer missile');if(!p||!q||p.r===q.r)return null;const f=E.newFigs(M,sz),j=f.findIndex(g=>p.t.includes(g.t)&&q.t.includes(g.t));if(j<0)return null;f[j].c[p.r]=[p.a];f[j].c[q.r]=[q.a];return E.validate(M,sz,f).errors.filter(e=>e.adm).length};
 const out={tested:0,errIn:0,errOut:[],noErrIn:[]};
 for(const x of D.units){if(!x.wp||!((x.wp.opt||[]).length||x.wp.loadout))continue;const r=pair(x);if(r==null)continue;out.tested++;const inSet=want.has(x.id);if(r>0&&!inSet)out.errOut.push(x.n+' '+x._c);else if(r===0&&inSet)out.noErrIn.push(x.n+' '+x._c);else if(r>0)out.errIn++}
 return out},[A.id,SB,HK,EX.id]);
t.ok('D2f. comportement du moteur sur toute la bibliothèque ('+lib.tested+' fiches où les deux armes sont choisissables) : Storm bolter + Hunter-killer est refusé dans les '+lib.errIn+' fiches annoncées, et dans aucune autre',lib.errIn>=40&&lib.errOut.length===0&&lib.noErrIn.length===0,lib);

/* D3. restrictions propres à A : fiche seule, figurine seule → ne se propagent pas (B, C, DF intacts) */
await t.wait(100);
const snap1=await H.digest(t,3);
await H.admOpen(t,A.id);
const r3=await H.uiRel(t,{t:'qty',a:'e|heavy flamer',max:1,sc:'unit'});
const mk=await t.ev(id=>{const M=BIBLCK.eqe().model(BLDSHARE.D.byId[id]);return M.types[0].k},A.id);
const r4=await H.uiRel(t,{t:'inc',a:'e|heavy bolter',b:['e|lascannon'],sc:'model',ty:[mk]});
const snap2=await H.digest(t,3);const ch=H.diff(snap1,snap2);
const expectChanged=new Set([A.id,TW.id]);
t.ok('D3. une restriction « cette fiche seulement » et une restriction « certaines figurines » créées sur A : seules A et sa fiche jumelle (même texte) changent — B, C et toutes les autres fiches de la bibliothèque sont strictement identiques',!r3.err&&!r4.err&&ch.length>=1&&ch.every(k=>expectChanged.has(k)),{r3:r3.err,r4:r4.err,changed:ch.map(k=>BLDSHARE_NAME(k))});
function BLDSHARE_NAME(k){return k}
const adm=await Promise.all([A,TW,B,C].map(c=>admN(c.id)));
t.ok('D3b. relations lues par le moteur : A et son jumeau en ont 3 (commune + propre + figurine), B et C seulement la commune',adm[0].length===3&&adm[1].length===3&&adm[2].join()==='inc:common'&&adm[3].join()==='inc:common',adm);

/* D4. modification depuis B (écran réel) : la correction se répercute sur A, C et le jumeau */
await H.admOpen(t,B.id);
const txtB=await H.admText(t);
t.ok('D4a. l\'écran de B montre la règle commune, son origine, le nombre de fiches concernées et les actions',/Règle commune/.test(txtB)&&/Concerne \d+ fiches? sur \d+/.test(txtB)&&/Modifier pour toutes les fiches concernées/.test(txtB)&&/Détacher cette fiche/.test(txtB)&&/Créée depuis « Char de Combat Leman Russ/.test(txtB),txtB.slice(txtB.indexOf('Règles communes'),txtB.indexOf('Règles communes')+700));
await t.p.click('[data-cx=eqcedit]');await t.wait(300);
await t.p.selectOption('#eqf select[data-cxf="a"]',ST);
await t.p.click('#eqf [data-cx=eqfsave]');await t.wait(450);
const D4=await t.ev(()=>{const e=document.querySelector('#eqf .cxer');return e?e.textContent:''});
const res2={};for(const [k,c] of Object.entries({A,B,C,TW}))res2[k]=await cfgBlocks(c,'heavy stubber','hunter killer missile');
const res2b={};for(const [k,c] of Object.entries({A,B,C}))res2b[k]=await cfgBlocks(c,'storm bolter','hunter killer missile');
t.ok('D4. après la modification faite depuis B (Heavy stubber au lieu de Storm bolter) : A, B, C et le jumeau bloquent maintenant « Heavy stubber + Hunter-killer » ; plus « Storm bolter + Hunter-killer »',!D4&&Object.values(res2).every(x=>x.after===false)&&Object.values(res2b).every(x=>x.after===true),{D4,res2,res2b});
const df2=await cfgBlocks(DF,'heavy stubber','hunter killer missile');
t.ok('D4b. Malcador : le Heavy stubber est identique, la règle de la paire (Heavy stubber / Hunter-killer) est donc vérifiée pour lui et s\'applique ; l\'exclue (Macharius) reste hors règle',df2.after===false,df2);
const ex2=await cfgBlocks(EX,'heavy stubber','hunter killer missile');
t.ok('D4c. la fiche exclue à la création reste exclue après modification (choix de l\'administrateur conservé)',ex2.after===true,ex2);

/* D5. retour à la paire d'origine (depuis A) → Malcador a de nouveau un profil différent ; approbation manuelle puis retrait */
await H.admOpen(t,A.id);await t.p.click('[data-cx=eqcedit]');await t.wait(300);await t.p.selectOption('#eqf select[data-cxf="a"]',SB);await t.p.click('#eqf [data-cx=eqfsave]');await t.wait(450);
const df3=await cfgBlocks(DF,'storm bolter','hunter killer missile');
await H.admOpen(t,DF.id);const txtD=await H.admText(t);
t.ok('D5. de nouveau Storm bolter / Hunter-killer : Malcador (profil différent) n\'est pas touché ; son écran explique la différence et propose « Appliquer quand même »',df3.after===true&&/profil de « Bolter Storm » diffère|profil de « Storm bolter » diffère|diffère de celui de la fiche d'origine/.test(txtD)&&/Appliquer quand même à cette fiche/.test(txtD),{df3,t:txtD.slice(txtD.indexOf('Règles communes'),txtD.indexOf('Règles communes')+600)});
await t.p.click('[data-cx=eqcfor][data-on="1"]');await t.wait(400);
const df4=await cfgBlocks(DF,'storm bolter','hunter killer missile');
await H.admOpen(t,DF.id);await t.p.click('[data-cx=eqcfor][data-on="0"]');await t.wait(400);
const df5=await cfgBlocks(DF,'storm bolter','hunter killer missile');
t.ok('D5b. « Appliquer quand même » : la règle s\'applique à Malcador (décision explicite) ; « Ne plus appliquer » la retire — aucune autre fiche touchée',df4.after===false&&df5.after===true,{df4,df5});

/* D5c. exclure sans créer de copie : l'administrateur a vu la différence de profil et ne veut pas de la règle sur cette fiche */
await H.admOpen(t,DF.id);await t.p.click('[data-cx=eqcexc]');await t.wait(400);
const txtX=await H.admText(t);
const exc=await t.ev(id=>{const c=CXDBG.raw.cx(),u=BLDSHARE.D.byId[id],S=Object.values(c.eqs)[0];return{ex:S.ex.includes(id),local:!!c.eq[window.EQADM.gid(u)],cdiff:window.EQADM.analyse(u).P.filter(x=>x.k==='cdiff').length}},DF.id);
const dfx=await cfgBlocks(DF,'storm bolter','hunter killer missile');
t.ok('D5c. « Ne pas appliquer à cette fiche » (différence de profil vue, décision de l\'administrateur) : la règle ne s\'applique pas, aucune copie ni donnée locale n\'est créée, l\'alerte « profil différent » disparaît, la fiche est dite « exclue »',exc.ex&&!exc.local&&exc.cdiff===0&&dfx.after===true&&/exclue de cette règle/.test(txtX),{exc,dfx});
await H.admOpen(t,DF.id);await t.p.click('[data-cx=eqcre]');await t.wait(300);

/* D6. fiche exclue : « Soumettre de nouveau » ; fiche détachée : garde son comportement */
await H.admOpen(t,EX.id);const txtE=await H.admText(t);
const exBtn=/Soumettre de nouveau à la règle commune/.test(txtE);
await t.p.click('[data-cx=eqcre]');await t.wait(400);const ex3=await cfgBlocks(EX,'storm bolter','hunter killer missile');
t.ok('D6. Macharius (exclue à la création) : « Soumettre de nouveau à la règle commune » → la règle s\'applique',exBtn&&ex3.after===false,{exBtn,ex3});
await H.admOpen(t,C.id);await t.p.click('[data-cx=eqcdet]');await t.wait(400);
const detC=await t.ev(id=>{const c=CXDBG.raw.cx(),u=BLDSHARE.D.byId[id],d=c.eq[window.EQADM.gid(u)],S=Object.values(c.eqs)[0];return{copies:(d&&d.rel||[]).filter(r=>r.detached).length,ex:S.ex.includes(id)}},C.id);
/* la règle commune est modifiée depuis A (paire Heavy stubber / Hunter-killer) : C, détachée, garde l'ancienne */
await H.admOpen(t,A.id);await t.p.click('[data-cx=eqcedit]');await t.wait(300);await t.p.selectOption('#eqf select[data-cxf="a"]',ST);await t.p.click('#eqf [data-cx=eqfsave]');await t.wait(450);
const cC={sb:await cfgBlocks(C,'storm bolter','hunter killer missile'),st:await cfgBlocks(C,'heavy stubber','hunter killer missile')},cB={sb:await cfgBlocks(B,'storm bolter','hunter killer missile'),st:await cfgBlocks(B,'heavy stubber','hunter killer missile')};
t.ok('D6b. C détachée : copie locale conservée, elle garde « Storm bolter / Hunter-killer » ; B (restée liée) suit la modification « Heavy stubber / Hunter-killer »',detC.copies===1&&detC.ex&&cC.sb.after===false&&cC.st.after===true&&cB.sb.after===true&&cB.st.after===false,{detC,cC,cB});

/* D7. suppression pour toutes les fiches, annulation, sauvegarde : rien n'est perdu */
await H.admOpen(t,B.id);await t.p.click('[data-cx=eqcdel]');await t.wait(500);
const del=await t.ev(()=>({eqs:Object.keys(CXDBG.raw.cx().eqs||{}).length,bak:(CXDBG.raw.cx().eqbak||[]).length}));
const gone=await cfgBlocks(B,'heavy stubber','hunter killer missile');const goneC=await cfgBlocks(C,'storm bolter','hunter killer missile');
t.ok('D7. suppression de la règle commune depuis B : B, A et les autres ne la subissent plus ; C garde SA copie détachée ; une sauvegarde a été faite avant',del.eqs===0&&del.bak>=1&&gone.after===true&&goneC.after===false,{del,gone,goneC});
const und=await t.ev(()=>{const h=window.EQADM.hist().find(x=>x.ref&&x.ref.eqs&&!x.undone&&/supprimée/.test(x.label));return h?{label:h.label,ok:window.EQADM.undo(h.id)}:null});
const back=await cfgBlocks(B,'heavy stubber','hunter killer missile');
t.ok('D7b. historique : « Règle commune supprimée » est annulable ; B retrouve la règle',und&&und.ok&&back.after===false,{und,back});
await t.ev(()=>{const h=window.EQADM.hist().find(x=>x.ref&&x.ref.eqs&&!x.undone&&/supprimée/.test(x.label));if(h)window.EQADM.undo(h.id)});
/* sauvegarde : restaurer l'état d'avant la suppression */
await H.admOpen(t,B.id);await t.p.click('[data-cx=eqcdel]');await t.wait(500);
const rs=await t.ev(()=>{const A=window.EQADM,c=CXDBG.raw.cx(),bk=(c.eqbak||[]).find(b=>/avant suppression/.test(b.reason));if(!bk)return{err:'pas de sauvegarde'};const n0=Object.keys(c.eqs||{}).length,m=A.restore(bk.id);return{err:m,n0,n1:Object.keys(CXDBG.raw.cx().eqs||{}).length,exp:JSON.parse(A.exportData()).type}});
t.ok('D7c. restauration de la sauvegarde faite avant la suppression : la règle commune revient ; export disponible',!rs.err&&rs.n0===0&&rs.n1===1&&rs.exp==='corrections-equipement',rs);

/* D8. retour complet : tout annuler → la bibliothèque est strictement identique à l'état initial (toutes les fiches) */
await t.ev(()=>{const A=window.EQADM;let g=0;while(g++<60){const h=A.hist().find(x=>x.ref&&(x.ref.eq||x.ref.eqs||x.ref.eqrestore)&&!x.undone);if(!h)break;A.undo(h.id)}});
const fin=await H.digest(t,3),dd=H.diff(base,fin);
const left=await t.ev(()=>({eq:Object.keys(CXDBG.raw.cx().eq||{}).length,eqs:Object.keys(CXDBG.raw.cx().eqs||{}).length}));
t.ok('D8. tout annuler depuis l\'historique : les '+Object.keys(base).length+' fiches ont exactement le comportement de départ, plus aucune donnée d\'équipement',dd.length===0&&left.eq===0&&left.eqs===0,{dd:dd.slice(0,5),left});
await t.end()})()
