/* ===== HAMMER · onglet « 💰 Points » : journal des points modifiés (data/biblio/points-log.json) ===== */
(()=>{
const SRC="https://raw.githubusercontent.com/delevallez62-lgtm/armees40k-app./main/data/biblio/";
const P={items:null,err:null,f:"",q:"",kind:"",loading:false};
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const src=()=>{try{return(S.lib&&S.lib.src)||SRC}catch(_){return SRC}};
async function load(){if(P.loading)return;P.loading=true;
 try{const r=await fetch(src()+"points-log.json?"+Date.now(),{cache:"no-store"});if(!r.ok)throw new Error("HTTP "+r.status);P.items=(await r.json()).items||[];P.err=null;try{S.lib.ptsSeen=Math.max(0,...P.items.map(i=>+String(i.d).replace(/-/g,"")))}catch(_){}}
 catch(e){P.err=String(e.message||e)}P.loading=false;paint()}
const nk=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
function body(){if(P.err)return`<div class="card"><p class="mu">⚠ ${esc(P.err)} — connecte-toi puis réessaie.</p></div>`;
 if(!P.items)return`<div class="card"><p class="mu">Chargement…</p></div>`;
 const q=nk(P.q),L=P.items.filter(i=>(!P.f||i.f===P.f)&&(!P.kind||i.k===P.kind)&&(!q||nk(i.n).includes(q)));
 if(!L.length)return`<div class="card"><p class="mu">Aucun changement de points.</p></div>`;
 const by={};L.forEach(i=>(by[i.d]=by[i.d]||[]).push(i));
 return Object.keys(by).sort().reverse().map(d=>{const a=by[d].sort((x,y)=>Math.abs(y.p-y.o)-Math.abs(x.p-x.o)),up=a.filter(i=>i.p>i.o).length;
  const [Y,M,D]=d.split("-");
  return`<details class="card" open><summary><b>${D}/${M}/${Y}</b> · ${a.length} changement${a.length>1?"s":""} <span class="mu">(${up} ↑ · ${a.length-up} ↓)</span></summary>`+
  a.map(i=>{const x=i.p-i.o;return`<div style="padding:7px 0;border-top:1px solid var(--bd)"><b>${esc(i.n)}</b> <span class="mu">· ${esc(i.k)} · ${esc(i.f)}</span><br>${i.o} → <b>${i.p}</b> pts <span style="font-weight:700;color:${x>0?"#c0392b":"#1c8c64"}">(${x>0?"+":""}${x})</span></div>`}).join("")+`</details>`}).join("")}
function view(){const fs=[...new Set((P.items||[]).map(i=>i.f))].sort();
 if(!P.items&&!P.err&&!P.loading)setTimeout(load,0);
 return`<div id="ptsv"><div class="card"><div class="row" style="justify-content:space-between"><b>💰 Points modifiés</b><button class="b" data-pts="reload">🔄 Actualiser</button></div>
 <p class="mu">Tous les changements de points détectés dans la bibliothèque, du plus récent au plus ancien. Les fiches de ta collection reliées à la bibliothèque sont mises à jour automatiquement.</p>
 <div class="row" style="gap:8px;margin-top:6px"><input data-pts="q" placeholder="Rechercher une unité…" value="${esc(P.q)}" style="flex:1;min-width:140px"><select data-pts="f"><option value="">Toutes factions</option>${fs.map(f=>`<option ${f===P.f?"selected":""}>${esc(f)}</option>`).join("")}</select></div></div><div id="ptsb">${body()}</div></div>`}
function paint(){const b=document.getElementById("ptsb");if(b)b.innerHTML=body();else{const v=document.getElementById("ptsv");if(v)v.outerHTML=view()}}
document.addEventListener("input",e=>{const t=e.target;if(!t||!t.dataset)return;if(t.dataset.pts==="q"){P.q=t.value;paint()}},true);
document.addEventListener("change",e=>{const t=e.target;if(t&&t.dataset&&t.dataset.pts==="f"){P.f=t.value;paint()}},true);
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-pts=reload]");if(!b)return;e.preventDefault();P.items=null;P.err=null;paint();load()},true);
window.XV=window.XV||{};XV.pts=function(){return view()};
})();
