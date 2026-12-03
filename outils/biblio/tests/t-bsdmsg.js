/* TEST — messages d'erreur BSData : traduits en français (plus d'anglais « (BSData) » dans les fenêtres « Retour impossible »). */
const H=require('./eqh.js');
(async()=>{const t=await H.start(process.argv[2]);console.log('TEST MESSAGES BSDATA EN FRANÇAIS');
const L=[['All models must have the same weapons',/même arme/],['All Thunderkyn models must have the same weapon',/Toutes les figurines .* même arme/],['All models must be equipped with the same weapon',/même arme/],['Squad size must be 10',/exactement 10/],['Cannot take more 2 of these types of weapons.',/Au plus 2/],['8 Token per 5 Models',/jeton|jetons/i],['Cannot take Foo with less than 10 models in unit',/moins de 10/],['Can only be taken if there are 10 models in the squad',/10 figurines/],['An Attached Unit can only take 1 Enhancement.',/une seule amélioration/],['Requires at least 5 models in unit to take a heavy weapon',/au moins 5/],['cannot have both a hammer and a scourge',/à la fois/],['Max 1 plasma pistol per 5 models',/Au plus 1/],['Max 2 Heavy Intercessors with Jump Pack',/Au plus 2/]];
const r=await t.ev(async l=>{await BIB.init();return l.map(x=>BSD._tr(x[0]))},L);
L.forEach((x,i)=>t.ok('B'+(i+1)+'. « '+x[0]+' » → '+r[i],x[1].test(r[i])&&!/BSData/.test(r[i]),r[i]));
await t.end()})();
