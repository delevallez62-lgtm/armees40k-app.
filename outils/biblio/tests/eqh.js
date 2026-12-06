/* Outils communs aux tests de la campagne « restrictions d'armement » (t-eqA … t-eqE). Pas un test : ce fichier n'est pas lancé seul. */
const {chromium}=require('playwright');
exports.start=async function(file){
 const b=await chromium.launch(),ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await ctx.addInitScript(()=>{window.__cxall=1});if(!process.env.CDK)await ctx.addInitScript(()=>{try{localStorage.setItem('hammer-cdk-force','list')}catch(_){}});/* les anciens tests lisent l'affichage en liste ; le test des cartes (t-cartes.js) met CDK=1 */await ctx.route(/^https?:\/\/(?!localhost)/,r=>r.abort());const p=await ctx.newPage();
 p.on('pageerror',e=>console.log('ERR',e.message));p.on('dialog',d=>d.accept());
 const t={b,p,ctx,res:{pass:0,fail:0},ev:(f,a)=>p.evaluate(f,a),wait:ms=>p.waitForTimeout(ms)};
 /* ouvre (ou change de) version de l'appli ; le stockage local (données de l'utilisateur) est conservé d'une version à l'autre */
 t.load=async f=>{await p.goto('http://localhost:8765/'+f);await p.waitForTimeout(3500);await p.evaluate(async()=>{await BIB.init();window.__majPop=1;S.lists=[];document.querySelectorAll('#bibp,#encov').forEach(e=>e.remove())})};
 await p.goto('http://localhost:8765/'+file);await p.waitForTimeout(3500);
 t.ok=(n,c,x)=>{console.log((c?'✅ ':'❌ ')+n+(c||x===undefined?'':' '+JSON.stringify(x).slice(0,900)));c?t.res.pass++:t.res.fail++;return !!c};
 t.end=async()=>{console.log('   → '+t.res.pass+' réussi'+(t.res.pass>1?'s':'')+', '+t.res.fail+' échec'+(t.res.fail>1?'s':''));await b.close()};
 await t.ev(async()=>{await BIB.init();window.__majPop=1;S.lists=[];document.querySelectorAll('#bibp,#encov').forEach(e=>e.remove())});
 return t};
/* fiche de la bibliothèque (par nom et faction) */
exports.unit=(t,name,fac)=>t.ev(([name,fac])=>{const u=BLDSHARE.D.units.find(x=>x.n===name&&(!fac||x._c===fac));return u?{id:u.id,n:u.n,fac:u._c,sz:window.EQADM.sz(u),gid:window.EQADM.gid(u)}:null},[name,fac||null]);
/* ----- configurateur d'armée (écran réel) : liste d'une unité, fiche d'une figurine ----- */
exports.openFig=async function(t,c,fig,via){
 await t.ev(async c=>{S.lists=[];document.querySelectorAll('.ov,.bib-ov,#encov,#bibp,#bldm,#cxed,.cxov').forEach(e=>e.remove());
  await BLDSHARE.importShared({name:'T',fac:c.fac,fmt:'',limit:5000,dets:[],units:[{lib:c.id,size:c.sz,ch:[],qs:[],ex:{},subs:[]}],miss:0});BLDSTATE.scr='edit';BLDSTATE.step='3';tab='bld';draw()},c);await t.wait(400);
 if(via==='list'){await t.ev(async()=>{await window.BLDEDIT(S.cur,0)});await t.wait(600)}
 else{await t.ev(()=>document.querySelector('[data-bld="edit"]').click());await t.wait(500)}
 await t.ev(i=>{const b=document.querySelector('[data-bld="fig"][data-i="'+(i||0)+'"]');b&&b.click()},fig||0);await t.wait(500)};
/* état de chaque option de la fiche ouverte : { 'règle:alt' : {ok, on, why} } + bandeau de vérification */
exports.figState=t=>t.ev(()=>{const o={},hd=document.querySelector('.bld-vd'),w=document.querySelectorAll('[data-bld="figo"]');
 w.forEach(b=>{const fcw=b.closest('.bld-fcw'),why=fcw&&fcw.querySelector('.bld-why');o[b.dataset.r+':'+b.dataset.a]={ok:!b.disabled,on:b.classList.contains('on'),why:why?why.textContent:''}});
 return{o,head:hd?hd.textContent.trim():'',n:w.length}});
exports.pick=async(t,r,a)=>{await t.ev(([r,a])=>{const b=document.querySelector('[data-bld="figo"][data-r="'+r+'"][data-a="'+a+'"]');b&&b.click()},[r,a]);await t.wait(350)};
exports.pickFirst=async t=>{await t.ev(()=>{const b=[...document.querySelectorAll('[data-bld="figo"]')].find(x=>!x.disabled&&!x.classList.contains('on'));b&&b.click()});await t.wait(350)};
exports.back=async t=>{await t.ev(()=>{const b=document.querySelector('[data-bld="figback"]');b&&b.click()});await t.wait(300)};
/* ----- L'Administratum (écran réel) ----- */
exports.admOpen=async function(t,id){
 await t.ev(id=>{document.querySelectorAll('.ov,.bib-ov,#encov,#bibp,#bldm').forEach(e=>e.remove());tab='ctr';draw();CXDBG.raw.cxOpen({t:'unit',id});CXDBG.raw.cxRedraw()},id);await t.wait(300);
 await t.ev(()=>{const d=document.querySelector('#cxed details[data-cxo=eq]');if(d&&!d.open)d.open=true});
 await t.p.click('[data-cx=eqopen]');await t.wait(400);
 /* les tests voient les trois étapes d'un coup (l'écran réel n'en montre qu'une à la fois) */
 await t.ev(()=>{try{const e=CXDBG.raw.CXS.ed;if(e&&e.eq){e.eq.all=true;CXDBG.raw.cxRedraw()}}catch(_){}});await t.wait(200);
 await t.ev(()=>{document.querySelectorAll('#cxed details[data-eqd]').forEach(d=>{d.open=true})});await t.wait(150)};
exports.admText=t=>t.ev(()=>(document.getElementById('cxed')||{innerText:''}).innerText);
exports.admClose=async t=>{await t.ev(()=>{const b=document.querySelector('[data-cx=eqsave],[data-cx=eqback]');b&&b.click()});await t.wait(150);await t.ev(()=>{const b=document.querySelector('[data-cx=close]');b&&b.click()});await t.wait(150)};
/* formulaire de restriction : o = {t, a, b:[ids], sc:'unit'|'model'|'common', ty:[clés], o:phrase, sets:[[ids]], min,max,per, off:[ids de fiches décochées], on:[ids de fiches au profil différent cochées], edit:true} */
exports.uiRel=async function(t,o){const p=t.p,q=s=>'#eqf '+s;
 if(!o.edit){await p.click('.cxbt > [data-cx=eqrnew]:not([data-o])');await t.wait(200)}
 if(o.t){await p.click(q('[data-cx=eqft][data-k="'+o.t+'"]'));await t.wait(150)}
 if(o.t!=='alw'&&o.a)await p.selectOption(q('select[data-cxf="a"]'),o.a);
 for(const b of o.b||[])await p.check(q('input[data-cxf="b:'+b+'"]'));
 if(o.t==='alw'){const n=(o.sets||[]).length;for(let i=2;i<n;i++){await p.click(q('[data-cx=eqfsa]'));await t.wait(120)}
  for(let i=0;i<n;i++)for(const id of o.sets[i])await p.check(q('input[data-cxf="st:'+i+':'+id+'"]'))}
 if(o.min!=null)await p.fill(q('input[data-cxf="min"]'),String(o.min));if(o.max!=null)await p.fill(q('input[data-cxf="max"]'),String(o.max));if(o.per!=null)await p.fill(q('input[data-cxf="per"]'),String(o.per));
 if(o.sc){await p.click(q('[data-cx=eqfsc][data-k="'+o.sc+'"]'));await t.wait(200)}
 if(o.sc==='model')for(const k of o.ty||[])await p.check(q('input[data-cxf="ty:'+k+'"]'));
 if(o.o!=null&&o.o!==''){await p.selectOption(q('select[data-cxf="o"]'),String(o.o))}
 if(o.sc==='common'){await p.click(q('[data-cx=eqfref]'));await t.wait(250);
  for(const id of o.off||[])await p.uncheck(q('input[data-cxf="cd:ok:'+id+'"]'));for(const id of o.on||[])await p.check(q('input[data-cxf="cd:diff:'+id+'"]'))}
 if(o.note)await p.fill(q('input[data-cxf="note"]'),o.note);
 let peek=null;if(o.peek)peek=await o.peek();
 if(o.nosave)return{peek};
 await p.click(q('[data-cx=eqfsave]'));await t.wait(450);
 const r=await t.ev(()=>{const e=document.querySelector('#eqf .cxer'),m=document.querySelector('#cxed .cxok');return{err:e?e.textContent:'',msg:m?m.textContent:'',open:!!document.getElementById('eqf')}});r.peek=peek;return r};
/* ----- résumé du comportement de toutes les fiches (empreinte) : sert à prouver qu'une fiche non modifiée n'a pas bougé ----- */
exports.digest=(t,mode)=>t.ev(async mode=>{const E=BIBLCK.eqe(),D=BLDSHARE.D,A=window.EQADM,out={},h=s=>{let a=5381;for(let i=0;i<s.length;i++)a=((a<<5)+a+s.charCodeAt(i))|0;return (a>>>0).toString(36)};
 for(const u of D.units){if(!u.wp||!((u.wp.opt||[]).length||u.wp.loadout))continue;let s='';try{const M=E.model(u),sz=A.sz(u);s+=[M.usable?1:0,M.rules.length,M.types.map(x=>x.k+x.min+x.max).join(',')].join('/');
   if(M.usable&&sz&&E.counts(M,sz)){const f=E.newFigs(M,sz),v=E.validate(M,sz,f);s+='|'+v.errors.map(e=>e.msg).join(';')+'|'+JSON.stringify(v.final.map(x=>x.map(y=>y.n+'×'+y.q)));
    const seen=new Set();f.forEach((g,i)=>{if(seen.has(g.t))return;seen.add(g.t);E.options(M,sz,f,i).forEach(o=>o.alts.forEach(a=>{s+='|'+o.rule.id+':'+a.ai+':'+(a.ok?1:0)+':'+(a.why||'')}))});
    if(mode>=3)s+='|ADM'+JSON.stringify((M.adm&&M.adm.rel||[]).map(r=>[r.t,r.a,r.b,r.conds,r.min,r.max,r.per]));if(mode>=1){if(mode>=2){const sig=E.verify?E.verify(u,sz,f):null;s+='|V'+(sig&&sig.state||'')}
     M.rules.forEach(r=>{if(r.alts.length>6)return;r.alts.forEach((_,ai)=>{const j=f.findIndex(g=>r.types.includes(g.t));if(j<0)return;const t=JSON.parse(JSON.stringify(f));t[j].c[r.id]=[ai];const v2=E.validate(M,sz,t);s+='|s'+r.id+'.'+ai+':'+v2.errors.map(e=>e.msg).join(';')})})}}
  }catch(e){s+='ERR'+String(e&&e.message)}out[u.id]=h(s)}
 return out},mode||0);
/* niveau de vérification affiché (texte entièrement compris ? restrictions toutes applicables ?) : suivi à part de l'empreinte de comportement */
exports.levels=t=>t.ev(()=>{const E=BIBLCK.eqe(),D=BLDSHARE.D,out={};for(const u of D.units){if(!u.wp||!((u.wp.opt||[]).length||u.wp.loadout))continue;try{const M=E.model(u);out[u.id]=[M.usable?1:0,M.reliable?1:0,(M.adm&&M.adm.dead&&M.adm.dead.length)||0]}catch(e){out[u.id]=['ERR']}}return out});
exports.diff=(a,b)=>Object.keys(a).filter(k=>a[k]!==b[k]);
