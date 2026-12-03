/* TEST — L'Administratum : onglet « Par armée » (classement par rôle, état des options, filtre), filtre par armée de « À vérifier » */
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/'+process.argv[2]);await p.waitForFunction(()=>window.BLDSHARE&&BLDSHARE.D&&BLDSHARE.D.ready,null,{timeout:60000});
await p.evaluate(()=>{window.__majPop=1;document.querySelectorAll('.ov,.bib-ov,#encov,#bibp').forEach(e=>e.remove());tab='ctr';draw()});await p.waitForTimeout(500);
await p.evaluate(()=>{const b=document.querySelector('[data-cx=tab][data-k=a]');b&&b.click()});await p.waitForTimeout(400);
await p.selectOption('[data-cx-sel=fac]','sm:Ultramarines');await p.waitForTimeout(800);
await p.screenshot({path:require('os').tmpdir()+'/adm-armee1.png'});
const info=await p.evaluate(()=>({n:document.querySelectorAll('#cxarmy [data-cx=open]').length,txt:(document.querySelector('#cxarmy')||{innerText:''}).innerText.slice(0,500)}));console.log(JSON.stringify(info));
await p.evaluate(()=>{const b=document.querySelector('[data-cx=af][data-k=todo]');b&&b.click()});await p.waitForTimeout(500);
console.log('todo',await p.evaluate(()=>document.querySelectorAll('#cxarmy [data-cx=open]').length));await p.screenshot({path:require('os').tmpdir()+'/adm-armee2.png'});
await p.evaluate(()=>{const b=document.querySelector('#cxarmy [data-cx=open]');b&&b.click()});await p.waitForTimeout(600);await p.screenshot({path:require('os').tmpdir()+'/adm-armee3.png'});
await p.evaluate(()=>{const b=document.querySelector('[data-cx=tab][data-k=v]');b&&b.click()});await p.waitForTimeout(500);
console.log('verif',await p.evaluate(()=>document.body.innerText.match(/Éléments à vérifier[^\n]*/)?.[0]));
console.log('errs',errs);await b.close()})();
