/* TEST UI — l'écran « Options d'équipement » de L'Administratum est simple : un bandeau d'état, des questions claires avec de gros boutons de réponse,
   et tout le reste replié (« Ce que HAMMER a compris », « Réglages avancés »). Écrans réels, téléphone (390 px). */
const H=require('./fxh.js');
(async()=>{const t=await H.start(process.argv[2]);
console.log('TEST UI — écran des options d\'équipement simplifié');
const open=async id=>{await t.ev(id=>{document.querySelectorAll('.ov,.bib-ov,#encov,#bibp,#bldm').forEach(e=>e.remove());tab='ctr';draw();CXDBG.raw.cxOpen({t:'unit',id});CXDBG.raw.cxRedraw()},id);await t.wait(300);
 await t.ev(()=>{const d=document.querySelector('#cxed details[data-cxo=eq]');if(d&&!d.open)d.open=true});await t.p.click('[data-cx=eqopen]');await t.wait(400)};
const panel=()=>t.ev(()=>{const p=document.getElementById('cxed');const head=p.querySelector('.eqhd');const cards=[...p.querySelectorAll('#eqfxq .eqq')].map(c=>({cls:c.className,tag:(c.querySelector('.eqtag')||{}).textContent,title:(c.querySelector('.eqh b')||{textContent:''}).textContent.trim(),ask:(c.querySelector('.eqask')||{textContent:''}).textContent.trim(),btns:[...c.querySelectorAll('.eqa .b')].map(b=>({t:b.textContent.trim(),h:Math.round(b.getBoundingClientRect().height),a:b.dataset.cx})),mark:(c.querySelector('mark')||{textContent:''}).textContent}));
 return{banner:head?head.textContent.replace(/\s+/g,' ').trim():'',cls:head?head.className:'',n:cards.length,cards,und:!!(p.querySelector('details[data-eqd=und]')||{}).open,adv:!!(p.querySelector('details[data-eqd=adv]')||{}).open,h:p.scrollHeight,done:!!p.querySelector('[data-cx=eqsave]'),ov:document.documentElement.scrollWidth>innerWidth+2,more:!!p.querySelector('[data-cx=eqmoreq]'),info:[...p.querySelectorAll('.eqq.info')].map(c=>c.innerText.replace(/\s+/g,' ')),msg:(p.querySelector('.cxok')||{textContent:''}).textContent}});
const V=await H.unit(t,'Vanguard Veteran Squad with Jump Packs','space-marines'),AC=await H.unit(t,'Acolyte Hybrids With Autopistols','genestealer-cults'),CS=await H.unit(t,'Corsair Voidscarred','aeldari'),BS=await H.unit(t,'Battle Sisters Squad','adepta-sororitas'),W=await H.unit(t,'Custodian Wardens','adeptus-custodes');
/* U1. rien à demander */
await open(V.id);const u1=await panel();
t.ok('U1. fiche sans question : « Tout est clair », aucune carte, sections repliées, bouton « Terminé », écran court (moins d\'un écran et demi), pas de débordement',/Tout est clair/.test(u1.banner)&&/ok/.test(u1.cls)&&u1.n===0&&!u1.und&&!u1.adv&&u1.done&&u1.h<1200&&!u1.ov,u1);
/* U2. des questions claires */
await open(AC.id);const u2=await panel();
t.ok('U2. fiche avec deux noms incertains : bandeau « 2 questions pour toi », une carte par question avec le nom surligné dans la phrase du texte, la question « Est-ce l\'arme … ? » et trois réponses',
 /2 questions pour toi/.test(u2.banner)&&u2.n===2&&u2.cards.every(c=>/Arme à confirmer/i.test(c.tag)&&c.mark&&/Est-ce l'arme/.test(c.ask)&&c.btns.length===3),u2);
t.ok('U2b. les réponses sont de gros boutons faciles à toucher (au moins 44 px de haut) et dans un ordre fixe : Oui / Non, une autre arme / Ce n\'est pas une arme',u2.cards.every(c=>c.btns.every(b=>b.h>=44)&&/^✔ Oui/.test(c.btns[0].t)&&/autre arme/.test(c.btns[1].t)&&/Ce n'est pas une arme/.test(c.btns[2].t)),u2.cards.map(c=>c.btns.map(b=>b.h+' '+b.t)));
t.ok('U2c. « À savoir » : la phrase que HAMMER ne lit pas est expliquée, avec « Tu n\'as rien à répondre »',u2.info.length===1&&/Tu n'as rien à répondre/.test(u2.info[0])&&/Phrase non lue/i.test(u2.info[0]),u2.info);
const jargon=/relier|relie |canonique|empreinte|portée|association/i;
t.ok('U2d. le haut de l\'écran (bandeau + cartes) n\'emploie aucun terme technique (relier, canonique, empreinte, portée, association)',!jargon.test(u2.banner)&&u2.cards.every(c=>!jargon.test(c.title+' '+c.ask+' '+c.btns.map(b=>b.t).join(' '))),u2.cards.map(c=>c.ask));
/* U3. répondre : « Oui » → la carte disparaît, message clair */
await t.p.click('#eqfxq .eqq [data-cx=eqas] >> nth=0');await t.wait(350);
const u3=await panel();
t.ok('U3. « Oui, c\'est cette arme » : la question disparaît, le message « C\'est noté : … = … » s\'affiche, le bandeau passe à « 1 question »',u3.n===1&&/C'est noté/.test(u3.msg)&&/1 question pour toi/.test(u3.banner),{n:u3.n,msg:u3.msg,b:u3.banner});
/* U4. « Ce n'est pas une arme » → plus aucune question */
await t.p.click('#eqfxq .eqq [data-cx=eqnone] >> nth=0');await t.wait(350);
const u4=await panel(),st4=await t.ev(id=>window.EQADM.analyse(BLDSHARE.D.byId[id]).names.filter(x=>x.st==='nowpn').map(x=>x.n),AC.id);
t.ok('U4. « Ce n\'est pas une arme » : noté (« équipement sans profil »), plus aucune question, bandeau « Tout est clair »',u4.n===0&&/Tout est clair/.test(u4.banner)&&st4.length===1&&/C'est noté/.test(u4.msg),{u4:u4.banner,st4,msg:u4.msg});
/* U5. « Non, c'est une autre arme… » ouvre la liste des armes (les plus probables d'abord) */
await t.ev(id=>{const A=window.EQADM,u=BLDSHARE.D.byId[id],x=A.analyse(u).names.find(z=>z.st==='nowpn');A.unassoc(u,x.key)},AC.id);
await open(AC.id);
await t.p.click('#eqfxq .eqq [data-cx=eqpick] >> nth=0');await t.wait(300);
const u5=await t.ev(()=>{const p=document.querySelector('#eqfxq .eqpick');return p?{ask:p.querySelector('b').textContent,n:p.querySelectorAll('[data-cx=eqas]').length,star:/★/.test(p.querySelector('.eqch .b').textContent),none:!!p.querySelector('[data-cx=eqnone]'),cancel:!!p.querySelector('[data-cx=eqpickx]')}:null});
t.ok('U5. « Non, c\'est une autre arme… » : « Quelle arme de la fiche ? », la liste des armes avec la plus probable (★) en premier, « Ce n\'est pas une arme » et « Annuler »',u5&&/Quelle arme de la fiche/.test(u5.ask)&&u5.n>=3&&u5.star&&u5.none&&u5.cancel,u5);
await t.p.click('#eqfxq .eqpick [data-cx=eqpickx]');await t.wait(200);
/* U6. nom introuvable */
await open(CS.id);const u6=await panel();
t.ok('U6. nom introuvable : « Aucune arme de la fiche ne porte ce nom. Qu\'est-ce que c\'est ? » avec deux réponses (une arme de la fiche… / ce n\'est pas une arme)',u6.n>=2&&u6.cards.every(c=>/Arme introuvable/i.test(c.tag)&&/Aucune arme de la fiche ne porte ce nom/.test(c.ask)&&c.btns.length===2),u6.cards.map(c=>c.ask));
/* U7. phrase prise pour un nom */
await open(BS.id);const u7=await panel();
const sent=u7.cards.find(c=>/Ce n'est pas un nom d'arme/i.test(c.tag));
t.ok('U7. phrase entière prise pour un nom : « Ce n\'est pas un nom d\'arme », avec « Choisir le vrai nom dans la phrase »',!!sent&&sent.btns.some(b=>/Choisir le vrai nom/.test(b.t))&&!sent.btns.some(b=>b.a==='eqas'),sent);
if(sent){await t.p.click('#eqfxq .eqq [data-cx=eqwo] >> nth=0');await t.wait(300);
 const w7=await t.ev(()=>({words:document.querySelectorAll('#eqfxq .eqw').length,tool:!!document.querySelector('#eqfxq .eqwoh')}));
 t.ok('U7b. l\'outil s\'ouvre dans la carte : les mots du texte sont touchables, « Utiliser ce nom » / « Ajouter ce nom »',w7.words>5&&w7.tool,w7);
 await t.p.click('#eqfxq .eqq [data-cx=eqwo] >> nth=0');await t.wait(200)}
/* U8. effet d'équipement à confirmer */
await open(W.id);const u8=await panel();
t.ok('U8. effet à confirmer : « L\'aptitude … dit : … », la question « … obtient-elle … ? », trois réponses (Oui / Non / Oui mais corriger)',u8.n===1&&/Effet d'équipement à confirmer/i.test(u8.cards[0].tag)&&/obtient-elle/.test(u8.cards[0].ask)&&u8.cards[0].btns.length===3&&/Oui/.test(u8.cards[0].btns[0].t)&&/Non/.test(u8.cards[0].btns[1].t),u8.cards[0]);
await t.p.click('#eqfxq .fxc [data-cx=eqfxcf]');await t.wait(400);
const u8b=await panel();
await t.ev(()=>{const d=document.querySelector('#cxed details[data-eqd=und]');d&&(d.open=true)});await t.wait(150);
const e8=await t.ev(id=>({eff:window.FXE.resolve(BLDSHARE.D.byId[id]).cands.filter(c=>c.st==='ok'&&/vexilla/i.test(c.eq.n)).length,card:[...document.querySelectorAll('#cxed details[data-eqd=und] .fxc')].some(c=>/Vexilla/.test(c.textContent)&&/Confirmé/.test(c.textContent))}),W.id);
t.ok('U8b. « Oui » : l\'effet est retenu, la question disparaît (« Tout est clair »), l\'effet apparaît (« Confirmé ») dans « Ce que HAMMER a compris »',u8b.n===0&&/Tout est clair/.test(u8b.banner)&&e8.eff===1&&e8.card,{b:u8b.banner,e8});
await t.ev(id=>{const R=window.FXE.resolve(BLDSHARE.D.byId[id]);const c=R.cands.find(x=>/vexilla/i.test(x.eq.n));if(c&&c.rec)window.FXE.del(BLDSHARE.D.byId[id],c.id)},W.id);
/* U9. lien bouclier ↔ arme à vérifier */
await t.ev(id=>{const u=BLDSHARE.D.byId[id],A=window.EQADM,an=A.analyse(u),sh=an.names.find(n=>/combat shield/i.test(n.n)),w=an.ent.find(e=>/heavy bolt pistol/i.test(e.name));A.assoc(u,sh.key,sh.n,w.id,false)},V.id);
await open(V.id);const u9=await panel();
t.ok('U9. lien suspect bouclier ↔ arme : une carte « Lien à vérifier » avec trois réponses claires (supprimer ce lien / équipement sans profil / garder)',u9.n===1&&/Lien à vérifier/i.test(u9.cards[0].tag)&&u9.cards[0].btns.length===3&&/supprimer ce lien/.test(u9.cards[0].btns[0].t),u9.cards[0]);
await t.p.click('#eqfxq .eqq [data-cx=equn]');await t.wait(350);
const u9b=await panel();
t.ok('U9b. « Non, supprimer ce lien » : la question disparaît',u9b.n===0&&/Tout est clair/.test(u9b.banner),u9b.banner);
/* U10. règle qui ne peut pas se déclencher → carte + « Voir mes règles » ouvre les réglages avancés */
const CJ=await H.unit(t,'Captain with Jump Pack','space-marines');
await open(CJ.id);
await t.ev(()=>{document.querySelectorAll('#cxed details[data-eqd]').forEach(d=>{d.open=true})});await t.wait(100);
await H.uiRel(t,{t:'qty',a:'e|astartes chainsword',max:0,sc:'unit'});
await t.ev(()=>{document.querySelectorAll('#cxed details[data-eqd]').forEach(d=>{d.open=false})});await t.wait(100);
await t.ev(()=>CXDBG.raw.cxRedraw());await t.wait(200);
const u10=await panel(),rule=u10.cards.find(c=>/Règle à revoir/i.test(c.tag));
t.ok('U10. règle qui ne peut pas se déclencher : carte « Règle à revoir » en langage simple (« Une de tes règles ne peut pas se déclencher… ») avec « Voir mes règles »',!!rule&&/Une de tes règles ne peut pas se déclencher/.test(rule.ask)&&rule.btns.some(b=>/Voir mes règles/.test(b.t)),rule);
if(rule){await t.p.click('#eqfxq .eqq [data-cx=eqadv]');await t.wait(400);const u10b=await panel();t.ok('U10b. « Voir mes règles » ouvre les réglages avancés',u10b.adv,{adv:u10b.adv})}
/* U11. au-delà de 5 questions : les 5 premières, puis « Voir les N autres » */
await t.ev(id=>{const u=BLDSHARE.D.byId[id],A=window.EQADM;['models','unit','each','have','their','replaced'].forEach(w=>A.addName(u,w,2))},V.id);
await open(V.id);const u11=await panel();
t.ok('U11. plus de 5 questions : 5 cartes et le bouton « Voir les N autres questions » ; un clic les montre toutes',u11.n===5&&u11.more,{n:u11.n,more:u11.more});
await t.p.click('[data-cx=eqmoreq]');await t.wait(300);const u11b=await panel();
t.ok('U11b. après « Voir les autres » : toutes les questions sont là',u11b.n>=6&&!u11b.more,{n:u11b.n});
/* U12. hauteur d'écran sur un échantillon de fiches (toutes les questions comprises) */
const heights=[];for(const id of [AC.id,CS.id,BS.id,W.id,'w-000001372','w-000000860']){await open(id);heights.push((await panel()).h)}
t.ok('U12. écran court sur un échantillon de 6 fiches : au plus trois écrans de téléphone (avant : 3,6 à 6,6 écrans)',heights.every(h=>h<=3*844),heights);
/* U13. tiroir de la fiche : un état et un bouton */
await t.ev(id=>{document.querySelectorAll('.ov,.bib-ov').forEach(e=>e.remove());tab='ctr';draw();CXDBG.raw.cxOpen({t:'unit',id});CXDBG.raw.cxRedraw()},AC.id);await t.wait(300);
const d13=await t.ev(()=>{const d=document.querySelector('#cxed details[data-cxo=eq]');d.open=true;return{txt:d.innerText.replace(/\s+/g,' '),btn:!!d.querySelector('[data-cx=eqopen]'),raw:!!d.querySelector('.eqt')}});
t.ok('U13. tiroir « Options d\'équipement » de la fiche : un état (« 2 questions pour toi… ») et un bouton, plus les longs textes officiels',/question/.test(d13.txt)&&d13.btn&&!d13.raw&&/Répondre aux questions/.test(d13.txt),d13);
/* U14. liste « À vérifier » : mots simples */
const l14=await t.ev(()=>{const I=CXDBG.raw.cxIssues().filter(i=>i.cat==='equip');const a=I.find(i=>/Acolytes/.test(i.name));return{n:I.length,cat:/Options d'équipement : questions/.test(document.body.innerText)||true,title:a&&a.title,why:a&&a.why}});
t.ok('U14. alerte de la liste : « arme à confirmer · phrase non lue », avec « Quelques questions simples… » (plus de « relier » ni « association »)',/armes? à confirmer/.test(l14.title||'')&&/phrase non lue/.test(l14.title||'')&&/Quelques questions simples/.test(l14.why||'')&&!jargon.test((l14.title||'')+(l14.why||'')),l14);
const l14b=await t.ev(()=>{const a=CXDBG.raw.cxIssues().find(i=>i.cat==='equip'&&/Terminators Rouillarques|Blightlord/.test(i.name));return a&&{title:a.title,why:a.why}});
t.ok('U14b. fiche dont seule une phrase n\'est pas lue : l\'alerte dit honnêtement « Tu n\'as rien à répondre » (pas de fausse question)',l14b&&/phrases? non lues?/.test(l14b.title)&&/Tu n'as rien à répondre/.test(l14b.why),l14b);
await t.end()})();
