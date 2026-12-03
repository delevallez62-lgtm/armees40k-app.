/* TEST — règles d'armée V11 : Chapitres, Black Templars, Deathwatch, exemplaires (usage : node t-armee-v11.js <page.html>) */
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:8765/'+process.argv[2]);await p.waitForFunction(()=>window.BLDSHARE&&BLDSHARE.D&&BLDSHARE.D.ready,null,{timeout:60000});
const cases=[
 ['Ultramarines : Calgar + Intercessors','sm:Ultramarines',[['Marneus Calgar'],['Intercessor Squad',5]],[],['Un seul Chapitre']],
 ['Ultramarines + Logan Grimnar','sm:Ultramarines',[['Marneus Calgar'],['Logan Grimnar']],['autre Chapitre'],[]],
 ['Space Marines : Calgar + Mephiston','space-marines',[['Marneus Calgar'],['Chief Librarian Mephiston']],['plusieurs Chapitres'],[]],
 ['Black Templars + Librarian','sm:Black Templars',[['Librarian'],['Crusader Squad',10]],['PSYKER interdit'],[]],
 ['Black Templars + Impulsor','sm:Black Templars',[['Impulsor']],['interdite chez les Black Templars'],[]],
 ['Deathwatch + Scout Squad','sm:Deathwatch',[['Scout Squad',5]],['interdite chez les Deathwatch'],[]],
 ['Space Wolves seul','sm:Space Wolves',[['Logan Grimnar'],['Blood Claws',10]],[],['Un seul Chapitre']],
 ['Necrons : 4 Lychguard','necrons',[['Lychguard',5],['Lychguard',5],['Lychguard',5],['Lychguard',5]],["Trop d'exemplaires"],[]],
 ['Necrons : 6 Immortals (Ligne)','necrons',[['Immortals',5],['Immortals',5],['Immortals',5],['Immortals',5],['Immortals',5],['Immortals',5]],[],[]],
 ['Orks : 2 Ghazghkull','orks',[['Ghazghkull Thraka'],['Ghazghkull Thraka']],["Trop d'exemplaires"],[]],
];
for(const [name,fac,us,must,want] of cases){
 const r=await p.evaluate(async([fac,us])=>{const D=BLDSHARE.D;const cat=fac.startsWith('sm:')?'space-marines':fac;
  const units=us.map(([n,sz])=>{const c=D.units.filter(u=>u.n===n&&u._c===cat);const u=c.find(u=>u.wp)||c[0];return u?{lib:u.id,size:sz||1,ch:[],qs:[],ex:{},subs:[]}:null});
  if(units.some(x=>!x))return {miss:us.filter((x,i)=>!units[i]).map(x=>x[0])};
  S.lists=[];await BLDSHARE.importShared({name:'T',fac,fmt:'',limit:2000,dets:[],units,miss:0});const L=S.lists[S.lists.length-1];const R=BIBLCK.run(L);
  const items=[];(R.sec||R.sections||[]).forEach(s=>(s.items||[]).forEach(i=>items.push(i.lv+': '+i.t+(i.u?' ['+i.u+']':''))));return {fac:L.bld&&L.bld.fac,facN:L.bld&&L.bld.facN,items}},[fac,us]);
 if(r.miss){console.log('?? '+name+' introuvable : '+r.miss);continue}
 const txt=r.items.join('\n');const ok=must.every(m=>r.items.some(i=>i.startsWith('bad')&&i.includes(m)))&&want.every(m=>txt.includes(m))&&(must.length||!r.items.some(i=>i.startsWith('bad')&&/Chapitre|interdit|exemplaires/.test(i)));
 console.log((ok?'OK  ':'ÉCHEC ')+name+' ('+r.facN+') -> '+r.items.filter(i=>/Chapitre|interdit|exemplaires|faction/i.test(i)).join(' | '));
}
await b.close()})();
