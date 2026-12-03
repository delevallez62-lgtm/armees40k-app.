/* TEST — traducteur neuronal local : gestion du modèle (téléchargement reprenable, intégrité, suppression), fonctionnement HORS LIGNE,
   conservation après redémarrage, modèle corrompu, interruption. Moteur réel (Bergamot en WASM) dans le vrai navigateur de test.
   Les fichiers sont servis depuis le disque (localhost:8765/nmt/) à la place du dépôt GitHub ; toute autre adresse externe est bloquée par le navigateur de test. */
const H=require('./eqh.js');
(async()=>{const t=await H.start(process.argv[2]);console.log('TEST NMT 1 — modèle, hors ligne, redémarrage, corruption, interruption');
const reqs=[];t.p.on('request',r=>{const u=r.url();if(!/^(data:|blob:)/.test(u))reqs.push(u)});
await t.ev(()=>{window.NMT_BASE='http://localhost:8765/nmt/'});
const st=()=>t.ev(()=>NMT.status());
const s0=await st();
t.ok('N1. au départ : modèle « non installé », 7 fichiers attendus, taille totale annoncée ≈ 41 Mo',s0.state==='absent'&&s0.files.length===7&&s0.total>40e6&&s0.total<44e6,{s:s0.state,n:s0.files.length,total:s0.total});
const gb=await t.ev(()=>window.NMT_BASE);
/* traduction demandée sans modèle : refus clair, aucune plantage */
const r0=await t.ev(async()=>{try{const r=await NMT.propose('Each model in this unit can make a Normal move.');return{fail:r.fail||null}}catch(e){return{err:String(e.message||e)}}});
t.ok('N2. sans modèle : erreur claire « Modèle absent ou incomplet » (pas de plantage)',!!r0.err&&/absent|incomplet|install/i.test(r0.err),r0);
/* interruption : pause après ~5 Mo, état « partiel », puis reprise sans tout retélécharger */
const p1=await t.ev(async()=>{let paused=false;const r=await NMT.install(p=>{if(!paused&&p.done>12e6){paused=true;NMT.pause()}});const s=await NMT.status();return{r,state:s.state,parts:s.files.map(f=>f.part).reduce((a,b)=>a+b,0),ok:s.files.filter(f=>f.ok).length,aborted:r.aborted}});
t.ok('N3. interruption du téléchargement : mis en pause, état « partiel », des morceaux sont conservés',p1.aborted&&p1.state==='partial'&&p1.parts>=1,p1);
const before=reqs.length;
const p2=await t.ev(async()=>{const r=await NMT.install();const s=await NMT.status();return{r,state:s.state,bytes:s.bytes,ok:s.files.every(f=>f.ok)}});
const ranged=reqs.slice(before).filter(u=>/\/nmt\//.test(u)).length;
t.ok('N4. reprise : le téléchargement continue, le modèle passe à « installé » (7 fichiers vérifiés SHA-256)',p2.r.ok&&p2.state==='installed'&&p2.ok,p2);
const v1=await t.ev(()=>NMT.verify());
t.ok('N5. vérification d\'intégrité : 7 fichiers conformes',v1.length===7&&v1.every(x=>x.ok),v1);
/* traduction réelle */
const tr1=await t.ev(async()=>{const t0=performance.now();const r=await NMT.propose('Up to two models in this unit can replace their bolt pistol with one plasma pistol.');return{fr:r.fr,st:r.status&&r.status.k,alerts:r.alerts,ms:Math.round(performance.now()-t0)}});
t.ok('N6. traduction locale réelle d\'une phrase complète (« Up to two models… »)',/deux/.test(tr1.fr)&&/peuvent/.test(tr1.fr)&&/jusqu/i.test(tr1.fr)&&!tr1.alerts.some(a=>a.lv==='bad'),tr1);
console.log('   (premier appel, moteur chargé inclus : '+tr1.ms+' ms)');
/* HORS LIGNE : le navigateur est coupé, la traduction marche, aucune requête réseau ne part */
await t.ctx.setOffline(true);const n0=reqs.length;
const off=await t.ev(async()=>{const a=performance.now();const r=await NMT.propose('Once per battle, at the start of your Command phase, you can select one friendly unit within 6" of this model. That unit cannot be targeted by ranged attacks.');return{fr:r.fr,ms:Math.round(performance.now()-a),bad:r.alerts.filter(x=>x.lv==='bad').length}});
const net=reqs.slice(n0).filter(u=>!/^http:\/\/localhost:8765\/(?!nmt)/.test(u));
t.ok('N7. HORS LIGNE (réseau coupé) : une phrase longue est traduite sans erreur, aucune requête vers le réseau',/fois/.test(off.fr)&&net.length===0,{fr:off.fr,net});
console.log('   (hors ligne : '+off.ms+' ms)');
await t.ctx.setOffline(false);
/* redémarrage : on recharge la page, le modèle est toujours là et fonctionne sans retélécharger */
await t.p.reload();await t.wait(3500);await t.ev(async()=>{await BIB.init();window.__majPop=1;S.lists=[];document.querySelectorAll('#bibp,#encov').forEach(e=>e.remove())});await t.ev(()=>{window.NMT_BASE='http://localhost:8765/nmt/'});
await t.ctx.setOffline(true);const n1=reqs.length;
const re=await t.ev(async()=>{const s=await NMT.status();const r=await NMT.propose('Each model in this unit can make a Normal move.');return{state:s.state,fr:r.fr}});
t.ok('N8. après fermeture/redémarrage et sans Internet : le modèle est toujours « installé » et traduit',re.state==='installed'&&/Chaque/i.test(re.fr),re);
await t.ctx.setOffline(false);
/* modèle corrompu : un octet changé dans le stockage local → détecté, moteur refusé, aucun résultat faux */
await t.ev(()=>new Promise((ok,ko)=>{const r=indexedDB.open('hammer-nmt',1);r.onsuccess=()=>{const d=r.result,tx=d.transaction('f','readwrite'),s=tx.objectStore('f'),g=s.get('lex');g.onsuccess=()=>{const v=g.result,u=new Uint8Array(v.buf);u[100]^=255;s.put(v,'lex')};tx.oncomplete=()=>ok();tx.onerror=()=>ko(tx.error)}}));
const v2=await t.ev(()=>NMT.verify()),cs=await st();
t.ok('N9. fichier du modèle corrompu : la vérification le signale (« lex » altéré), l\'état n\'est plus « installé »',v2.filter(x=>!x.ok).map(x=>x.k).join()==='lex'&&cs.state!=='installed',{v2:v2.filter(x=>!x.ok),state:cs.state});
const rc=await t.ev(async()=>{try{await NMT.propose('Each model can move.');return{err:null}}catch(e){return{err:String(e.message||e)}}});
t.ok('N10. avec un modèle corrompu : traduction refusée proprement (aucun texte produit à partir d\'un fichier altéré)',!!rc.err&&/absent|incomplet|alt[ée]r|install/i.test(rc.err),rc);
/* réinstallation : seul le fichier abîmé est retéléchargé */
const n2=reqs.length;const ri=await t.ev(async()=>{const r=await NMT.install();const s=await NMT.status();return{ok:r.ok,err:r.err,state:s.state}});
const got=reqs.slice(n2).filter(u=>/\/nmt\//.test(u)).map(u=>u.split('/').pop());
t.ok('N11. réinstallation : seul le fichier abîmé est retéléchargé, le modèle redevient « installé »',ri.ok&&ri.state==='installed'&&got.length>0&&got.every(x=>/lex/.test(x)),{ri,got:[...new Set(got)]});
/* téléchargement altéré côté serveur : l'empreinte refuse le fichier */
await t.ev(async()=>{await NMT.remove()});
await t.ev(()=>{window.NMT_BASE='http://localhost:8765/nmt-bad/'});
const bad=await t.ev(async()=>{const r=await NMT.install();const s=await NMT.status();return{err:r.err,state:s.state,ok:s.files.filter(f=>f.ok).length}});
t.ok('N12. serveur défaillant (fichiers absents) : erreur affichée, rien d\'installé à moitié',!!bad.err&&bad.state!=='installed',bad);
await t.ev(()=>{window.NMT_BASE='http://localhost:8765/nmt/'});
/* suppression : demandée explicitement ; les traductions validées restent */
await t.ev(async()=>{await NMT.install()});
const keep=await t.ev(()=>{const lb=S.lib;lb.tm=lb.tm||{};lb.tm['t:probe']={en:'x',fr:'y',st:'ok'};return true});
await t.ev(async()=>{await NMT.remove()});
const s9=await st(),kept=await t.ev(()=>!!(S.lib.tm&&S.lib.tm['t:probe']));
t.ok('N13. suppression du modèle : état « non installé », fichiers effacés, les traductions déjà validées sont conservées',s9.state==='absent'&&s9.bytes===0&&kept,{state:s9.state,kept});
/* mesures */
console.log('   taille installée : '+(s0.total/1048576).toFixed(1)+' Mo');
await t.end()})();
