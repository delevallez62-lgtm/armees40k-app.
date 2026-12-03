/* TEST — fiches à plusieurs profils : une barre de caractéristiques par profil, visibles d'emblée (liste d'armée, mode jeu). */
const H=require('./eqh.js');
(async()=>{const t=await H.start(process.argv[2]);console.log('TEST PROFILS — Boyz + Nob');
const imp=async n=>{const u=await H.unit(t,n,'Orks')||await H.unit(t,n);await t.ev(async c=>{S.lists=[];await BLDSHARE.importShared({name:'T',fac:c.fac,fmt:'',limit:5000,dets:[],units:[{lib:c.id,size:c.sz,ch:[],qs:[],ex:{},subs:[]}],miss:0});S.cur=S.lists[0].id;S.pm=null;tab='units';draw()},u);await t.wait(600)};
await imp('Boyz');
const b=await t.ev(()=>[...document.querySelectorAll('.card[data-act=view] .pfs .pfn')].map(e=>e.textContent));
t.ok('P1. liste d\'armée : une barre par profil, avec son nom (Boy, Nob)',b.length===2&&/boy/i.test(b[0])&&/nob/i.test(b[1]),b);
const v=await t.ev(()=>[...document.querySelectorAll('.card[data-act=view] .pfs .pfg')].map(g=>[...g.querySelectorAll('b')].map(x=>x.textContent).join(' ')));
t.ok('P2. les valeurs sont celles de chaque profil (Boy PV 1, Nob PV 3)',v.length===2&&v[0].split(' ')[3]==='1'&&v[1].split(' ')[3]==='3',v);
const geo=await t.ev(()=>{const c=document.querySelector('.card[data-act=view]'),r=c.getBoundingClientRect();return{fit:[...c.querySelectorAll('.pfg span')].every(s=>{const q=s.getBoundingClientRect();return q.right<=r.right+1&&q.left>=r.left-1}),vis:r.bottom<innerHeight}});
t.ok('P3. les deux barres tiennent dans la carte, sans défilement, sur 390 px',geo.fit&&geo.vis,geo);
await imp('Intercessor Squad');
const one=await t.ev(()=>({bars:document.querySelectorAll('.card[data-act=view] .pfs').length,chips:document.querySelectorAll('.card[data-act=view] .chips').length}));
console.log('   (Intercessor Squad : '+JSON.stringify(one)+')');
/* unité à profil unique : inchangée */
await t.ev(async()=>{S.lists=[];const u=BLDSHARE.D.units.find(x=>x.n==='Terminator Squad')||BLDSHARE.D.units[3];await BLDSHARE.importShared({name:'T',fac:u._c,fmt:'',limit:5000,dets:[],units:[{lib:u.id,size:window.EQADM.sz(u),ch:[],qs:[],ex:{},subs:[]}],miss:0});S.cur=S.lists[0].id;tab='units';draw()});await t.wait(600);
const single=await t.ev(()=>{const u=S.lists[0].units[0];const n=(u.mdl||[]).filter(m=>m.st).length;return{n,pfs:document.querySelectorAll('.card[data-act=view] .pfs').length,chips:document.querySelectorAll('.card[data-act=view] .chips').length}});
t.ok('P4. unité à un seul profil : affichage inchangé (une seule barre « chips »)',single.n<2?single.chips===1&&single.pfs===0:true,single);
/* mode jeu */
await imp('Boyz');
await t.ev(()=>{S.pm=S.lists[0].id;S.mg=false;tab='play';draw()});await t.wait(900);
const play=await t.ev(()=>({tab,pu:document.querySelectorAll('.pu').length,pfp:[...document.querySelectorAll('.pu .pfs.pfp .pfn')].map(e=>e.textContent)}));
console.log('   (mode jeu : '+JSON.stringify(play)+')');
if(play.pu)t.ok('P5. mode jeu : la carte repliée montre aussi le profil « Nob » sous la ligne du premier profil',play.pfp.length===1&&/nob/i.test(play.pfp[0]),play);
await t.p.screenshot({path:'/tmp/claude-0/-home-user-armees40k-app-/23af94af-db82-542e-90e8-f7f093cb9b4f/scratchpad/prof3-play.png'});
await t.end()})();
