/* ===== Fiches à plusieurs profils (Boyz + Nob, Intercessors + Sergent…) : toutes les barres de caractéristiques visibles d'emblée =====
   Dans la liste d'armée (carte de l'unité) et en mode jeu (carte repliée), on ne voyait que la barre du premier profil.
   On affiche maintenant une barre par profil différent, avec son nom. Les données ne sont pas modifiées : lecture seule. */
(function(){
if(window.__PROF)return;window.__PROF=1;
const K6=["M","E","SV","PV","CD","CO"];
const st=document.createElement("style");st.id="profcss";
st.textContent=`.pfs{margin-top:6px;display:grid;gap:5px}
.pfs .pfn{display:block;font-size:12px;font-weight:700;color:var(--ac,#c9a227);text-transform:capitalize;margin:0 0 2px 2px;overflow-wrap:anywhere}
.pfs .pfg{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:3px}
.pfs .pfg span{display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--bg);border:1px solid var(--bd);border-radius:8px;padding:2px 0;min-width:0;line-height:1.1}
.pfs .pfg i{font-style:normal;font-size:9.5px;color:var(--mu)}.pfs .pfg b{font-size:15px;color:var(--tx)}
.pfs.pfp{margin:4px 0 2px;cursor:pointer}`;
document.head.appendChild(st);
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function profs(p){
 const ms=(p&&p.mdl||[]).filter(m=>m&&m.st&&typeof m.st==="object");if(ms.length<2)return null;
 const seen=new Set(),out=[];
 ms.forEach(m=>{const key=String(m.n||"").toLowerCase().trim()+"|"+K6.map(k=>m.st[k]).join("/");if(seen.has(key))return;seen.add(key);out.push(m)});
 return out.length>=2?out:null}
function bars(list){return`<div class="pfs">${list.map(m=>`<div><b class="pfn">${esc(m.n||"Profil")}</b><div class="pfg">${K6.map(k=>`<span><i>${k}</i><b>${esc(m.st[k]==null||m.st[k]===""?"–":m.st[k])}</b></span>`).join("")}</div></div>`).join("")}</div>`}
function curList(){try{return S.lists.find(l=>l.id===S.cur)}catch(_){return null}}
function pass(){
 const L=curList();if(!L)return;
 /* liste d'armée : carte de l'unité */
 document.querySelectorAll('.card[data-act="view"][data-i]').forEach(c=>{
  if(c.dataset.pf)return;const u=L.units[+c.dataset.i];const l=profs(u);if(!l)return;
  const ch=c.querySelector(":scope > .chips");if(!ch)return;
  c.dataset.pf="1";ch.outerHTML=bars(l)});
 /* mode jeu : carte repliée (une ligne E / SV / PV par profil) */
 document.querySelectorAll('.pu .psx[data-k]').forEach(x=>{
  if(x.dataset.pf)return;const k=x.dataset.k||"";const a=k.split(":");let p=null;
  try{const lst=S.lists.find(l=>l.id===a[1]);if(a[0]==="u")p=lst&&lst.units[+a[2]];else if(a[0]==="l")p=lst&&lst.units[+a[2]]&&lst.units[+a[2]].subs[+a[3]]}catch(_){}
  const l=profs(p);if(!l)return;x.dataset.pf="1";
  /* le premier profil reste dans la ligne existante ; on ajoute les autres juste dessous */
  x.insertAdjacentHTML("afterend",bars(l.slice(1)).replace('class="pfs"','class="pfs pfp" data-act="ptog" data-k="'+esc(k)+'"'))})}
let pend=false;
const mo=new MutationObserver(()=>{if(pend)return;pend=true;Promise.resolve().then(()=>{pend=false;try{pass()}catch(_){}})});
function start(){mo.observe(document.body,{childList:true,subtree:true});pass()}
if(document.body)start();else document.addEventListener("DOMContentLoaded",start);
window.PROFILS={pass,profs};
})();
