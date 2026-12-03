/* TEST — application Android : modèle embarqué, installation automatique au premier lancement (simulée : fichiers servis en local) */
const H=require('./eqh.js');
(async()=>{const t=await H.start(process.argv[2]);console.log('TEST NMT 5 — installation automatique (application Android)');
await t.ev(()=>{window.NMT_BASE='http://localhost:8765/nmt/';window.NMT_LOCAL=true});
const st=()=>t.ev(()=>NMT.status().then(s=>s.state));
t.ok('G1. au départ : modèle non installé',(await st())==='absent',await st());
const l=await t.ev(()=>NMT.local());
t.ok('G2. environnement « application Android » reconnu',l===true,l);
await t.ev(async()=>{NMT.state.autoDone=false;await NMT.auto()});
t.ok('G3. installation automatique sans aucun clic : modèle « installé » et vérifié',(await st())==='installed',await st());
const v=await t.ev(()=>NMT.verify());
t.ok('G4. les 7 fichiers sont conformes (SHA-256)',v.length===7&&v.every(x=>x.ok),v.filter(x=>!x.ok));
const tr=await t.ev(()=>NMT.propose('Each model in this unit can make a Normal move.').then(r=>r.fr));
t.ok('G5. le traducteur fonctionne aussitôt après l\'installation automatique',/Chaque/i.test(tr),tr);
/* suppression volontaire : plus de réinstallation automatique */
await t.ev(async()=>{document.body.insertAdjacentHTML('beforeend','<div id="tmnt"></div>');await NMT.remove();S.lib.nmtNoAuto=true;NMT.state.autoDone=false;await NMT.auto()});
t.ok('G6. modèle supprimé par l\'utilisateur : il n\'est PAS réinstallé automatiquement',(await st())==='absent',await st());
/* réinstallation manuelle : le drapeau est levé */
const f=await t.ev(async()=>{delete S.lib.nmtNoAuto;NMT.state.autoDone=false;await NMT.auto();return NMT.status().then(s=>s.state)});
t.ok('G7. drapeau levé (bouton Installer) : l\'installation automatique repart',f==='installed',f);
/* traducteur désactivé : pas d'installation automatique */
await t.ev(async()=>{await NMT.remove();NMT.setOn(false);NMT.state.autoDone=false;await NMT.auto()});
t.ok('G8. traducteur désactivé dans les réglages : pas d\'installation automatique',(await st())==='absent',await st());
/* hors application Android : pas d'installation automatique */
await t.ev(async()=>{NMT.setOn(true);window.NMT_LOCAL=false;NMT.state.autoDone=false;await NMT.auto()});
t.ok('G9. navigateur / artefact (hors application) : rien ne se télécharge tout seul',(await st())==='absent',await st());
await t.end()})();
