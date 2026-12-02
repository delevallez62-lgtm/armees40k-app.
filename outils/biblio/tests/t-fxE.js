/* TEST E — fiches similaires : aucune propagation automatique ; une correction reste locale à la fiche ; la réutilisation sur d'autres fiches est volontaire,
   vérifiée (même équipement ET même texte d'aptitude ET même valeur) et jamais déduite du seul nom de l'équipement. Écrans réels. */
const H=require('./fxh.js');
(async()=>{const t=await H.start(process.argv[2]);
const byName=(n,fac)=>t.ev(([n,fac])=>BLDSHARE.D.units.filter(u=>u.n===n&&(!fac||u._c===fac)).map(u=>({id:u.id,n:u.n,fac:u._c,gid:window.EQADM.gid(u)})),[n,fac||null]);
const Cold=(await byName('Commander In Coldstar Battlesuit','t-au-empire'))[0],Crisis=(await byName('Commander In Crisis Battlesuit','t-au-empire'))[0],Enf=(await byName('Commander In Enforcer Battlesuit','t-au-empire'))[0],CB=(await byName('Crisis Battlesuits','t-au-empire'))[0],Xv9=(await byName('Xv9 Hazard Battlesuits','t-au-empire'))[0];
console.log('TEST E — fiches similaires : '+[Cold,Crisis,Enf,CB,Xv9].map(x=>x.n).join(' · '));
const dg0=await H.dataDigest(t);
const eff=ids=>t.ev(ids=>{const F=window.FXE;return ids.map(id=>{const u=BLDSHARE.D.byId[id],R=F.resolve(u);return R.cands.filter(c=>/shield generator/i.test(c.eq.n)).map(c=>F.label(c.a)+'['+c.st+(c.rec?'+rec':'')+']').join(',')})},ids);
/* E0. départ : les cinq fiches portent le même équipement, le même texte d'aptitude : même effet reconnu, mais chacune pour elle-même */
const e0=await eff([Cold.id,Crisis.id,Enf.id,CB.id,Xv9.id]);
t.ok('E0. départ : les 5 fiches reconnaissent chacune « shield generator » → sauvegarde invulnérable 4+ (détection propre à chaque fiche)',e0.every(x=>x==='Sauvegarde invulnérable 4+[auto]'),e0);
/* E1. une correction vaut pour la fiche et sa fiche IDENTIQUE (même texte d'options), jamais pour les autres fiches (même équipement, même texte d'aptitude mais options différentes) */
await H.fxOpen(t,Crisis.id);
await H.fxAct(t,'eqfxed','shield generator');
await H.fxSet(t,'v',5);await H.fxClickCx(t,'eqfxsv');
const e1=await eff([Cold.id,Crisis.id,Enf.id,CB.id,Xv9.id]);
const fx1=await H.fxData(t);
t.ok('E1. effet corrigé à 5+ sur « Commander In Crisis Battlesuit » : sa fiche identique (Enforcer) passe aussi à 5+, les 3 autres fiches restent à 4+',e1[1]==='Sauvegarde invulnérable 5+[ok+rec]'&&e1[2]==='Sauvegarde invulnérable 5+[ok+rec]'&&[0,3,4].every(i=>e1[i]==='Sauvegarde invulnérable 4+[auto]'),e1);
t.ok('E1b. deux enregistrements locaux : la fiche corrigée et sa fiche identique (copie, avec la fiche d\'origine) ; aucune autre fiche n\'en reçoit',Object.keys(fx1).sort().join()===[Crisis.id,Enf.id].sort().join()&&Object.values(fx1[Enf.id].d)[0].by==='copie'&&Object.values(fx1[Enf.id].d)[0].from.unit===Crisis.id,Object.keys(fx1));
/* E2. réutilisation volontaire : la fiche source porte une décision (valeur corrigée à 5+) ; liste vérifiée, rien de coché d'avance */
await H.fxOpen(t,Crisis.id);
await H.fxAct(t,'eqfxcp','shield generator');
const l2=await t.ev(()=>[...document.querySelectorAll('#cxed [data-fxcp]')].map(i=>({id:i.dataset.fxcp,dis:i.disabled,on:i.checked,txt:i.parentElement.innerText.replace(/\s+/g,' ')})));
t.ok('E2. la liste contient les 4 autres fiches (même équipement, même texte d\'aptitude) : 3 compatibles, dont aucune n\'est cochée d\'avance, et la fiche identique « déjà identique »',l2.length===4&&l2.filter(x=>!x.dis).every(x=>!x.on&&/compatible/.test(x.txt))&&l2.filter(x=>!x.dis).length===3&&l2.find(x=>x.id===Enf.id).dis&&[Cold,Enf,CB,Xv9].every(x=>l2.some(y=>y.id===x.id)),l2);
await t.p.click('[data-cx=eqfxcpgo]');await t.wait(300);
const e2err=await t.ev(()=>(document.querySelector('#cxed .cxer')||{textContent:''}).textContent);
t.ok('E2b. copier sans rien cocher ne fait rien (message) : aucun enregistrement n\'est créé',/Coche au moins une fiche/.test(e2err)&&Object.keys(await H.fxData(t)).length===2,e2err);
/* E3. copie vers UNE seule fiche cochée : Xv9 reçoit l'effet (5+), les autres rien */
await t.ev(id=>{const i=document.querySelector('#cxed [data-fxcp="'+id+'"]');i.checked=true},Xv9.id);
await t.p.click('[data-cx=eqfxcpgo]');await t.wait(400);
const fx3=await H.fxData(t),msg3=await t.ev(()=>(document.querySelector('#cxed .cxok')||{textContent:''}).textContent);
const rec=fx3[Xv9.id]&&Object.values(fx3[Xv9.id].d)[0];
t.ok('E3. copie volontaire sur « Xv9 Hazard Battlesuits » seulement : enregistrement local « copie » (valeur 5+) avec la fiche d\'origine ; les autres fiches n\'ont rien reçu',
 /copié sur 1 fiche/.test(msg3)&&rec&&rec.by==='copie'&&rec.st==='ok'&&rec.a.v===5&&rec.from&&rec.from.unit===Crisis.id&&Object.keys(fx3).sort().join()===[Crisis.id,Enf.id,Xv9.id].sort().join(),{msg3,rec:rec&&{by:rec.by,v:rec.a&&rec.a.v,from:rec.from},ids:Object.keys(fx3)});
const bk=await t.ev(()=>{const b=(CXDBG.raw.cx().eqbak||[])[0];return b?b.reason:''});
t.ok('E3b. une sauvegarde automatique est faite avant la copie',/avant (réutilisation|modification)/.test(bk),bk);
const e3=await eff([Cold.id,Crisis.id,Enf.id,CB.id,Xv9.id]);
t.ok('E3c. états après copie : Xv9, Crisis et Enforcer à 5+ (décisions locales), les deux autres inchangées à 4+ (détection automatique)',e3[4]==='Sauvegarde invulnérable 5+[ok+rec]'&&e3[1]==='Sauvegarde invulnérable 5+[ok+rec]'&&e3[2]==='Sauvegarde invulnérable 5+[ok+rec]'&&[0,3].every(i=>e3[i]==='Sauvegarde invulnérable 4+[auto]'),e3);
await H.fxOpen(t,Xv9.id);
const cx9=await H.fxCards(t);
t.ok('E3d. la fiche Xv9 l\'indique clairement : « Confirmé (repris d\'une autre fiche vérifiée) » et la fiche d\'origine',cx9.some(c=>/shield generator/i.test(c.eq)&&/repris d'une autre fiche/.test(c.st)&&/Repris de : /.test(c.txt)),cx9.map(c=>c.st+' | '+c.txt.slice(0,160)));
/* E4. la copie est modifiable séparément : corriger Xv9 ne touche pas la fiche d'origine */
await H.fxAct(t,'eqfxed','shield generator');await H.fxSet(t,'v',6);await H.fxClickCx(t,'eqfxsv');
const e4=await eff([Crisis.id,Xv9.id]);
t.ok('E4. Xv9 corrigée à 6+ : la fiche d\'origine reste à 5+ (chaque copie vit sa vie)',e4[0]==='Sauvegarde invulnérable 5+[ok+rec]'&&e4[1]==='Sauvegarde invulnérable 6+[ok+rec]',e4);
/* E4b. cas réel « Vexilla » (4 fiches de Custodes, effet sur toute l'unité : à vérifier) : valider sur une fiche puis réutiliser sur UNE autre */
const Wd=(await byName('Custodian Wardens','adeptus-custodes'))[0],Al=(await byName('Allarus Custodians','adeptus-custodes'))[0],Sg=(await byName('Sentinel Guard Sodality','adeptus-custodes'))[0],Gs=(await byName('Custodian Guard Sodality','adeptus-custodes'))[0];
const vx=ids=>t.ev(ids=>{const F=window.FXE;return ids.map(i=>F.resolve(BLDSHARE.D.byId[i]).cands.filter(c=>/vexilla/i.test(c.eq.n)).map(c=>F.label(c.a)+'['+c.st+(c.rec?'+rec':'')+']').join(','))},ids);
const v0=await vx([Wd.id,Al.id,Sg.id,Gs.id]);
t.ok('E4b. départ : « Vexilla » est « à vérifier » (effet sur toute l\'unité : jamais validé automatiquement) sur les 4 fiches de Custodes',v0.every(x=>x==='Contrôle d\'objectif +1[chk]'),v0);
await H.fxOpen(t,Wd.id);
await H.fxAct(t,'eqfxcf','Vexilla');
await H.fxAct(t,'eqfxcp','Vexilla');
const l4=await t.ev(()=>[...document.querySelectorAll('#cxed [data-fxcp]')].map(i=>({id:i.dataset.fxcp,dis:i.disabled,txt:i.parentElement.innerText.replace(/\s+/g,' ')})));
t.ok('E4c. après validation sur « Custodian Wardens », les 3 autres fiches de Custodes sont proposées (compatibles) ; rien n\'est coché',l4.length===3&&l4.every(x=>!x.dis&&/compatible/.test(x.txt)),l4);
await t.ev(id=>{document.querySelector('#cxed [data-fxcp="'+id+'"]').checked=true},Al.id);
await t.p.click('[data-cx=eqfxcpgo]');await t.wait(400);
const v1=await vx([Wd.id,Al.id,Sg.id,Gs.id]);
t.ok('E4d. copie sur « Allarus Custodians » seulement : validé sur Wardens et Allarus, toujours « à vérifier » sur les deux autres',v1[0]==='Contrôle d\'objectif +1[ok+rec]'&&v1[1]==='Contrôle d\'objectif +1[ok+rec]'&&v1[2]==='Contrôle d\'objectif +1[chk]'&&v1[3]==='Contrôle d\'objectif +1[chk]',v1);
/* une association refusée sur une fiche n'est jamais écrasée par une copie */
await H.fxOpen(t,Sg.id);
await H.fxAct(t,'eqfxrf','Vexilla');
await H.fxOpen(t,Wd.id);
await H.fxAct(t,'eqfxcp','Vexilla');
const l4b=await t.ev(()=>[...document.querySelectorAll('#cxed [data-fxcp]')].map(i=>({id:i.dataset.fxcp,dis:i.disabled,txt:i.parentElement.innerText.replace(/\s+/g,' ')})));
const sg=l4b.find(x=>x.id===Sg.id);
t.ok('E4e. une association refusée sur « Sentinel Guard Sodality » n\'est pas écrasée : la fiche est listée « effet refusé » et ne peut pas être cochée',sg&&sg.dis&&/refusé sur cette fiche/.test(sg.txt),sg);
/* E5. même nom d'équipement ≠ même équipement : « Storm Shield » */
const DV=(await byName('Deathwatch Veterans','space-marines'))[0],TA=(await byName('Terminator Assault Squad','space-marines'))[0],TC=(await byName('Thunderwolf Cavalry','space-marines'))[0];
await H.fxOpen(t,DV.id);
await H.fxAct(t,'eqfxcp','Storm Shield');
const l5=await t.ev(()=>[...document.querySelectorAll('#cxed [data-fxcp]')].map(i=>({id:i.dataset.fxcp,dis:i.disabled,txt:i.parentElement.innerText.replace(/\s+/g,' ')})));
const ta=l5.find(x=>x.id===TA.id),tc=l5.find(x=>x.id===TC.id);
t.ok('E5. « Storm Shield » de Deathwatch Veterans (sauvegarde invulnérable 4+) : refusé pour Terminator Assault Squad (son « Storm Shield » donne Points de vie 4 : autre effet) et pour Thunderwolf Cavalry (texte d\'aptitude différent)',
 ta&&ta.dis&&/aucune aptitude correspondante/.test(ta.txt)&&tc&&tc.dis&&/texte ou valeur différent/.test(tc.txt)&&l5.every(x=>x.dis||!/Terminator Assault|Thunderwolf/.test(x.txt)),{ta,tc,n:l5.length});
/* E6. même équipement, même effet, mais texte différent (« Relic Shield ») : copie possible seulement si le texte est identique */
const Cap=(await byName('Captain','space-marines'))[0],DC=(await byName('Death Company Captain with Jump Pack','space-marines'))[0],CJ=(await byName('Captain with Jump Pack','space-marines'))[0];
await H.fxOpen(t,Cap.id);
await H.fxAct(t,'eqfxed','Relic Shield','cond');await H.fxSet(t,'zn',1);await H.fxClickCx(t,'eqfxsv');
await H.fxAct(t,'eqfxcp','Relic Shield');
const l6=await t.ev(()=>[...document.querySelectorAll('#cxed [data-fxcp]')].map(i=>({id:i.dataset.fxcp,dis:i.disabled,txt:i.parentElement.innerText.replace(/\s+/g,' ')})));
const dc=l6.find(x=>x.id===DC.id),cj=l6.find(x=>x.id===CJ.id);
t.ok('E6. « Relic Shield » : « Captain with Jump Pack » (texte identique) est proposé ; « Death Company Captain with Jump Pack » (« +1 W », texte différent) est refusé même si l\'effet chiffré est le même',cj&&!cj.dis&&/compatible/.test(cj.txt)&&dc&&dc.dis&&/texte ou valeur différent/.test(dc.txt),{cj,dc});
/* E7. fiches aux options identiques (jumelles) : les corrections de restrictions sont communes mais pas les effets */
const HT=await byName('Wolf Guard Headtakers','space-marines');
const e7=HT.length>=2?await t.ev(ids=>{const A=window.EQADM;return{gids:ids.map(i=>A.gid(BLDSHARE.D.byId[i])),twins:A.twins(BLDSHARE.D.byId[ids[0]]).length}},HT.map(x=>x.id)):null;
if(e7&&e7.gids[0]===e7.gids[1]){await H.fxOpen(t,HT[0].id);
 await H.fxAct(t,'eqfxsup','Storm Shield');
 const r7=await t.ev(ids=>{const F=window.FXE;return ids.map(i=>F.resolve(BLDSHARE.D.byId[i]).cands.map(c=>c.st).join(','))},HT.map(x=>x.id));
 t.ok('E7. deux fiches « Wolf Guard Headtakers » au texte d\'options identique : l\'effet supprimé sur l\'une reste actif sur l\'autre',r7[0].split(',').every(s=>s==='ko')&&r7[1].split(',').every(s=>s==='auto'||s==='ok'),r7)}
else t.ok('E7. (jumelles non disponibles dans cette version des données : vérification ignorée)',true,e7);
/* E8. aucune donnée de fiche modifiée */
const dg1=await H.dataDigest(t),dd=H.diff(dg0,dg1);
t.ok('E8. aucune donnée de fiche modifiée (profils, armes, aptitudes, options, points)',dd.length===0,dd.slice(0,5));
await t.end()})();
