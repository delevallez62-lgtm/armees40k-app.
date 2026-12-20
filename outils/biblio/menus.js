/* ===== HAMMER · menus regroupés : Missions & Layout + Administratum + Nouveautés ; Règles V11 + Apprendre à jouer ===== */
(()=>{
const GR=[
 {k:"mis",items:[["mis","🗺 Missions & Layout"],["ctr","🔎 Vérifications"],["trw","⚠ À traduire"],["news","🆕 Nouveautés"],["pts","💰 Points"]]},
 {k:"enc",items:[["enc","📘 Règles V11"],["learn","🎓 Apprendre à jouer"]]}];
const cur=()=>{try{return typeof tab!=="undefined"?tab:""}catch(_){return""}};
const grp=t=>GR.find(g=>g.items.some(i=>i[0]===t));
const badge=k=>{try{if(k==="ctr"&&window.CXN)return CXN()||0;if(k==="trw"&&window.BIBTRW)return BIBTRW.n()||0}catch(_){}return 0};
function bar(t){const g=grp(t);if(!g)return"";
 return`<div class="mgrp" role="tablist">${g.items.filter(([k])=>k!=="trw"||badge("trw")).map(([k,n])=>{const b=badge(k);return`<button type="button" role="tab" aria-selected="${k===t}" class="${k===t?"on":""}" data-tab="${k}">${n}${b?`<i>${b}</i>`:""}</button>`}).join("")}</div>`}
function sync(){const t=cur(),g=grp(t),m=document.getElementById("m")||document.querySelector("main");if(!m)return;
 const old=m.querySelector(":scope > .mgrp");
 if(!g){old&&old.remove();return}
 const key=t+"|"+badge("ctr")+"|"+badge("trw");
 if(!old||old.dataset.k!==key){const h=bar(t).replace('class="mgrp"','class="mgrp" data-k="'+key+'"');old?old.outerHTML=h:m.insertAdjacentHTML("afterbegin",h)}
 /* l'entrée du menu principal reste allumée pour tout le groupe */
 document.querySelectorAll("#nav button[data-tab]").forEach(b=>{if(b.dataset.tab===g.k)b.classList.add("on")})}
window.MGRP={sync,grp};
const css=document.createElement("style");css.textContent=`
.mgrp{display:flex;gap:8px;overflow-x:auto;margin:0 0 14px;padding:2px 2px 6px;scrollbar-width:none;position:sticky;top:0;z-index:4;background:linear-gradient(var(--bg,#0d0f10) 82%,transparent)}
.mgrp::-webkit-scrollbar{display:none}
.mgrp button{flex:1 0 auto;min-height:46px;padding:0 16px;border-radius:14px;border:1px solid rgba(216,180,94,.28);background:rgba(255,255,255,.04);color:var(--tx,#ece4d2);font:inherit;font-weight:700;font-size:14px;white-space:nowrap;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;touch-action:manipulation}
.mgrp button.on{background:linear-gradient(#e0c079,#c79a3e);color:#1b1405;border-color:#e0c079}
.mgrp button i{font-style:normal;font-size:11px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#e0563f;color:#fff;display:inline-grid;place-items:center}
.mgrp button:active{transform:scale(.97)}
@media(max-width:520px){.gt>span{flex-direction:column;align-items:flex-start;gap:6px;padding:12px 10px}.gt b{font-size:13.5px;letter-spacing:0;overflow-wrap:normal;word-break:normal;hyphens:manual}.gt small{display:none}}
@media(max-width:380px){.gt b{font-size:12px}}
@media(min-width:900px){.mgrp button{flex:0 0 auto;min-width:170px}}`;
document.head.appendChild(css);
const start=()=>{const m=document.getElementById("m")||document.querySelector("main");if(!m){setTimeout(start,300);return}
 let busy=false;const run=()=>{if(busy)return;busy=true;try{sync()}catch(_){}busy=false};
 new MutationObserver(run).observe(m,{childList:true});
 const nav=document.getElementById("nav");nav&&new MutationObserver(run).observe(nav,{childList:true});
 run()};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
