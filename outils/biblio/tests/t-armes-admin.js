/* TEST — L'Administratum « Armes » : nom, catégorie, image ; effet immédiat dans le catalogue d'armes et les fiches ; filtre du catalogue conservé après un choix. */
process.env.CDK='1';
const H=require('./eqh.js');const fs=require('fs');
(async()=>{const t=await H.start(process.argv[2]);console.log("TEST ADMINISTRATUM : ARMES ET ÉQUIPEMENTS");
await t.ev(()=>{tab='ctr';draw()});await t.wait(700);
await t.ev(()=>{const b=document.querySelector('[data-cx=tab][data-k=w]');b&&b.click()});await t.wait(900);
const n=await t.ev(()=>document.querySelectorAll('#wal .wal-r').length);
t.ok('A1. le menu « Armes » liste les armes et équipements (≥ 50)',n>=50,n);
const kinds=await t.ev(()=>[...new Set([...document.querySelectorAll('#wal .wal-k')].map(x=>x.textContent))]);
t.ok('A2. les trois catégories existent (Distance, Mêlée, Équipement)',['Distance','Mêlée','Équipement'].every(k=>kinds.includes(k)),kinds);
await t.ev(()=>{const i=document.querySelector('[data-cx-q=wa]');i.value='bolt rifle';i.dispatchEvent(new Event('input',{bubbles:true}))});await t.wait(300);
const found=await t.ev(()=>[...document.querySelectorAll('#wal .wal-r')].map(r=>r.querySelector('b').textContent));
t.ok('A3. la recherche trouve « Bolt Rifle » / « Fusil bolter »',found.length>=1,found);
await t.ev(()=>{const r=[...document.querySelectorAll('#wal .wal-r')].find(x=>/^Bolt rifles? ·/i.test(x.querySelector('small').textContent));r.click()});await t.wait(300);
t.ok('A4. la fenêtre propose nom, catégorie et image',await t.ev(()=>!!document.querySelector('#wam [data-f=n]')&&document.querySelectorAll('#wam input[name=wk]').length===3&&!!document.querySelector('#wam [data-cx=waimg]')));
await t.ev(()=>{document.querySelector('#wam [data-f=n]').value='Fusil bolter TEST';document.querySelector('#wam input[name=wk][value=m]').checked=true});
await t.ev(()=>document.querySelector('#wam [data-cx=wasave]').click());await t.wait(600);
t.ok('A5. enregistré : la fenêtre se ferme',await t.ev(()=>!document.getElementById('wam')));
const row=await t.ev(()=>{const r=[...document.querySelectorAll('#wal .wal-r')].find(x=>/Fusil bolter TEST/.test(x.textContent));return r?r.textContent:''});
t.ok('A6. la liste montre le nouveau nom et la catégorie Mêlée',/Fusil bolter TEST/.test(row)&&/Mêlée/.test(row),row);
/* effet immédiat dans le catalogue d'armes de la fiche */
await t.ev(()=>{[...document.querySelectorAll('#nav button')].find(b=>b.dataset.tab==='lists').click()});await t.wait(400);
const u=await H.unit(t,'Intercessor Squad','space-marines');
await H.openFig(t,u,1,'edit');await t.wait(600);
const cat=await t.ev(()=>[...document.querySelectorAll('.c2r')].filter(r=>/Fusil bolter TEST/.test(r.querySelector('.c2nm b').textContent)).map(r=>({k:r.dataset.k,sub:r.querySelector('small').textContent})));
t.ok('A7. le catalogue d\'armes affiche le nouveau nom, rangé en « Mêlée »',cat.length>=1&&cat.every(c=>c.k==='m'&&/mêlée/i.test(c.sub)),cat);
/* filtre conservé après un choix */
await t.ev(()=>document.querySelector('[data-bld=c2f][data-f=m]').click());await t.wait(300);
await t.ev(()=>{const r=[...document.querySelectorAll('.c2r')].find(x=>x.style.display!=='none'&&x.querySelector('.c2rh'));r.querySelector('.c2rh').click()});await t.wait(250);
await t.ev(()=>{const b=document.querySelector('.c2r.open .c2go');b&&b.click()});await t.wait(600);
const vis=await t.ev(()=>[...document.querySelectorAll('.c2r')].filter(r=>r.style.display!=='none').map(r=>r.dataset.k));
t.ok('A8. après un choix dans « Mêlée », seules les armes de mêlée restent affichées',vis.length>=1&&vis.every(k=>k==='m')&&await t.ev(()=>document.querySelector('.c2f.on').dataset.f==='m'),vis);
/* image : visible dans le catalogue et dans le tableau d'armes d'une fiche */
await t.ev(async()=>{const w=CDK.wid('Bolt Rifle');await CDK.iput(w,'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADq0qgAAAAABJRU5ErkJggg==')});
t.ok('A9. une image ajoutée devient prioritaire pour cette arme',await t.ev(()=>CDK.imgInfo(CDK.wid('Bolt Rifle')).st==='perso'));
await t.end()})();
