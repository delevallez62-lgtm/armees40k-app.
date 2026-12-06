<script>
/* ===== Version Android : sauvegarde, restauration et mises à jour ===== */
(function(){
const KEYS=["armees40k","armee40k","dz40k"],A=window.Android,UK="a40k_upd_url";
function dump(){const d={};for(const k of KEYS){const v=localStorage.getItem(k);if(v!=null)d[k]=v}return JSON.stringify({app:"armees40k",v:1,date:new Date().toISOString(),data:d})}
function restore(txt){let o;try{o=JSON.parse(txt)}catch(e){alert("Fichier illisible.");return}
 let d=null;if(o&&o.app==="armees40k"&&o.data)d=o.data;else if(o&&Array.isArray(o.lists))d={armees40k:JSON.stringify(o)};
 if(!d){alert("Ce fichier n'est pas une sauvegarde de Mes armées 40k.");return}
 if(!confirm("Remplacer les données de l'application par celles de cette sauvegarde ?"))return;
 try{localStorage.setItem("armees40k_bak",localStorage.getItem("armees40k")||"")}catch(e){}
 for(const k of Object.keys(d))if(KEYS.includes(k))localStorage.setItem(k,typeof d[k]==="string"?d[k]:JSON.stringify(d[k]));
 location.reload()}
function picker(accept,cb){const i=document.createElement("input");i.type="file";i.accept=accept;i.hidden=true;document.body.appendChild(i);
 i.onchange=()=>{const f=i.files&&i.files[0];i.remove();if(!f)return;const r=new FileReader();r.onload=()=>cb(String(r.result));r.readAsText(f)};i.click()}
function dlg(html,on){const ov=document.createElement("div");ov.className="ov ovd";ov.innerHTML='<div class="pn dlgp">'+html+'</div>';
 ov.onclick=e=>{const x=e.target.closest&&e.target.closest("[data-x]");const k=x&&x.dataset.x;if(e.target===ov||k==="c"){ov.remove();return}if(k)on(k,ov)};document.body.appendChild(ov);return ov}
const B=(k,t,p)=>'<button class="b'+(p?' p':'')+'" data-x="'+k+'">'+t+'</button>';
function backup(){dlg('<h2 style="margin-bottom:6px">Sauvegarde</h2><p class="mu">Tes armées sont enregistrées sur ce téléphone. Exporte une sauvegarde pour les garder en sécurité ou les transférer sur un autre appareil.</p><div style="display:grid;gap:8px;margin-top:12px">'+B("e","⬇ Exporter une sauvegarde",1)+B("i","⬆ Importer une sauvegarde")+B("c","Fermer")+'</div>',(k,ov)=>{ov.remove();
  if(k==="e"){const n="armees40k-"+new Date().toISOString().slice(0,10)+".json";if(A&&A.saveFile)A.saveFile(n,dump());else{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([dump()],{type:"application/json"}));a.download=n;a.click()}}
  if(k==="i")picker(".json,application/json,text/plain,*/*",restore)})}
function inf(){try{return JSON.parse(A.info())}catch(e){return{}}}
function quick(silent){if(!A||!A.updateFromUrl){if(!silent)update();return}const url=localStorage.getItem(UK)||inf().url;if(!url){if(!silent)update();return}
 if(silent){window.a40kUpd=(ok,msg)=>{if(!ok)return;const t=document.createElement("div");t.textContent="✨ Nouvelle version installée";t.style.cssText="position:fixed;left:50%;top:70px;transform:translateX(-50%);z-index:80;background:#111;color:#fff;padding:10px 18px;border-radius:20px;font-size:15px";document.body.appendChild(t);
  /* recharge quand l'appli est au repos : pas pendant une saisie ni une fenêtre ouverte */
  let n=0;const go=()=>{const busy=document.querySelector("input:focus,textarea:focus,select:focus,#lckpop,#lchk,#psc,#pspot,.bib-ov,.ov");if(busy&&n++<90){setTimeout(go,4000);return}location.reload()};setTimeout(go,1500)};A.updateFromUrl(url);return}
 let t=document.getElementById("a40kts");if(!t){t=document.createElement("div");t.id="a40kts";t.style.cssText="position:fixed;left:50%;top:70px;transform:translateX(-50%);z-index:80;background:#111;color:#fff;padding:10px 18px;border-radius:20px;font-size:15px;box-shadow:0 6px 20px rgba(0,0,0,.4);max-width:90vw;text-align:center";document.body.appendChild(t)}
 t.textContent="⟳ Recherche de la dernière version…";clearTimeout(t._h);
 window.a40kUpd=(ok,msg)=>{t.textContent=msg;if(ok)setTimeout(()=>location.reload(),900);else t._h=setTimeout(()=>t.remove(),3500)};A.updateFromUrl(url)}
function update(){if(!A||!A.info){alert("Mise à jour disponible uniquement dans l'application Android.");return}
 const I=inf(),url=localStorage.getItem(UK)||I.url||"";
 const ov=dlg('<h2 style="margin-bottom:6px">Mise à jour</h2><p class="mu">Version utilisée : <b>'+(I.custom?"mise à jour du "+I.date:"version d'origine de l'application")+'</b>. Tes armées et tes réglages sont conservés.</p><div style="display:grid;gap:8px;margin-top:12px">'
  +B("u","⟳ Rechercher la dernière version",1)+'<p class="mu" id="ust" style="margin:0;text-align:center"></p>'+B("f","📄 Mettre à jour depuis un fichier")+(I.custom?B("r","↺ Revenir à la version d'origine"):"")
  +'<details><summary class="mu">Adresse de mise à jour</summary><input id="uurl" style="width:100%;margin-top:6px" placeholder="https://…/index.html" value="'+String(url).replace(/"/g,"&quot;")+'"></details>'+B("c","Fermer")+'</div>',(k)=>{
  const st=ov.querySelector("#ust"),u=ov.querySelector("#uurl").value.trim();
  if(k==="u"){if(!/^https:\/\//.test(u)){st.textContent="Indique d'abord l'adresse de mise à jour (https://…).";ov.querySelector("details").open=true;return}
   localStorage.setItem(UK,u);st.textContent="Téléchargement…";window.a40kUpd=(ok,msg)=>{st.textContent=msg;if(ok)setTimeout(()=>location.reload(),900)};A.updateFromUrl(u)}
  if(k==="f")picker(".html,.htm,text/html,*/*",t=>{const r=A.installHtml(t);if(r==="same"){alert("Cette version est déjà installée.");return}if(r==="ok"){alert("Mise à jour installée !");location.reload()}else alert(r)});
  if(k==="r"&&confirm("Revenir à la version d'origine de l'application ? (tes données sont conservées)")){A.resetBuiltIn();location.reload()}})}
const sy=document.getElementById("sy");
if(sy){sy.textContent="💾";sy.title="Sauvegarde";sy.style.opacity=".9";sy.onclick=backup;
 const up=document.createElement("span");up.textContent="⟳";up.title="Mise à jour";up.setAttribute("role","button");up.id="a40kup";
 up.style.cssText="font-size:15px;font-weight:700;margin-left:6px;cursor:pointer;vertical-align:middle;padding:2px 6px;background:rgba(255,255,255,.18);border-radius:10px";
 up.onclick=()=>quick(false);let lp;up.addEventListener("touchstart",()=>{lp=setTimeout(()=>{lp=null;update()},650)},{passive:true});up.addEventListener("touchend",e=>{if(lp){clearTimeout(lp)}else e.preventDefault()});up.oncontextmenu=e=>{e.preventDefault();update()};sy.after(up)}
window.a40kBackup=backup;
/* Mise à jour automatique : au lancement et à chaque retour dans l'appli (au plus toutes les 20 minutes), sans appui sur ⟳. */
(function(){if(!A||!A.updateFromUrl)return;const AK="a40k_auto_chk";const chk=()=>{try{if(navigator.onLine===false)return;const last=+localStorage.getItem(AK)||0;if(Date.now()-last<20*60*1000)return;localStorage.setItem(AK,String(Date.now()));quick(true)}catch(e){}};
 setTimeout(chk,3500);document.addEventListener("visibilitychange",()=>{if(!document.hidden)setTimeout(chk,1500)});window.addEventListener("online",()=>setTimeout(chk,1500))})();
window.a40kUpdate=update;
})();
/* Photos fournies avec l'application : importées une seule fois (sans écraser tes propres photos). */
(async function(){try{const FL="a40k_photos_v1";if(localStorage.getItem(FL))return;
 const r=await fetch("/photos-init.json");if(!r.ok)return;const o=await r.json(),ph=o&&o.photos;if(!ph)return;
 let t=0;while((typeof S==="undefined"||typeof IDBON==="undefined"||!IDBON)&&t<60){await new Promise(x=>setTimeout(x,250));t++}
 if(typeof S==="undefined")return;S.mimg=S.mimg&&typeof S.mimg==="object"?S.mimg:{};let n=0;
 Object.keys(ph).forEach(k=>{if(typeof ph[k]==="string"&&ph[k].indexOf("data:image")===0&&S.mimg[k]===undefined){S.mimg[k]=ph[k];n++}});
 try{save()}catch(e){}try{draw()}catch(e){}localStorage.setItem(FL,"1");
 if(n){const d=document.createElement("div");d.textContent="🖼 "+n+" photos enregistrées sur ce téléphone";d.style.cssText="position:fixed;left:50%;top:70px;transform:translateX(-50%);z-index:80;background:#111;color:#fff;padding:10px 18px;border-radius:20px;font-size:15px";document.body.appendChild(d);setTimeout(()=>d.remove(),3500)}
}catch(e){}})();
/* Téléchargements (exports de photos, etc.) : enregistrés sur le téléphone via l'application. */
(function(){const A=window.Android;if(!A||!A.saveFile)return;const oc=HTMLAnchorElement.prototype.click;
 HTMLAnchorElement.prototype.click=function(){const a=this;if(a.download&&/^blob:/.test(a.href||"")){fetch(a.href).then(r=>r.text()).then(t=>A.saveFile(a.download,t)).catch(()=>oc.call(a));return}return oc.call(a)}})();


/* ===== HAMMER UI REFRESH — couche visuelle uniquement, aucune logique modifiée ===== */
(function(){
  if(document.getElementById("hammer-visual-refresh")) return;
  const style=document.createElement("style");
  style.id="hammer-visual-refresh";
  style.textContent=String.raw`
:root{
 --bg:#08120f!important;--card:#111e1b!important;--tx:#edf2ed!important;
 --mu:#a1b0a8!important;--ac:#d7ad58!important;--ac2:#173d35!important;
 --bd:#344a43!important;--sh:0 8px 26px rgba(0,0,0,.32)!important;
 --felt:linear-gradient(135deg,#10251f,#07110f)!important;
 --tok:#1b3029!important;--rs:14px!important;color-scheme:dark;
}
html,body{background:#07110f!important;color:var(--tx)!important}
body{background-image:radial-gradient(ellipse at 50% -20%,rgba(38,91,75,.28),transparent 58%),linear-gradient(180deg,#091512,#07100e 70%,#091714)!important;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif!important;line-height:1.52}
header{background:linear-gradient(110deg,#102a24 0%,#091713 58%,#142b25 100%)!important;border-bottom:1px solid rgba(215,173,88,.58)!important;box-shadow:0 5px 22px rgba(0,0,0,.38)!important}
header h1{font-weight:850!important;letter-spacing:.035em!important;text-shadow:0 2px 10px rgba(0,0,0,.5)}
header h1 small{color:#d7c18e!important}
nav{gap:7px!important;padding:3px 0 5px!important;scrollbar-width:thin}
nav button{background:rgba(255,255,255,.055)!important;border:1px solid rgba(185,205,194,.17)!important;border-radius:12px!important;color:#dce7df!important;padding:8px 14px!important;min-height:42px;font-weight:650!important;transition:background .18s,border-color .18s,transform .18s}
nav button.on{background:linear-gradient(145deg,#f3d58c,#c49339)!important;color:#211805!important;border-color:#f1d58f!important;box-shadow:0 0 0 1px rgba(255,226,160,.25),0 0 18px rgba(215,173,88,.25)!important}
main{max-width:1380px!important;padding:18px 18px 100px!important}
main.gm{padding:10px 12px 100px!important}
.card,.pu,.pg,.bzcard,.encr,.ps,.bx{background:linear-gradient(155deg,rgba(23,39,34,.98),rgba(14,26,23,.98))!important;border-color:#344b43!important;box-shadow:0 5px 18px rgba(0,0,0,.23)!important;color:var(--tx)!important}
.card{border-radius:15px!important}
h2,h3,h4{color:#f0e5c7!important}
h4,.sech{color:#e1bd70!important}
.mu,.ml,.gph,.encn{color:#a1b0a8!important}
.b,.fc,.tc,.encbt,.encfil button,.encchip{background:#152720!important;color:#e8eee9!important;border-color:#3a5148!important;border-radius:10px!important;transition:background .16s,border-color .16s,transform .12s}
.b.p,.tc.on,.fc.on,.encbt.p{background:linear-gradient(145deg,#d9b866,#a87b2c)!important;color:#201704!important;border-color:#edcf83!important;font-weight:750!important}
.b:active,.tc:active,.fc:active{transform:translateY(1px)}
input,textarea,select{background:#091612!important;color:#edf2ed!important;border:1px solid #40584e!important;border-radius:10px!important}
input:focus,textarea:focus,select:focus{outline:2px solid rgba(215,173,88,.62)!important;outline-offset:1px}
table th{color:#e5c77f!important;background:#172820!important}
td,th{border-color:rgba(167,190,177,.18)!important}
.sx{background:linear-gradient(155deg,#1a3028,#0d1b16)!important;border-color:#40584b!important}
.sx b,.an,.led{color:#e2bf70!important}
.sech{background:linear-gradient(90deg,#203b30,#15271f)!important;border:1px solid rgba(215,173,88,.34)!important;border-left:4px solid #d7ad58!important;border-radius:9px!important;color:#e5c77f!important}
.tile{border:1px solid #496157!important;border-radius:14px!important;background-color:#10231d!important;box-shadow:0 7px 18px rgba(0,0,0,.35)!important;transition:transform .16s,border-color .16s,box-shadow .16s!important}
.tile:active{transform:scale(.985)}
.tile.sel{outline:2px solid #e5bf68!important;outline-offset:1px!important;box-shadow:0 0 0 2px rgba(215,173,88,.22),0 0 22px rgba(215,173,88,.24)!important}
.tile.sel::after{background:linear-gradient(180deg,transparent,rgba(215,173,88,.12))!important}
.ti{object-fit:cover!important}
.tn{background:linear-gradient(transparent,rgba(2,8,6,.94))!important;color:#fff!important;font-size:12px!important;font-weight:700!important;padding:22px 7px 8px!important;text-shadow:0 1px 5px #000}
.img,.pw,.frs{background:#142720!important;border:1px solid rgba(215,173,88,.18)!important}
.img>img,.pw img,.frs img{object-fit:contain!important}
.pu,.pg{border-radius:14px!important}
.pu[open],.pu.open{border-color:#b9954e!important;box-shadow:0 8px 24px rgba(0,0,0,.38),0 0 0 1px rgba(215,173,88,.15)!important}
.pu>summary,.pg>summary{color:#edf2ed!important}
.pu>summary::after,.pg>summary::after{color:#d7ad58!important}
.pr{background:#0b1813!important;border:1px solid #30483d!important}
.pr>summary{color:#dfbd75!important}
.fh{background:linear-gradient(110deg,#173b32,#0b1713 78%)!important;border:1px solid rgba(215,173,88,.38)!important;box-shadow:0 8px 26px rgba(0,0,0,.3)!important}
.fh h2{text-shadow:0 3px 14px #000!important}
#bar{background:rgba(9,20,16,.97)!important;border-top:1px solid rgba(215,173,88,.42)!important;box-shadow:0 -8px 24px rgba(0,0,0,.4)!important;backdrop-filter:blur(12px)}
#bar button{color:#9eafa5!important;font-size:11px!important;min-height:54px!important}
#bar button.on{color:#e7c77b!important}
#bar button i{font-size:22px!important}
#fab{background:linear-gradient(145deg,#e1bf72,#a87b2c)!important;color:#211805!important;box-shadow:0 6px 20px rgba(0,0,0,.4),0 0 16px rgba(215,173,88,.2)!important}
.ov{background:rgba(1,8,6,.78)!important;backdrop-filter:blur(8px)!important}
.pn{background:linear-gradient(155deg,#172720,#0b1712)!important;border:1px solid #52685d!important;color:#edf2ed!important;box-shadow:0 24px 70px rgba(0,0,0,.65)!important;border-radius:18px!important}
.mb{background:#111e19!important;border-bottom-color:#3c5147!important}
.sv{background:#101d17!important;border-top-color:#3c5147!important}
#dzp{background:#101e18!important;border-color:#53675d!important;color:#edf2ed!important}
.dzcard,.dzt,.dzf6{background-color:#172820!important}
.dzb{background:#172820!important;color:#edf2ed!important;border-color:#40584e!important}
.dzb.pr,.dzb.go,.dzb.sel{background:linear-gradient(145deg,#d9b866,#a87b2c)!important;color:#201704!important;border-color:#edcf83!important}
#dzf{background:#d7ad58!important;color:#201704!important}
#ts{background:#172820!important;border:1px solid #d7ad58!important;color:#fff!important}
.encbh{background:linear-gradient(110deg,#183a30,#0c1713)!important;border-bottom-color:#d7ad58!important}
.encfil button.on{background:linear-gradient(145deg,#f3d58c,#c49339)!important;color:#211805!important;border-color:#f1d58f!important}
.encst.o{color:#e4c47d!important}
:focus-visible{outline:2px solid #e4c47d!important;outline-offset:3px!important}
@media(min-width:900px){main{padding-left:26px!important;padding-right:26px!important}.grid{gap:16px!important}.card{padding:16px!important}}
@media(max-width:700px){main{padding:12px 10px 100px!important}.card{border-radius:13px!important}.pn{border-radius:0!important}.tile{border-radius:12px!important}}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;animation-duration:.01ms!important;transition-duration:.01ms!important}}
`;
  document.head.appendChild(style);
  document.documentElement.setAttribute("data-hammer-visual","v1");
})();

</script>
