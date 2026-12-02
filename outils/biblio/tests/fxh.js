/* Outils communs aux tests « effets d'équipement » (t-fxA … t-fxF). Pas un test : ce fichier n'est pas lancé seul.
   Tout passe par les écrans réels (Administratum, configurateur d'armée) ; le moteur n'est interrogé que pour comparer. */
const H=require('./eqh.js');
Object.assign(exports,H);
/* état lisible de la fiche de figurine ouverte : caractéristiques, effets affichés, équipement porté */
exports.fig=t=>t.ev(()=>{const cells={};document.querySelectorAll('.bld-fst span').forEach(s=>{const i=s.querySelector('i'),b=s.querySelector('b'),sm=s.querySelector('small');if(i&&b)cells[i.textContent.trim()]={v:b.textContent.trim(),small:sm?sm.textContent.trim():'',cls:s.className}});
 const blk=document.querySelector('.bld-fxb'),lines=blk?[...blk.querySelectorAll('.bld-fxl')].map(x=>x.textContent.replace(/\s+/g,' ').trim()):[];
 const carry=[...document.querySelectorAll('.bld-fw')].map(x=>{const b=x.querySelector('b');return{n:b?b.textContent.trim():'',fx:[...x.querySelectorAll('.bld-fx')].map(f=>f.textContent.replace(/\s+/g,' ').trim()),txt:x.textContent.replace(/\s+/g,' ').trim()}});
 return{cells,lines,block:!!blk,carry,head:(document.querySelector('.bld-vd')||{textContent:''}).textContent.trim()}});
/* repère une option du configurateur par son texte (anglais ou français) */
exports.alt=(t,re)=>t.ev(src=>{const r=new RegExp(src,'i'),b=[...document.querySelectorAll('[data-bld="figo"]')].find(x=>r.test(x.textContent));return b?{r:b.dataset.r,a:b.dataset.a,ok:!b.disabled,on:b.classList.contains('on'),txt:b.textContent.replace(/\s+/g,' ').trim()}:null},re.source||String(re));
/* Administratum : fiche → Options d'équipement → section des effets */
exports.fxOpen=async(t,id)=>{await H.admOpen(t,id);await t.ev(()=>{const e=document.getElementById('eqfx');e&&e.scrollIntoView({block:'start'})});await t.wait(150)};
exports.fxText=t=>t.ev(()=>{const e=document.getElementById('eqfx');if(!e)return'';let s='',n=e.nextElementSibling;const out=[e.textContent];while(n&&!n.classList.contains('eqsec')||(n&&n.id==='eqfx')){if(n.id==='eqfx'){n=n.nextElementSibling;continue}out.push(n.innerText);n=n.nextElementSibling}return out.join('\n')});
/* le bloc complet de la section (jusqu'au titre suivant de même niveau qui n'appartient pas aux effets) */
exports.fxSection=t=>t.ev(()=>{const e=document.getElementById('eqfx');if(!e)return'';const out=[e.innerText];let n=e.nextElementSibling;while(n){if(n.classList.contains('eqsec')&&!/^(À vérifier|Effets actifs|Ajouter un effet)/.test(n.textContent.trim()))break;if(n.tagName==='DETAILS'&&n.dataset.eqo==='bk')break;out.push(n.innerText||'');n=n.nextElementSibling}return out.join('\n')});
/* clic sur une action de la section pour l'effet d'un équipement donné (nom anglais) */
exports.fxAct=async(t,act,eq,sec)=>{const r=await t.ev(([act,eq,sec])=>{const cards=[...document.querySelectorAll('#cxed .fxc[data-fxid]')].filter(c=>new RegExp('^'+eq.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i').test(c.querySelector('.fxh b').textContent.trim()));const c=cards[0];if(!c)return{err:'carte introuvable : '+eq};const b=c.querySelector('[data-cx="'+act+'"]'+(sec?'[data-sec="'+sec+'"]':''));if(!b)return{err:'bouton introuvable : '+act};b.click();return{ok:1,id:c.dataset.fxid}},[act,eq,sec||'']);await t.wait(300);return r};
exports.fxCards=t=>t.ev(()=>[...document.querySelectorAll('#cxed .fxc[data-fxid]')].map(c=>({id:c.dataset.fxid,eq:c.querySelector('.fxh b').textContent.trim(),label:(c.querySelector('.fxv')||{textContent:''}).textContent.trim(),st:(c.querySelector('.eqs')||{textContent:''}).textContent.replace(/\s+/g,' ').trim(),cls:c.className,btn:[...c.querySelectorAll('[data-cx]')].map(b=>b.dataset.cx),txt:c.innerText.replace(/\s+/g,' ')})));
/* champ du formulaire d'effet */
exports.fxSet=async(t,name,val)=>{await t.ev(([n,v])=>{const i=document.querySelector('#fxf [data-fxf="'+n+'"]');if(!i)throw new Error('champ introuvable : '+n);if(i.type==='checkbox'){i.checked=!!v}else{i.value=String(v)}i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))},[name,val])};
exports.fxClickCx=async(t,act)=>{await t.p.click('[data-cx="'+act+'"]');await t.wait(300)};
/* état du stockage des effets */
exports.fxData=t=>t.ev(()=>{const r=window.FXE;const c=CXDBG.raw&&CXDBG.raw.cx?CXDBG.raw.cx():null;return c?JSON.parse(JSON.stringify(c.fx||{})):null});
/* empreinte des données de toutes les fiches (profils, armes, options, points, aptitudes) : prouve qu'aucune donnée n'est modifiée */
exports.dataDigest=t=>t.ev(()=>{const D=BLDSHARE.D,h=s=>{let a=5381;for(let i=0;i<s.length;i++)a=((a<<5)+a+s.charCodeAt(i))|0;return(a>>>0).toString(36)};const o={};D.units.forEach(u=>{o[u.id]=h(JSON.stringify([u.rw,u.mw,u.pr,u.wp,u.ab,u.pts,u.kw]))});return o});
