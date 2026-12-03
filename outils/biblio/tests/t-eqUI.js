/* TEST UI — l'écran « Options d'équipement » de L'Administratum est un parcours guidé en trois étapes (armes → restrictions → équipements) :
   une barre d'étapes, des phrases de la fiche avec les noms d'armes en couleur, des questions claires avec de gros boutons de réponse,
   « relier à une arme existante » ou « créer la fiche de l'arme », « laisser comme ça » pour les phrases non lues, création d'une fiche d'équipement,
   et une réponse qui vaut aussi pour les fiches identiques. Écrans réels, téléphone (390 px). */
const H=require('./fxh.js');
(async()=>{const t=await H.start(process.argv[2]);
console.log('TEST UI — parcours guidé en trois étapes');
const open=async id=>{await t.ev(id=>{document.querySelectorAll('.ov,.bib-ov,#encov,#bibp,#bldm').forEach(e=>e.remove());tab='ctr';draw();CXDBG.raw.cxOpen({t:'unit',id});CXDBG.raw.cxRedraw()},id);await t.wait(300);
 await t.ev(()=>{const d=document.querySelector('#cxed details[data-cxo=eq]');if(d&&!d.open)d.open=true});await t.p.click('[data-cx=eqopen]');await t.wait(400)};
const step=async n=>{await t.p.click('.eqstp[data-n="'+n+'"]');await t.wait(300)};
const panel=()=>t.ev(()=>{const p=document.getElementById('cxed');if(!p)return null;const head=p.querySelector('.eqhd');
 const stp=[...p.querySelectorAll('.eqstp')].map(b=>({n:+b.dataset.n,on:b.classList.contains('on'),todo:b.classList.contains('todo'),txt:b.textContent.replace(/\s+/g,' ').trim()}));
 const cards=[...p.querySelectorAll('.eqq')].map(c=>({cls:c.className,tag:(c.querySelector('.eqtag')||{}).textContent,title:(c.querySelector('.eqh b')||{textContent:''}).textContent.trim(),ask:(c.querySelector('.eqask')||{textContent:''}).textContent.trim(),btns:[...c.querySelectorAll('.eqa .b')].map(b=>({t:b.textContent.trim(),h:Math.round(b.getBoundingClientRect().height),a:b.dataset.cx}))}));
 const groups=[...p.querySelectorAll('.eqg')].map(g=>({lab:g.querySelector('.eqgh b').textContent,st:(g.querySelector('.eqgh .eqs')||{textContent:''}).textContent,marks:g.querySelectorAll('mark.eqm').length,todo:g.querySelectorAll('mark.eqm.todo').length,chips:[...g.querySelectorAll('.eqchip')].map(c=>c.textContent.trim())}));
 return{stp,cur:(stp.find(s=>s.on)||{}).n,banner:head?head.textContent.replace(/\s+/g,' ').trim():'',cls:head?head.className:'',cards,groups,h:p.scrollHeight,ov:document.documentElement.scrollWidth>innerWidth+2,msg:(p.querySelector('.cxok')||{textContent:''}).textContent,
  nav:{next:!!p.querySelector('[data-cx=eqstep][data-n=next]'),prev:!!p.querySelector('[data-cx=eqstep][data-n=prev]'),done:!!p.querySelector('[data-cx=eqsave]')},txt:p.innerText.replace(/\s+/g,' ')}});
const U=(n,f)=>H.unit(t,n,f);
const V=await U('Vanguard Veteran Squad with Jump Packs','space-marines'),AC=await U('Acolyte Hybrids With Autopistols','genestealer-cults'),BS=await U('Battle Sisters Squad','adepta-sororitas'),W=await U('Custodian Wardens','adeptus-custodes'),
 CE=await U('Commander In Enforcer Battlesuit','t-au-empire'),CC=await U('Commander In Crisis Battlesuit','t-au-empire');
const jargon=/canonique|empreinte|association|identifiant|portée/i;
/* U1. rien à demander */
await open(V.id);const u1=await panel();
t.ok('U1. fiche sans question : trois étapes toutes « clair », bandeau « Tout est clair », « Suivant », phrases de la fiche affichées, écran court, pas de débordement',
 u1.stp.length===3&&u1.stp.every(s=>!s.todo)&&/Tout est clair/.test(u1.banner)&&/ok/.test(u1.cls)&&u1.nav.next&&u1.groups.length>=2&&u1.h<2600&&!u1.ov,{stp:u1.stp,b:u1.banner,g:u1.groups.length,h:u1.h});
/* U2. des questions claires, dans l'étape 1 */
await open(AC.id);const u2=await panel();
t.ok('U2. fiche avec des noms incertains : l\'étape 1 est ouverte, la barre indique le nombre de choses à régler, chaque phrase montre ses noms en couleur (orange = à régler)',
 u2.cur===1&&u2.stp[0].todo&&/à régler/.test(u2.stp[0].txt)&&/à régler/.test(u2.banner)&&u2.groups.some(g=>g.todo>=1),{cur:u2.cur,stp:u2.stp,g:u2.groups});
const mc=u2.cards.filter(c=>/Arme à confirmer/i.test(c.tag));
t.ok('U2b. « Est-ce l\'arme … ? » : deux réponses seulement (Oui / Non, c\'est autre chose…), de gros boutons (44 px et plus), pas de jargon',
 mc.length>=1&&mc.every(c=>/Est-ce l'arme/.test(c.ask)&&c.btns.length===2&&/^✔ Oui/.test(c.btns[0].t)&&/Non, c'est autre chose/.test(c.btns[1].t)&&c.btns.every(b=>b.h>=44)&&!jargon.test(c.ask+c.btns.map(b=>b.t).join(' '))),mc);
/* U3. « Non… » montre les trois choix : relier / créer / pas une arme */
await t.p.click('.eqq [data-cx=eqalt] >> nth=0');await t.wait(250);
const u3=await t.ev(()=>{const a=document.querySelector('.eqq .eqalt');return a?[...a.querySelectorAll('.b')].map(b=>({a:b.dataset.cx,t:b.textContent.trim(),h:Math.round(b.getBoundingClientRect().height)})):null});
t.ok('U3. « Non, c\'est autre chose… » : trois choix clairs — la relier à une arme existante / créer la fiche de cette arme / ce n\'est pas une arme',u3&&u3.length===3&&u3[0].a==='eqpick'&&u3[1].a==='eqnewarm'&&u3[2].a==='eqnone'&&u3.every(b=>b.h>=44),u3);
/* U4. « Oui » : la question disparaît, message clair, mémorisé pour la fiche */
await t.p.click('.eqq [data-cx=eqas] >> nth=0');await t.wait(350);
const u4=await panel();
t.ok('U4. « Oui, c\'est cette arme » : la question disparaît, « C\'est noté : … = … », une chose de moins à régler',/C'est noté/.test(u4.msg)&&u4.cards.filter(c=>/Arme à confirmer/i.test(c.tag)).length===mc.length-1,{msg:u4.msg,n:u4.cards.length,was:mc.length});
/* U5. navigation entre les étapes */
await t.p.click('[data-cx=eqstep][data-n=next]');await t.wait(300);const u5=await panel();
t.ok('U5. « Suivant » : étape 2 (« Les restrictions de cette fiche »), avec « Précédent » ; la barre du haut permet aussi de sauter directement à une étape',u5.cur===2&&u5.nav.prev&&/Les restrictions de cette fiche/.test(u5.txt),{cur:u5.cur});
await t.p.click('.eqstp[data-n="3"]');await t.wait(250);const u5b=await panel();
t.ok('U5b. étape 3 : « Terminé » à la place de « Suivant »',u5b.cur===3&&u5b.nav.done&&!u5b.nav.next,u5b.nav);
await step(2);
/* U6. phrase non lue : laisser comme ça (mémorisé) ou écrire la règle */
const u6=await panel(),un=u6.cards.find(c=>/Phrase non lue|Règle à écrire/i.test(c.tag));
t.ok('U6. phrase non lue : une carte avec la phrase, une question claire, deux réponses (la laisser comme ça / écrire la règle), de gros boutons',!!un&&/Veux-tu/.test(un.ask)&&un.btns.length===2&&un.btns.some(b=>/laisser comme ça/.test(b.t))&&un.btns.some(b=>/écrire la règle/i.test(b.t))&&un.btns.every(b=>b.h>=44),un);
const n6=u6.cards.filter(c=>/Phrase non lue|Règle à écrire/i.test(c.tag)).length;
await t.p.click('.eqq [data-cx=eqseen] >> nth=0');await t.wait(400);
const u6b=await panel(),d6=await t.ev(id=>{const A=window.EQADM,u=BLDSHARE.D.byId[id],a=A.analyse(u);return{seen:Object.keys((a.d||{}).seen||{}).length,P:a.P.filter(p=>p.k==='unread'||p.k==='restr').length}},AC.id);
t.ok('U6b. « Non, la laisser comme ça » : la carte disparaît, la phrase est mémorisée (« Phrases laissées comme ça »)',u6b.cards.filter(c=>/Phrase non lue|Règle à écrire/i.test(c.tag)).length===n6-1&&d6.seen>=1&&/Phrases laissées comme ça/.test(u6b.txt)&&/C'est noté/.test(u6b.msg),{n:u6b.cards.length,d6,msg:u6b.msg});
await t.ev(()=>{const d=document.querySelector('#cxed details[data-eqd=seen]');d&&(d.open=true)});await t.wait(100);
await t.p.click('[data-cx=eqseenx] >> nth=0');await t.wait(400);
const u6c=await panel();
t.ok('U6c. « Reprendre » : la question revient (rien n\'est définitif, tout se modifie)',u6c.cards.filter(c=>/Phrase non lue|Règle à écrire/i.test(c.tag)).length===n6,{n:u6c.cards.length,was:n6});
/* U7. écrire la règle d'une phrase : le formulaire s'ouvre dans l'étape 2, la phrase d'origine est déjà choisie */
await t.p.click('.eqq [data-cx=eqrnew] >> nth=0');await t.wait(300);
const f7=await t.ev(()=>({form:!!document.getElementById('eqf'),sel:document.querySelector('#eqf select[data-cxf=o]')?document.querySelector('#eqf select[data-cxf=o]').value:null}));
t.ok('U7. « Oui, écrire la règle de cette phrase » : le formulaire de restriction s\'ouvre dans l\'étape 2, avec la phrase d\'origine déjà choisie',f7.form&&f7.sel!==''&&f7.sel!==null,f7);
await t.p.click('#eqf [data-cx=eqfcancel]');await t.wait(200);
/* U8. arme introuvable : relier / créer / pas une arme — fiche du Commandant (identique à une autre fiche) */
await open(CE.id);const u8=await panel();
const none=u8.cards.filter(c=>/Arme à relier/i.test(c.tag));
t.ok('U8. arme introuvable : « Arme à relier », « Que veux-tu faire ? », trois réponses dès la carte (la relier / créer la fiche / ce n\'est pas une arme)',none.length>=3&&none.every(c=>/Que veux-tu faire/.test(c.ask)&&c.btns.length===3&&/relier/.test(c.btns[0].t)&&/Créer la fiche/.test(c.btns[1].t)&&/pas une arme/.test(c.btns[2].t)&&c.btns.every(b=>b.h>=44)),none.slice(0,2));
const tw8=await t.ev(id=>{const A=window.EQADM,u=BLDSHARE.D.byId[id];return A.twins(u).map(x=>x.n)},CE.id);
t.ok('U8b. le haut de l\'écran dit que ce qui est réglé vaut aussi pour la fiche identique',/au texte identique/.test(u8.txt)&&tw8.length>=1,tw8);
/* U9. « relier à une arme existante » : la liste des armes de la fiche, et les autres chemins */
await t.p.click('.eqq [data-cx=eqpick] >> nth=0');await t.wait(300);
const u9=await t.ev(()=>{const p=document.querySelector('.eqpick');return p?{ask:p.querySelector('b').textContent,n:p.querySelectorAll('[data-cx=eqas]').length,srch:!!p.querySelector('[data-cx=eqsrch]'),mk:!!p.querySelector('[data-cx=eqnewarm]'),none:!!p.querySelector('[data-cx=eqnone]'),cancel:!!p.querySelector('[data-cx=eqpickx]')}:null});
t.ok('U9. « La relier à une arme existante » : la liste des armes de la fiche, plus « La chercher dans les autres fiches », « Créer la fiche de cette arme », « Ce n\'est pas une arme », « Annuler »',u9&&/Quelle arme/.test(u9.ask)&&u9.n>=3&&u9.srch&&u9.mk&&u9.none&&u9.cancel,u9);
await t.p.click('.eqpick [data-cx=eqpickx]');await t.wait(200);
/* U10. créer la fiche d'une arme : le formulaire a déjà le nom, puis le nom est relié et la fiche identique reçoit l'arme */
const nm10=await t.ev(()=>{const c=document.querySelector('.eqq.none');return c?c.querySelector('.eqh b').textContent.replace(/[«»]/g,'').trim():null});
await t.p.click('.eqq [data-cx=eqnewarm] >> nth=0');await t.wait(400);
const f10=await t.ev(()=>({name:(document.querySelector('[data-cxf=n]')||{}).value,ban:!!document.querySelector('.cxban'),title:document.querySelector('#cxed b')?document.querySelector('#cxed b').textContent:'',save:!!document.querySelector('[data-cx=saveaddw]'),cancel:!!document.querySelector('[data-cx=cancelsub]')}));
t.ok('U10. « Créer la fiche de cette arme » : le formulaire s\'ouvre avec le nom déjà écrit, sans bandeau d\'alerte, avec « Ajouter l\'arme » et « Annuler »',f10.name===nm10.replace(/\*+$/,'')&&!f10.ban&&f10.save&&f10.cancel&&/Options d'équipement/.test(f10.title),{f10,nm10});
await t.p.click('[data-cx=cancelsub]');await t.wait(300);
const c10=await panel();
t.ok('U10b. « Annuler » : retour à l\'écran des étapes, rien n\'a été créé',c10.cur===1&&c10.cards.length>=3,{cur:c10.cur,n:c10.cards.length});
await t.p.click('.eqq [data-cx=eqnewarm] >> nth=0');await t.wait(400);
await t.ev(()=>{const set=(n,v)=>{const i=document.querySelector('[data-cxf='+n+']');i.value=v};set('r','24"');set('a','2');set('sk','3+');set('s','5');set('ap','-1');set('d','1')});
await t.p.click('[data-cx=saveaddw]');await t.wait(500);
const a10=await panel(),w10=await t.ev(([id,idt,nm])=>{const A=window.EQADM,D=BLDSHARE.D,u=D.byId[id],k=nm.replace(/\*+$/,'').toLowerCase(),has=x=>[...(x.rw||[]),...(x.mw||[])].some(w=>String(w.n||w.name||'').toLowerCase()===k);const a=A.analyse(u),x=a.names.find(z=>z.n.replace(/\*+$/,'').toLowerCase()===k),at=A.analyse(D.byId[idt]),xt=at.names.find(z=>z.n.replace(/\*+$/,'').toLowerCase()===k);return{unit:has(u),twin:has(D.byId[idt]),st:x&&x.st,stTwin:xt&&xt.st,pTwin:at.P.filter(p=>p.k==='missing').length}},[CE.id,CC.id,nm10]);
t.ok('U10c. après « Ajouter l\'arme » : retour à l\'étape 1, « C\'est noté : … = … », le nom est relié, l\'arme existe sur la fiche ET sur la fiche identique, qui n\'a aucune question « arme disparue »',
 a10.cur===1&&/C'est noté/.test(a10.msg)&&w10.unit&&w10.twin&&w10.st==='assoc'&&w10.stTwin==='assoc'&&w10.pTwin===0,{msg:a10.msg,w10,cur:a10.cur});
/* U11. « Aucun de ces noms n'est une arme » en un clic pour une phrase */
const hasAll=await t.ev(()=>!!document.querySelector('[data-cx=eqnoneall]'));
if(hasAll){const before=(await panel()).cards.filter(c=>/Arme à relier/i.test(c.tag)).length;await t.p.click('[data-cx=eqnoneall] >> nth=0');await t.wait(450);const u11b=await panel();
 t.ok('U11. « Aucun de ces noms n\'est une arme » : tous les noms de la phrase sont réglés d\'un coup (drones, systèmes…), message clair',u11b.cards.filter(c=>/Arme à relier/i.test(c.tag)).length<before&&/ne sont pas des armes/.test(u11b.msg),{before,after:u11b.cards.length,msg:u11b.msg})}
else t.ok('U11. bouton « Aucun de ces noms n\'est une arme » présent quand une phrase a plusieurs noms à régler',false,'absent');
/* U12. identique : ce qui est réglé sur une fiche vaut pour l'autre */
const same=await t.ev(([a,b])=>{const A=window.EQADM,D=BLDSHARE.D,f=id=>A.analyse(D.byId[id]).names.map(x=>x.key+':'+x.st).sort().join('|');return{eq:f(a)===f(b)}},[CE.id,CC.id]);
t.ok('U12. la fiche identique affiche exactement les mêmes noms et les mêmes réponses (réglé une fois, valable partout)',same.eq,same);
/* U13. étape 3 : équipements et création de la fiche d'équipement */
await step(3);const u13=await panel();
t.ok('U13. étape 3 : la liste des équipements de la fiche, chacun avec « Créer la fiche d\'équipement », et « Créer la fiche d\'un équipement »',/Les équipements de cette fiche/.test(u13.txt)&&/Créer la fiche d'équipement/.test(u13.txt)&&/Créer la fiche d'un équipement/.test(u13.txt),u13.txt.slice(0,400));
await t.p.click('[data-cx=eqfxnew] >> nth=0');await t.wait(400);
const f13=await t.ev(()=>({form:!!document.getElementById('fxf'),eq:(document.querySelector('#fxf [data-fxf=eq]')||{}).value,txt:(document.getElementById('fxadd')||{textContent:''}).textContent}));
t.ok('U13b. « Créer la fiche d\'équipement » : le formulaire s\'ouvre dans l\'étape 3 avec l\'équipement déjà choisi',f13.form&&!!f13.eq&&/Créer la fiche d'un équipement/.test(f13.txt),f13);
await t.p.click('#fxf [data-cx=eqfxcn]');await t.wait(250);
/* U14. effet d'équipement à confirmer : trois réponses, « Oui » le confirme */
await open(W.id);await step(3);const u14=await panel(),fq=u14.cards.find(c=>/Effet d'équipement à confirmer/i.test(c.tag));
t.ok('U14. effet à confirmer : « L\'aptitude … dit : … », la question « … obtient-elle … ? », trois réponses (Oui / Non / Oui mais corriger)',!!fq&&/obtient-/.test(fq.ask)&&fq.btns.length===3&&/Oui/.test(fq.btns[0].t)&&/Non/.test(fq.btns[1].t)&&/corriger/.test(fq.btns[2].t),fq);
await t.p.click('.fxc [data-cx=eqfxcf]');await t.wait(450);
const u14b=await panel(),e14=await t.ev(id=>window.FXE.resolve(BLDSHARE.D.byId[id]).cands.filter(c=>c.st==='ok'&&/vexilla/i.test(c.eq.n)).length,W.id);
t.ok('U14b. « Oui » : l\'effet est retenu (« Effets retenus pour cette fiche »), la question disparaît',e14===1&&!u14b.cards.some(c=>/Effet d'équipement à confirmer/i.test(c.tag))&&/Effets retenus pour cette fiche/.test(u14b.txt),{e14,msg:u14b.msg});
await t.ev(id=>{const R=window.FXE.resolve(BLDSHARE.D.byId[id]);const c=R.cands.find(x=>/vexilla/i.test(x.eq.n));if(c&&c.rec)window.FXE.del(BLDSHARE.D.byId[id],c.id)},W.id);
/* U14c. un effet confirmé sur une fiche vaut pour sa fiche identique (le Commandant et son jumeau) */
await open(CC.id);await step(3);
const bf=await t.ev(([a,b])=>{const f=id=>window.FXE.resolve(BLDSHARE.D.byId[id]).cands.filter(c=>/shield generator/i.test(c.eq.n)).map(c=>c.st+(c.rec?'+rec':''));return{a:f(a),b:f(b)}},[CC.id,CE.id]);
await t.p.click('.fxc [data-fxid] [data-cx=eqfxed]').catch(()=>{});
t.ok('U14c. départ : l\'effet du bouclier est reconnu séparément sur chaque fiche (aucune décision enregistrée)',bf.a.length>=1&&bf.b.length>=1&&bf.a.every(x=>!/rec/.test(x))&&bf.b.every(x=>!/rec/.test(x)),bf);
await t.ev(([a,b])=>{const F=window.FXE,u=BLDSHARE.D.byId[a],c=F.resolve(u).cands.find(x=>/shield generator/i.test(x.eq.n));F.confirm(u,c.id);F.spread(u,c.id,'ok')},[CC.id,CE.id]);
const af=await t.ev(([a,b])=>{const f=id=>window.FXE.resolve(BLDSHARE.D.byId[id]).cands.filter(c=>/shield generator/i.test(c.eq.n)).map(c=>c.st+(c.rec?'+rec:'+c.rec.by:''));return{a:f(a),b:f(b)}},[CC.id,CE.id]);
t.ok('U14d. après « Oui » sur une fiche : la fiche identique reçoit la même décision (copiée ou déjà reconnue à l\'identique)',af.a.every(x=>/rec:admin/.test(x))&&af.b.every(x=>/rec:copie|^auto$/.test(x)),af);
/* U15. phrase prise pour un nom : l'outil « touche les mots » s'ouvre dans la phrase */
await t.ev(()=>{window.BSD&&BSD._off(true)});/* BSData lit cette phrase : coupé le temps du scénario */
await open(BS.id);const u15=await panel(),sent=u15.cards.find(c=>/Ce n'est pas un nom d'arme/i.test(c.tag));
t.ok('U15. phrase entière prise pour un nom : « Ce n\'est pas un nom d\'arme », avec « Choisir le vrai nom dans la phrase »',!!sent&&sent.btns.some(b=>/Choisir le vrai nom/.test(b.t)),sent);
if(sent){await t.p.click('.eqq [data-cx=eqwo] >> nth=0');await t.wait(300);
 const w15=await t.ev(()=>({words:document.querySelectorAll('.eqg .eqw').length,tool:!!document.querySelector('.eqg .eqwoh')}));
 t.ok('U15b. l\'outil s\'ouvre dans la phrase : les mots sont touchables, « Utiliser ce nom » / « Ajouter ce nom »',w15.words>5&&w15.tool,w15)}
await t.ev(()=>{window.BSD&&BSD._off(false)});
/* U16. la fiche d'unité et la liste : mots simples, un bouton « Ouvrir la fiche » */
await t.ev(id=>{document.querySelectorAll('.ov,.bib-ov').forEach(e=>e.remove());tab='ctr';draw();CXDBG.raw.cxOpen({t:'unit',id});CXDBG.raw.cxRedraw()},AC.id);await t.wait(300);
const d16=await t.ev(()=>{const d=document.querySelector('#cxed details[data-cxo=eq]');d.open=true;return{txt:d.innerText.replace(/\s+/g,' '),btn:!!d.querySelector('[data-cx=eqopen]'),raw:!!d.querySelector('.eqt')}});
t.ok('U16. tiroir « Options d\'équipement » de la fiche : un état et un bouton, pas de long texte',/chose|question/.test(d16.txt)&&d16.btn&&!d16.raw,d16);
await t.ev(()=>{document.querySelectorAll('.ov,.bib-ov,.cxov').forEach(e=>e.remove());CXDBG.raw.CXS.ed=null;tab='ctr';draw()});await t.wait(400);
const l16=await t.ev(()=>{const I=CXDBG.raw.cxIssues().filter(i=>i.cat==='equip');const a=I.find(i=>/Acolytes/.test(i.name));return{n:I.length,title:a&&a.title,why:a&&a.why}});
t.ok('U16b. alerte de la liste : « armes à relier / à confirmer », et « Ouvre la fiche : HAMMER te guide en 3 étapes »',/armes? à (relier|confirmer)/.test(l16.title||'')&&/3 étapes/.test(l16.why||''),l16);
await t.ev(()=>{const d=document.querySelector('details[data-cxod=equip]');if(d)d.open=true});await t.wait(300);
const b16=await t.ev(()=>{const d=document.querySelector('details[data-cxod=equip]');return{head:d?d.querySelector('summary').textContent.replace(/\s+/g,' ').trim():'',btn:d?d.querySelector('.cxi [data-cx=fix]').textContent.trim():''}});
t.ok('U16c. la catégorie s\'appelle « Options d\'équipement à relier » et le bouton « Ouvrir la fiche »',/Options d'équipement à relier/.test(b16.head)&&b16.btn==='Ouvrir la fiche',b16);
/* U17. parcours réel : ouvrir la fiche depuis la liste, tout régler, « Terminé » ramène à la liste et la fiche n'y est plus */
await t.ev(()=>{const d=document.querySelector('details[data-cxod=equip]');const c=[...d.querySelectorAll('.cxi')][0];window.__nm17=c.querySelector('b').textContent;c.querySelector('[data-cx=fix]').click()});await t.wait(700);
const u17=await panel();
t.ok('U17. « Ouvrir la fiche » ouvre directement l\'assistant (étape 1, sans bandeau rouge « À corriger »)',u17&&u17.cur===1&&!(await t.ev(()=>!!document.querySelector('#cxed .cxban'))),{cur:u17&&u17.cur});
for(const n of [1,2,3]){await step(n);let guard=0;while(guard++<20){const k=await t.ev(()=>{const e=document.querySelector('#cxed .eqq.maybe [data-cx=eqas]');if(e){e.click();return 1}const b=document.querySelector('#cxed .eqq.none [data-cx=eqnone]');if(b){b.click();return 1}const s=document.querySelector('#cxed .eqq [data-cx=eqseen]');if(s){s.click();return 1}const f=document.querySelector('#cxed .eqq [data-cx=eqfxcf]');if(f){f.click();return 1}return 0});if(!k)break;await t.wait(300)}}
await step(1);const u17b=await panel();
t.ok('U17b. après les réponses : « Tout est clair »',/Tout est clair/.test(u17b.banner),{b:u17b.banner,cards:u17b.cards.map(c=>c.tag)});
await step(3);await t.p.click('[data-cx=eqsave]');await t.wait(500);
const u17c=await t.ev(()=>({ed:!!document.getElementById('cxed'),list:!!document.querySelector('details[data-cxod]'),still:CXDBG.raw.cxIssues().some(i=>i.cat==='equip'&&i.name===window.__nm17&&!CXDBG.raw.cxResolved(i))}));
t.ok('U17c. « Terminé » : retour à la liste, la fiche réglée n\'est plus à traiter',!u17c.ed&&u17c.list&&!u17c.still,u17c);
await t.end()})();
