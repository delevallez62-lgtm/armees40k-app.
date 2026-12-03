/* TEST — traducteur neuronal local : 68 phrases réelles de la bibliothèque V11 (aptitudes, restrictions/options d'équipement, stratagèmes, règles d'armée,
   composition d'unité, effets d'équipement et améliorations), traduites par le VRAI moteur dans le navigateur, puis comparées aux traductions françaises déjà validées.
   + contrôles de sens : des traductions volontairement FAUSSES (obligation au lieu de permission, négation perdue, quantité changée…) doivent être signalées.
   Résultats complets : tests/nmt-resultats.json */
const H=require('./eqh.js'),fs=require('fs'),path=require('path');
(async()=>{const t=await H.start(process.argv[2]);console.log('TEST NMT 2 — 68 phrases réelles + contrôles de sens');
await t.ev(()=>{window.NMT_BASE='http://localhost:8765/nmt/'});
const inst=await t.ev(()=>NMT.install());t.ok('M0. modèle installé',inst.ok,inst);
const P=JSON.parse(fs.readFileSync(path.join(__dirname,'nmt-phrases.json'),'utf8'));
const res=await t.ev(async items=>{const out=[];for(const x of items){const t0=performance.now();let r;try{r=await NMT.propose(x.en)}catch(e){r={fail:String(e.message||e)}}out.push({fr:r.fr,st:r.status&&r.status.k,alerts:r.alerts,ok:r.ok,neural:r.neural,mem:r.mem,fail:r.fail,ms:Math.round(performance.now()-t0)})}return out},P);
const tok=s=>(String(s||'').toLowerCase().replace(/[’]/g,"'").match(/[a-zàâäçéèêëîïôöùûüÿœ0-9]+(?:'[a-zàâäçéèêëîïôöùûüÿœ0-9]+)?/g)||[]);
const f1=(a,b)=>{const A=tok(a),B=tok(b),m=new Map();B.forEach(w=>m.set(w,(m.get(w)||0)+1));let c=0;A.forEach(w=>{if(m.get(w)>0){c++;m.set(w,m.get(w)-1)}});return c?2*c/(A.length+B.length):0};
const nums=s=>(String(s).match(/\d+(?:[.,]\d+)?(?:\+|"|%)?|\b\d*D\d+\b/gi)||[]).map(x=>x.toUpperCase().replace(',','.')).sort().join(' ');
let nOk=0,silent=0,fiable=0,forb=0,sumF=0,inc=0,ver=0,ms=0,mx=0;const rows=[];
res.forEach((r,i)=>{const x=P[i];if(r.fr&&!r.fail)nOk++;const F=f1(r.fr,x.ref);sumF+=F;ms+=r.ms;mx=Math.max(mx,r.ms);
 const numDiff=nums(x.en)!==nums(r.fr);if(numDiff&&r.st!=='inc')silent++;if(r.st==='fia')fiable++;if(r.st==='inc')inc++;if(r.st==='ver')ver++;
 if(/\b(rouleau|re-rouler|reroul|rouler le)\b/i.test(r.fr||'')&&!(r.alerts||[]).some(a=>a.lv==='bad'))forb++;
 rows.push({cat:x.cat,kind:x.kind,feat:x.feat,en:x.en,ref:x.ref,fr:r.fr,status:r.st,alerts:(r.alerts||[]).map(a=>a.lv+': '+a.msg),f1:+F.toFixed(3),ms:r.ms})});
t.ok('M1. les 68 phrases sont traduites sans erreur ('+nOk+'/'+P.length+')',nOk===P.length,{nOk});
t.ok('M2. AUCUNE erreur de nombre/valeur silencieuse : chaque différence de nombre, de portée ou de jet est signalée « incertaine » ('+silent+' silencieuse)',silent===0,{silent});
t.ok('M3. aucune traduction neuronale n\'est jamais présentée comme « fiable » ('+fiable+')',fiable===0,{fiable});
t.ok('M4. aucun terme mal traduit connu (« rouleau », « re-rouler »…) ne passe sans alerte ('+forb+')',forb===0,{forb});
const mean=sumF/P.length;
t.ok('M5. ressemblance moyenne avec les traductions déjà validées (F1 par mots) ≥ 0,70 : '+mean.toFixed(3),mean>=0.70,{mean});
console.log('   statuts : '+ver+' à vérifier · '+inc+' incertaines · '+fiable+' fiables ; temps moyen '+Math.round(ms/P.length)+' ms/phrase, maximum '+mx+' ms');
const by={};rows.forEach(r=>{by[r.cat]=by[r.cat]||{n:0,f:0,inc:0};by[r.cat].n++;by[r.cat].f+=r.f1;if(r.status==='inc')by[r.cat].inc++});
Object.keys(by).forEach(k=>console.log('   · '+k+' : '+by[k].n+' phrases, F1 '+(by[k].f/by[k].n).toFixed(2)+', '+by[k].inc+' incertaine(s)'));
/* contrôles de sens : traductions volontairement fausses */
const BAD=[
 ['Up to two models can replace their weapons with a plasma gun.','Deux modèles doivent remplacer leurs armes par un pistolet à plasma.','permission→obligation, « jusqu\'à » perdu'],
 ['Each model in this unit can make a Normal move.','Un modèle de cette unité peut effectuer un mouvement Normal.','« each » perdu'],
 ['This unit cannot be targeted by ranged attacks.','Cette unité peut être ciblée par des attaques à distance.','négation perdue'],
 ['Once per battle, you can re-roll one Hit roll.','Une fois par tour, vous pouvez relancer un jet de touche.','« bataille » devenue « tour »'],
 ['Select one model within 6" of this unit.','Choisissez une figurine à 9" de cette unité.','portée changée'],
 ['On a 4+, do not remove that model from play.','Sur 5+, ne retirez pas cette figurine du jeu.','valeur changée'],
 ['Models in this unit must be Wholly within 6" of the objective.','Les figurines de cette unité doivent être à 6" de l\'objectif.','« wholly » perdu'],
 ['Add 1 to the Hit roll.','Ajoutez 2 au jet de touche.','nombre changé'],
 ['Up to three models can take a melta gun.','Trois figurines peuvent prendre un fuseur.','« up to » perdu'],
 ['Before the battle, this unit may be placed in Strategic Reserves.','Après la bataille, cette unité peut être placée en Réserves stratégiques.','« before » → « après »'],
 ['This model can replace its boltgun with one plasma gun.','Cette figurine doit remplacer son bolter par un pistolet à plasma.','« can » → « doit »'],
 ['This unit must not be selected as the target of this Stratagem.','Cette unité peut être sélectionnée comme cible de ce stratagème.','« must not » → « peut »'],
 ['For every five models in this unit, one model can take a missile launcher.','Pour chaque figurine de cette unité, une figurine peut prendre un lance-missiles.','« for every five » → « pour chaque »'],
 ['You can re-roll the Hit roll.','Vous pouvez re-rouler le rouleau Hit.','terme du glossaire mal rendu']];
const GOOD=[
 ['Up to two models can replace their weapons with a plasma gun.','Jusqu\'à deux figurines peuvent remplacer leurs armes par un pistolet à plasma.'],
 ['Each model in this unit can make a Normal move.','Chaque figurine de cette unité peut effectuer un mouvement Normal.'],
 ['This unit cannot be targeted by ranged attacks.','Cette unité ne peut pas être ciblée par des attaques à distance.'],
 ['Once per battle, you can re-roll one Hit roll.','Une fois par bataille, vous pouvez relancer un jet de touche.'],
 ['Select one model within 6" of this unit.','Choisissez une figurine à 6" ou moins de cette unité.'],
 ['On a 4+, do not remove that model from play.','Sur 4+, ne retirez pas cette figurine du jeu.'],
 ['For every five models in this unit, one model can take a missile launcher.','Pour chaque tranche de cinq figurines de cette unité, une figurine peut prendre un lance-missiles.'],
 ['Models in this unit must be Wholly within 6" of the objective.','Les figurines de cette unité doivent être entièrement à 6" ou moins de l\'objectif.']];
const cb=await t.ev(L=>L.map(([en,fr])=>{const c=NMT.checks(en,fr,{});return c.alerts.some(a=>a.lv==='bad')}),BAD);
const miss=BAD.filter((_,i)=>!cb[i]).map(x=>x[2]);
t.ok('M6. 14 traductions volontairement fausses (obligation/permission, négation, quantité, portée, « avant/après », période…) : toutes signalées « incertaines » ('+cb.filter(Boolean).length+'/14)',miss.length===0,{manquées:miss});
const cg=await t.ev(L=>L.map(([en,fr])=>NMT.checks(en,fr,{}).alerts.filter(a=>a.lv==='bad').map(a=>a.msg)),GOOD);
const fp=GOOD.map((x,i)=>cg[i].length?x[0]+' → '+cg[i].join(' | '):null).filter(Boolean);
t.ok('M7. 8 bonnes traductions de ces mêmes phrases ne déclenchent aucune fausse alerte grave ('+fp.length+' fausse(s) alerte(s))',fp.length===0,{fp});
fs.writeFileSync(path.join(__dirname,'nmt-resultats.json'),JSON.stringify({date:new Date().toISOString(),n:P.length,moyenneF1:+mean.toFixed(3),statuts:{ver,inc,fiable},msMoyen:Math.round(ms/P.length),msMax:mx,parCategorie:by,lignes:rows},null,1));
await t.end()})();
