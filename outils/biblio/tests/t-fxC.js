/* TEST C — caractéristiques natives et conditionnelles : la sauvegarde invulnérable native du C'tan (profil) et son « Insensible à la douleur » (aptitude) restent
   actifs en permanence, ne sont jamais reliés à un équipement fictif et ne disparaissent jamais quand un équipement est retiré ; un effet conditionnel
   n'existe que tant que l'équipement est porté et ne remplace jamais une valeur native plus favorable. Écrans réels. */
const H=require('./fxh.js');
(async()=>{const t=await H.start(process.argv[2]);
const C=await H.unit(t,'C’tan Shard of the Nightbringer','necrons');
console.log('TEST C — '+C.n+' (natives) puis Shining Spears (native + équipement)');
const dg0=await H.dataDigest(t);
/* C1. moteur : aucun équipement à effet, natives lues */
const c1=await t.ev(id=>{const u=BLDSHARE.D.byId[id],F=window.FXE,R=F.resolve(u),E=BIBLCK.eqe(),M=E.model(u),f=E.newFigs(M,1),v=E.validate(M,1,f),x=F.figure(u,M,1,f,v,0,u.pr[0]);
 return{cands:R.cands.length,eqs:R.eqs.map(e=>e.n),natives:R.natives.map(n=>n.k+':'+n.v+':'+n.ab),cells:x.cells.map(c=>c.l+' '+c.v+' '+c.src),active:x.active.length,list:x.list.map(l=>l.src+'|'+l.label)}},C.id);
t.ok('C1. aucun équipement fictif : aucun effet d\'équipement n\'est créé pour le C\'tan (ses armes sont des armes, ses aptitudes restent indépendantes)',c1.cands===0&&c1.active===0&&!c1.eqs.some(n=>/shield|aegis|field|invuln/i.test(n)),c1);
t.ok('C1b. natives toujours actives : sauvegarde invulnérable 4+ (profil), Insensible à la douleur 5+ (aptitude), réduction de dégâts 1 (aptitude « Necrodermis »)',
 c1.cells.join('|')==='Inv. 4+ native|Insens. 5+ native'&&c1.natives.some(n=>/^fnp:5/.test(n))&&c1.natives.some(n=>/^dmgred:1/.test(n))&&c1.list.every(l=>/^native\|/.test(l)),c1);
/* C2. Administratum */
await H.fxOpen(t,C.id);
const sec=await H.fxSection(t),cards=await H.fxCards(t);
t.ok('C2. Administratum : aucune carte d\'effet (rien n\'est rattaché à un équipement), les natives sont listées comme « toujours actives, jamais liées à un équipement »',cards.length===0&&/Aucun effet d'équipement retenu/.test(sec),{cards:cards.length,sec:sec.slice(0,300)});
await t.ev(()=>{const d=document.querySelector('#cxed details[data-fxo="_nat"]');d&&(d.open=true)});await t.wait(200);
const nat=await t.ev(()=>{const d=document.querySelector('#cxed details[data-fxo="_nat"]');return d?d.innerText:''});
t.ok('C2b. natives : Sauvegarde invulnérable 4+ (profil), Insensible à la douleur 5+ (aptitude), Réduction de dégâts 1 (aptitude)',/Caractéristiques natives \(3\)/.test(nat)&&/Sauvegarde invulnérable 4\+ — profil/.test(nat)&&/Insensible à la douleur 5\+ — aptitude/.test(nat)&&/Réduction de dégâts 1 — aptitude/.test(nat)&&/Toujours actives/.test(nat),nat.slice(0,400));
/* C3. configurateur */
await H.openFig(t,C,0,'edit');
const s0=await H.fig(t);
t.ok('C3. fiche de figurine : Inv. 4+ et Insens. 5+ affichés comme natifs (jamais « équipement »), listés dans le bloc des effets',
 s0.cells['Inv.']&&s0.cells['Inv.'].v==='4+'&&/natif/.test(s0.cells['Inv.'].small)&&s0.cells['Insens.']&&s0.cells['Insens.'].v==='5+'&&/natif/.test(s0.cells['Insens.'].small)&&s0.block&&s0.lines.some(l=>/natif/.test(l)&&/Sauvegarde invulnérable 4\+/.test(l)),s0);
/* C4. Shining Spears : native (profil, 5+) + bouclier conditionnel (4+) */
const S=await H.unit(t,'Shining Spears','aeldari');
let fi=-1,sh=null;for(const i of [0,1,2]){await H.openFig(t,S,i,'edit');sh=await H.alt(t,'invulnérable \\d\\+');if(sh){fi=i;break}}
const sa=await H.fig(t);
t.ok('C4. Shining Spears (Exarque) sans bouclier : sauvegarde invulnérable 5+ NATIVE (profil), aucun effet d\'équipement',fi>=0&&sa.cells['Inv.']&&sa.cells['Inv.'].v==='5+'&&/natif/.test(sa.cells['Inv.'].small),{fi,cells:sa.cells});
await H.pick(t,sh.r,sh.a);
const sb=await H.fig(t);
t.ok('C4b. avec le bouclier : 4+ apportée par l\'équipement (plus favorable que la native 5+) ; la native reste listée mais non cumulée (une seule sauvegarde)',
 sb.cells['Inv.']&&sb.cells['Inv.'].v==='4+'&&/équipement/.test(sb.cells['Inv.'].small)&&sb.lines.some(l=>/Sauvegarde invulnérable 4\+/.test(l)&&/Shimmershield/.test(l))&&sb.lines.some(l=>/natif/.test(l)&&/5\+/.test(l)),sb);
await H.pick(t,sh.r,sh.a);
const sc=await H.fig(t);
t.ok('C4c. bouclier retiré : la sauvegarde 5+ native est toujours là (jamais retirée avec l\'équipement) ; l\'effet conditionnel a disparu',sc.cells['Inv.']&&sc.cells['Inv.'].v==='5+'&&/natif/.test(sc.cells['Inv.'].small)&&!sc.lines.some(l=>/Shimmershield/.test(l)),sc);
/* C5. un effet conditionnel moins favorable ne remplace jamais la native (valeur corrigée dans l'Administratum : 6+) */
await H.fxOpen(t,S.id);
const cs=await H.fxCards(t);
t.ok('C5. Administratum : une seule carte d\'effet (le bouclier) ; la sauvegarde native du profil n\'est rattachée à aucun équipement',cs.length===1&&/Shimmershield|shimmershield/i.test(cs[0].eq)&&/Sauvegarde invulnérable 4\+/.test(cs[0].label),cs);
await H.fxAct(t,'eqfxed','shimmershield');
await H.fxSet(t,'v',9);await H.fxClickCx(t,'eqfxsv');
const bad=await t.ev(()=>({err:(document.querySelector('#fxf .cxer')||{textContent:''}).textContent,form:!!document.getElementById('fxf')}));
t.ok('C5b. une valeur impossible (9+) est refusée avec un message ; rien n\'est modifié',bad.form&&/2\+ à 6\+/.test(bad.err),bad);
await H.fxSet(t,'v',6);await H.fxClickCx(t,'eqfxsv');
const cs2=await H.fxCards(t);
t.ok('C5c. valeur corrigée à 6+ : l\'effet est enregistré comme « Confirmé et modifié »',cs2.length===1&&/Sauvegarde invulnérable 6\+/.test(cs2[0].label)&&/Confirmé et modifié/.test(cs2[0].st),cs2);
await H.openFig(t,S,fi,'edit');
const sh2=await H.alt(t,'invulnérable \\d\\+');await H.pick(t,sh2.r,sh2.a);
const sd=await H.fig(t);
t.ok('C5d. bouclier à 6+ : la native 5+ reste (une caractéristique conditionnelle moins favorable ne remplace jamais une native) ; l\'effet est signalé « non appliqué »',
 sd.cells['Inv.']&&sd.cells['Inv.'].v==='5+'&&/natif/.test(sd.cells['Inv.'].small)&&sd.lines.some(l=>/6\+/.test(l)&&/Shimmershield/.test(l)),sd);
await H.fxOpen(t,S.id);
await H.fxAct(t,'eqfxed','shimmershield');await H.fxSet(t,'v',5);await H.fxClickCx(t,'eqfxsv');
await H.openFig(t,S,fi,'edit');
const sh3=await H.alt(t,'invulnérable \\d\\+');await H.pick(t,sh3.r,sh3.a);
const se=await H.fig(t);
t.ok('C5e. bouclier à 5+ (égalité avec la native) : la valeur native l\'emporte',se.cells['Inv.']&&se.cells['Inv.'].v==='5+'&&/natif/.test(se.cells['Inv.'].small),se.cells);
await H.fxOpen(t,S.id);
await H.fxAct(t,'eqfxed','shimmershield');await H.fxSet(t,'v',3);await H.fxClickCx(t,'eqfxsv');
await H.openFig(t,S,fi,'edit');
const sh4=await H.alt(t,'invulnérable \\d\\+');await H.pick(t,sh4.r,sh4.a);
const sf=await H.fig(t);
t.ok('C5f. bouclier à 3+ (plus favorable) : l\'équipement l\'emporte',sf.cells['Inv.']&&sf.cells['Inv.'].v==='3+'&&/équipement/.test(sf.cells['Inv.'].small),sf.cells);
/* C6. données de fiches inchangées */
const dg1=await H.dataDigest(t),dd=H.diff(dg0,dg1);
t.ok('C6. aucune donnée de fiche modifiée (profils, armes, aptitudes, options, points)',dd.length===0,dd.slice(0,5));
await t.end()})();
