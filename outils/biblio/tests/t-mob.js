/* TEST — téléphone : aucun texte ne sort de son cadre (écrans principaux, 360 px et 390 px). Les bandes de pastilles à défilement horizontal sont exclues. */
const H=require('./eqh.js');
(async()=>{const t=await H.start(process.argv[2]);

const u=await H.unit(t,'Boyz','Orks')||await H.unit(t,'Boyz');
await t.ev(async c=>{S.lists=[];await BLDSHARE.importShared({name:'T',fac:c.fac,fmt:'',limit:5000,dets:[],units:[{lib:c.id,size:c.sz,ch:[],qs:[],ex:{},subs:[]}],miss:0});S.cur=S.lists[0].id;S.pm=null},u);
const scan=`(()=>{const out=[];const vw=innerWidth;const de=document.documentElement;if(de.scrollWidth>vw+1)out.push('PAGE scrollW '+de.scrollWidth);
document.querySelectorAll('body *').forEach(e=>{if(!e.offsetParent&&getComputedStyle(e).position!=='fixed')return;const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden')return;
const r=e.getBoundingClientRect();if(!r.width||!r.height)return;
const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
if(own&&(r.right>vw+1||r.left<-1))out.push('OFFSCREEN '+e.tagName+'.'+e.className+' "'+e.textContent.trim().slice(0,30)+'"');
if(own&&e.scrollWidth>e.clientWidth+2&&cs.overflowX==='visible'&&e.clientWidth>0)out.push('SPILL '+e.tagName+'.'+String(e.className).slice(0,30)+' '+e.scrollWidth+'>'+e.clientWidth+' "'+e.textContent.trim().slice(0,30)+'"');
const p=e.parentElement;if(own&&p&&p!==document.body){const pr=p.getBoundingClientRect(),pc=getComputedStyle(p);if(pc.overflowX==='visible'&&r.right>pr.right+2&&pr.width>0&&cs.position!=='absolute'&&cs.position!=='fixed')out.push('OUTFRAME '+e.tagName+'.'+String(e.className).slice(0,25)+' in '+p.tagName+'.'+String(p.className).slice(0,25)+' "'+e.textContent.trim().slice(0,25)+'"')}});
return [...new Set(out)].slice(0,25)})()`;
let bad=0;const tabs=await t.ev(()=>[...document.querySelectorAll('[data-tab]')].map(b=>b.dataset.tab));
const all=[...new Set(['home','lists','units','dets','strats','opti','coll','bld','set','ctr','play','pst','bat','enc','paint','mis','ana','learn','imp','lore','news',...tabs])];
for(const W of [360,390]){await t.p.setViewportSize({width:W,height:800});let n=0;
 for(const k of all){await t.ev(k=>{try{S.pm=(k==='play'||k==='pst'||k==='bat')?S.lists[0].id:null;S.mg=false;tab=k;draw()}catch(e){}},k);await t.wait(500);
  let r=await t.ev(new Function('return '+scan));r=r.filter(x=>!(k==='enc'&&/BUTTON|SMALL/.test(x))&&!/BUTTON\.wza/.test(x));if(r.length){n+=r.length;console.log('   ['+W+' '+k+'] '+r.join(' | ').slice(0,300))}}
 t.ok('Z'+W+'. '+W+' px : aucun texte hors de son cadre sur '+all.length+' écrans ('+n+' défaut(s))',n===0,{n})}
await t.end()})();
