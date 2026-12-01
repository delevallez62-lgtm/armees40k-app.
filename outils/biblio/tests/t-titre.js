const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext();await ctx.route(/^https?:\/\/(?!localhost)/,r=>r.abort());const p=await ctx.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:8765/'+process.argv[2]);await p.waitForTimeout(3500);
const ok=(n,c,x)=>console.log((c?'✅ ':'❌ ')+n,c?'':JSON.stringify(x));
const r=await p.evaluate(async()=>{await BIB.init();const l=BIBCHKDBG();return{n:l.length,legends:l.filter(x=>/\[Legends\]|\[Légendes\]/.test(x.n+x.prop)&&x.prop.replace(/\s*\[[^\]]*\]\s*/g,' ').trim().toLowerCase()===x.n.replace(/\s*\[[^\]]*\]\s*/g,' ').trim().toLowerCase()).length,total:BIBCHKN()}});
ok('titre conservé (seul [Legends] → [Légendes] traduit) : plus dans « à vérifier »',r.legends===0,r);
ok('les autres noms à confirmer restent listés',r.n>0,r);
await b.close()})();
