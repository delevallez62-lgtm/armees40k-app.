/* TEST — optimisations V11 : réservées (« X model only »), « Upgrade » (3 unités, 1 choix, pas de PERSONNAGE) */
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:8765/'+process.argv[2]);await p.waitForFunction(()=>window.BLDSHARE&&BLDSHARE.D&&BLDSHARE.D.ready,null,{timeout:60000});
const cases=[
 ['Warboss + Proper Killy','orks','Brute Bosses',[['Warboss','Proper Killy']],[],'Optimisation valide'],
 ['Big Mek + Proper Killy (WARBOSS seulement)','orks','Brute Bosses',[['Big Mek','Proper Killy']],['Optimisation réservée'],''],
 ['3 Outriders + Upgrade','space-marines','Stormlance Task Force',[['Outrider Squad','Supercharged Engines (Upgrade)'],['Outrider Squad','Supercharged Engines (Upgrade)'],['Outrider Squad','Supercharged Engines (Upgrade)']],[],'1 / 4 optimisation'],['Impulsor + Upgrade motos','space-marines','Stormlance Task Force',[['Impulsor','Supercharged Engines (Upgrade)']],['Optimisation réservée'],''],
 ['4 motos + même Upgrade','space-marines','Stormlance Task Force',[['Outrider Squad','Supercharged Engines (Upgrade)'],['Outrider Squad','Supercharged Engines (Upgrade)'],['Outrider Squad','Supercharged Engines (Upgrade)'],['Outrider Squad','Supercharged Engines (Upgrade)']],['Optimisation prise 4 fois'],''],
 ['Captain + Upgrade','space-marines','Stormlance Task Force',[['Captain','Supercharged Engines (Upgrade)']],['« Upgrade » sur un PERSONNAGE'],''],
];
for(const [name,fac,det,us,must,want] of cases){
 const r=await p.evaluate(async([fac,det,us])=>{const D=BLDSHARE.D;const d=(D.dets||[]).find(x=>(x.n||x.name)===det&&(x._c===fac||!x._c));if(!d)return{miss:'det '+det};
  const units=[];for(const [n,en] of us){const c=D.units.filter(u=>u.n===n&&u._c===fac);const u=c.find(u=>u.wp)||c[0];if(!u)return{miss:n};units.push({lib:u.id,size:1,ch:[],qs:[],ex:{},subs:[]})}
  S.lists=[];await BLDSHARE.importShared({name:'T',fac,fmt:'',limit:2000,dets:[],units,miss:0});const L=S.lists[S.lists.length-1];
  L.bld.dets=[{id:d.id,name:d.n||d.name,en:d.n||d.name,dp:d.dp}];
  us.forEach(([n,en],i)=>{const x=D.enh.find(e=>e.n===en&&e._c===fac);const u=L.units[i];u.cfg=u.cfg||{};u.cfg.enh={id:x.id,name:x.n}});
  const R=BIBLCK.run(L);const items=[];(R.sec||[]).forEach(s=>(s.items||[]).forEach(i=>items.push(i.lv+': '+i.t+(i.u?' ['+i.u+']':'')+(i.d?' ('+i.d+')':''))));return{items}},[fac,det,us]);
 if(r.miss){console.log('?? '+name+' : '+r.miss);continue}
 const ok=must.every(m=>r.items.some(i=>i.startsWith('bad')&&i.includes(m)))&&(!want||r.items.some(i=>i.includes(want)))&&(must.length||!r.items.some(i=>i.startsWith('bad')&&/ptimisation|Upgrade/.test(i)));
 console.log((ok?'OK  ':'ÉCHEC ')+name+' -> '+r.items.filter(i=>/ptimisation|Upgrade/i.test(i)).join(' | '));
}
await b.close()})();
