/* TEST — Administratum : les textes anglais sont montrés aussi en français (sans clic). Sans modèle : phrase française d'explication ; avec modèle : traduction automatique « à vérifier » non enregistrée. */
const H=require('./eqh.js');
(async()=>{const t=await H.start(process.argv[2]);console.log('TEST ADMINISTRATUM EN FRANÇAIS');
await t.ev(()=>{window.NMT_BASE='http://localhost:8765/nmt/'});
const EN='Up to two models can replace their combi-weapon with one plasma pistol and one chainsword.';
const h0=await t.ev(en=>NMT.autoHtml(en,"option d'équipement"),EN);
t.ok('F1. sans modèle : phrase française qui explique comment obtenir la traduction (pas de texte anglais seul)',/encore en anglais/.test(h0)&&/traducteur local/.test(h0),h0.slice(0,200));
const inst=await t.ev(()=>NMT.install());t.ok('F2. modèle installé',inst.ok,inst);
const h1=await t.ev(en=>NMT.autoHtml(en,"option d'équipement"),EN);
t.ok('F3. avec modèle : en cours puis traduction automatique affichée',/Traduction en français en cours|Traduction automatique/.test(h1),h1.slice(0,120));
await t.ev(en=>{const d=document.createElement('div');d.id='tz';d.innerHTML=NMT.autoHtml(en,"option d'équipement");document.body.appendChild(d)},EN);
let fin='';for(let i=0;i<40&&!/Traduction automatique \(/.test(fin);i++){await t.wait(500);fin=await t.ev(()=>document.getElementById('tz').textContent)}
t.ok('F4. la traduction française apparaît seule dans la page, marquée « à vérifier »',/Traduction automatique \(/.test(fin)&&/mod[eè]le|figurine/i.test(fin),fin.slice(0,200));
const kept=await t.ev(en=>{const lb=LB?LB():null;return lb&&lb.tm?Object.keys(lb.tm).filter(k=>k.startsWith('t:')&&lb.tm[k].fr&&/chainsword|épée tronçonneuse|pistolet à plasma/i.test(lb.tm[k].fr)).length:0},EN).catch(()=>0);
t.ok('F5. rien n\'est enregistré comme traduction validée par ce simple affichage ('+kept+')',kept===0,{kept});
await t.end()})();
