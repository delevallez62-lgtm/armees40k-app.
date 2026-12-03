/* ===== Retour : une petite flèche « ← » pour revenir à l'écran précédent, sur chaque fenêtre et chaque écran =====
   1) fenêtres (fiche d'unité, bibliothèque, éditeurs de l'Administratum, sélecteurs…) : la flèche est en haut à gauche de la barre de titre
      et fait la même chose que la croix ✕ (la fenêtre se ferme : on retrouve l'écran dessous, par exemple la liste d'armée) ;
   2) écrans : une flèche dans l'en-tête de l'appli revient à l'écran d'où l'on vient (liste ouverte → Mes listes, etc.).
   Rien n'est supprimé : les croix, les boutons « Retour » existants et la touche retour d'Android continuent de fonctionner. */
(function(){
if(window.__RET)return;window.__RET=1;
const CLOSE='[data-act=close],[data-act=pkx],[data-act=wpx],[data-cx=close],[data-bib=x],[data-bib=popx],[data-trn=close],[data-uni=close],[data-bld=shx],[data-x=c],[data-enc=close],.cx';
const ROOT='.ov,.bib-ov,#hpov,#encov,.cxov';
const HEAD='.mb,.bib-top,.top,.cxpn>.row:first-child';
const st=document.createElement("style");st.id="retcss";
st.textContent=`.bkb{min-width:44px;min-height:44px;padding:0 8px;font-size:22px;line-height:1;border-radius:12px;flex:none;margin-right:8px;font-weight:700}
.bib-top .bkb,.top .bkb{margin-right:10px}
#bkh{display:none;flex:none;min-width:42px;height:42px;margin:0 6px 0 0;padding:0;border:1px solid rgba(255,255,255,.28);border-radius:12px;background:rgba(255,255,255,.12);color:#fff;font:inherit;font-size:24px;line-height:1;cursor:pointer;align-self:center;touch-action:manipulation}
#bkh.on{display:block}#bkh:active{transform:scale(.94)}`;
document.head.appendChild(st);
const isBack=el=>/^\s*(←|⬅|‹)|retour/i.test((el.innerText||el.textContent||"")+" "+(el.getAttribute("aria-label")||""));
function scan(){
 document.querySelectorAll(ROOT).forEach(r=>{
  if(r.closest("#dg")||r.classList.contains("tt-ov")||r.classList.contains("lo-ov"))return;
  const h=r.querySelector(HEAD);if(!h||h.querySelector("[data-bk]"))return;
  const btns=[...h.querySelectorAll("button,[role=button]")];
  if(btns.some(isBack))return;
  const c=h.querySelector(CLOSE)||btns.find(b=>/^\s*✕/.test(b.innerText||""));
  if(!c)return;
  const b=document.createElement("button");b.type="button";b.className="b bkb";b.dataset.bk="1";b.setAttribute("aria-label","Retour");b.title="Retour";b.textContent="←";
  h.insertBefore(b,h.firstChild)})}
/* ----- écrans : historique des écrans visités ----- */
const HIST=[];let last=null;
const TOP=["home"];
const DEEP={units:"lists",dets:"lists",strats:"lists",opti:"lists",dets0:"lists",strats0:"lists"};
const cur=()=>{try{return tab}catch(_){return null}};
function track(){const t=cur();if(t==null)return;if(last!=null&&t!==last){if(HIST[HIST.length-1]!==last)HIST.push(last);while(HIST.length>25)HIST.shift()}last=t}
function overlayOpen(){return[...document.querySelectorAll(ROOT)].some(r=>!r.closest("#dg")&&r.offsetParent!==null||getComputedStyle(r).position==="fixed"&&r.children.length)}
function inner(){/* un écran à étapes qui a déjà son propre bouton de retour */
 const t=cur();if(t==="bld"){return document.querySelector("[data-bld=figback],[data-bld=back]")}return null}
function target(){const t=cur();if(DEEP[t])return DEEP[t];
 for(let i=HIST.length-1;i>=0;i--){if(HIST[i]!==t)return HIST[i]}
 return t&&t!=="home"?"home":null}
function btn(){let b=document.getElementById("bkh");if(!b){const h=document.querySelector("header");if(!h)return null;b=document.createElement("button");b.id="bkh";b.type="button";b.setAttribute("aria-label","Retour à l'écran précédent");b.title="Retour";b.textContent="←";h.insertBefore(b,h.firstChild)}return b}
function sync(){track();const b=btn();if(!b)return;const gm=["play","pst","bat"].includes(cur())||(document.querySelector("header.hpl")!==null);/* mode jeu : barre compacte avec son propre bouton de sortie */
 const show=!gm&&!overlayOpen()&&(!!inner()||!!target());b.classList.toggle("on",show)}
function go(){const t=cur();const i=inner();if(i){i.click();return}
 const to=target();if(!to)return;
 /* retire de l'historique tout ce qui est après la destination */
 const k=HIST.lastIndexOf(to);if(k>=0)HIST.length=k;
 try{tab=to}catch(_){return}
 last=to;try{draw()}catch(_){}
 try{window.scrollTo(0,0)}catch(_){}sync()}
document.addEventListener("click",e=>{const x=e.target.closest&&e.target.closest("[data-bk],#bkh");if(!x)return;
 e.preventDefault();e.stopPropagation();
 if(x.id==="bkh"){go();return}
 const h=x.closest(HEAD),c=h&&(h.querySelector(CLOSE)||[...h.querySelectorAll("button")].find(b=>b!==x&&/^\s*✕/.test(b.innerText||"")));
 if(c)c.click()},true);
let pend=false;
const mo=new MutationObserver(()=>{if(pend)return;pend=true;Promise.resolve().then(()=>{pend=false;try{scan();sync()}catch(_){}})});
function start(){mo.observe(document.body,{childList:true,subtree:true});scan();sync()}
if(document.body)start();else document.addEventListener("DOMContentLoaded",start);
window.RETOUR={scan,sync,go,hist:HIST,target,state:()=>({tab:cur(),hist:HIST.slice(),target:target(),inner:!!inner()})};
})();
