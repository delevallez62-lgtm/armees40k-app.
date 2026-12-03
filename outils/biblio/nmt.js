/* ===== Traducteur neuronal LOCAL anglais → français (facultatif, hors ligne) =====
   Moteur : Bergamot (bergamot-translator 0.4.9, MPL-2.0) dans un Worker. Modèle : Mozilla Translations en→fr « base-memory » (MPL-2.0).
   Les fichiers sont téléchargés UNE fois (reprise possible, SHA-256 contrôlé), gardés dans IndexedDB « hammer-nmt », puis plus rien ne sort de l'appareil.
   Ce moteur ne REMPLACE rien : il propose une traduction (jamais appliquée seule) après protection du glossaire et contrôle du sens.
   L'utilisateur valide, modifie ou refuse. Les noms (unités, armes…) ne passent pas par le moteur. */
const NMTF=/*__NMTF__*/[];
const NM={bad:{},base:"https://raw.githubusercontent.com/delevallez62-lgtm/armees40k-app./main/data/nmt/",eng:null,engP:null,prog:null,ab:null,err:"",sel:{},ver:"Mozilla Translations en→fr (base-memory) + bergamot-translator 0.4.9"};
const NMHOST="app.armees40k.local";
/* Application Android : le modèle est embarqué dans l'APK (fichiers servis localement, sans Internet) */
const nmLocal=()=>{try{return !NM.remote&&(location.host===NMHOST||!!window.NMT_LOCAL)}catch(_){return false}};
const NMB=()=>(window.NMT_BASE||(nmLocal()?"https://"+NMHOST+"/nmt/":NM.base));
/* ----- stockage local (IndexedDB) ----- */
let NMDB=null;
const nmIdb=()=>NMDB||(NMDB=new Promise((ok,ko)=>{try{const r=indexedDB.open("hammer-nmt",1);r.onupgradeneeded=()=>{const d=r.result;["f","p"].forEach(n=>d.createObjectStore(n))};r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)}catch(e){ko(e)}}));
const nmTx=async(st,mode,fn)=>{const d=await nmIdb();return new Promise((ok,ko)=>{const t=d.transaction(st,mode);let out;try{out=fn(t)}catch(e){ko(e);return}t.oncomplete=()=>ok(out&&out.result!==undefined?out.result:out);t.onerror=()=>ko(t.error);t.onabort=()=>ko(t.error)})};
const nmGet=async(st,k)=>{const d=await nmIdb();return new Promise((ok,ko)=>{const r=d.transaction(st).objectStore(st).get(k);r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)})};
const nmPut=(st,k,v)=>nmTx(st,"readwrite",t=>{t.objectStore(st).put(v,k)});
const nmDel=(st,k)=>nmTx(st,"readwrite",t=>{t.objectStore(st).delete(k)});
const nmKeys=async st=>{const d=await nmIdb();return new Promise((ok,ko)=>{const r=d.transaction(st).objectStore(st).getAllKeys();r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)})};
const nmHex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");
const nmSha=async buf=>nmHex(await crypto.subtle.digest("SHA-256",buf));
const nmMB=n=>(n/1048576).toFixed(n>=10485760?0:1).replace(".",",")+" Mo";
/* ----- état du modèle ----- */
async function nmStatus(){const out={files:[],bytes:0,total:NMTF.reduce((a,f)=>a+f.size,0),state:"absent",err:NM.err,busy:!!NM.ab};
 try{const ks=await nmKeys("f"),ps=await nmKeys("p");let n=0;for(const f of NMTF){const r=ks.includes(f.k)?await nmGet("f",f.k):null,ok=!!(r&&r.size===f.size&&r.sha===f.sha)&&!NM.bad[f.k];if(ok)n++;
   const part=ps.filter(k=>String(k).startsWith(f.k+"|")).length;out.files.push({k:f.k,size:f.size,ok,part:ok?0:part,grp:f.grp});if(ok)out.bytes+=f.size}
  out.state=n===NMTF.length&&NMTF.length?"installed":NM.ab?"download":(n||out.files.some(f=>f.part))?"partial":"absent"}catch(e){out.state="error";out.err=String(e&&e.message||e)}
 if(NM.err&&out.state!=="installed")out.state="error";return out}
/* téléchargement reprenable : morceaux de 2 Mo (Range), gardés tant que le fichier n'est pas complet et vérifié */
async function nmFetchFile(f,onB,sig){const url=NMB()+f.path,CH=2097152,have=(await nmKeys("p")).filter(k=>String(k).startsWith(f.k+"|")).map(k=>+String(k).split("|")[1]).sort((a,b)=>a-b);
 let i=0;while(have.includes(i))i++;let done=i*CH;const parts=[];for(let j=0;j<i;j++)parts.push(await nmGet("p",f.k+"|"+j));if(done)onB(done);
 const total=f.size;
 while(done<total){const a=done,b=Math.min(total,done+CH)-1;let r;for(let t=0;;t++){try{r=await fetch(url,{headers:{Range:"bytes="+a+"-"+b},signal:sig,credentials:"omit",cache:"no-store"});break}catch(e){if(e&&e.name==="AbortError"||t>=3)throw e;await new Promise(z=>setTimeout(z,700*(t+1)))}}
  
  if(r.status!==206&&r.status!==200)throw new Error("Téléchargement refusé ("+r.status+") pour « "+f.k+" »");
  let buf=await r.arrayBuffer();
  if(r.status===200){if(buf.byteLength!==total)throw new Error("Taille inattendue pour « "+f.k+" »");/* le serveur n'accepte pas les morceaux : fichier entier */buf=buf.slice(a,b+1)}
  if(buf.byteLength!==b-a+1)throw new Error("Morceau incomplet pour « "+f.k+" »");
  await nmPut("p",f.k+"|"+i,buf);parts.push(buf);i++;done+=buf.byteLength;onB(done)}
 const all=new Uint8Array(total);let o=0;parts.forEach(p=>{all.set(new Uint8Array(p),o);o+=p.byteLength});
 const sha=await nmSha(all.buffer);
 if(sha!==f.sha){for(let j=0;j<i;j++)await nmDel("p",f.k+"|"+j);throw new Error("Contrôle d'intégrité refusé pour « "+f.k+" » (fichier altéré ou incomplet) : il a été jeté, relance le téléchargement.")}
 await nmPut("f",f.k,{buf:all.buffer,size:total,sha,at:Date.now(),v:NM.ver});delete NM.bad[f.k];for(let j=0;j<i;j++)await nmDel("p",f.k+"|"+j)}
async function nmInstall(onProg,_retry){if(NM.ab)return{err:"Téléchargement déjà en cours."};NM.ab=new AbortController();NM.err="";const st=await nmStatus();let base=0;const pend=NMTF.filter(f=>!(st.files.find(x=>x.k===f.k)||{}).ok),tot=pend.reduce((a,f)=>a+f.size,0);
 try{for(const f of pend){await nmFetchFile(f,d=>{NM.prog={done:base+d,total:tot,file:f.k};onProg&&onProg(NM.prog)},NM.ab.signal);base+=f.size}NM.prog=null;NM.eng=null;NM.engP=null;return{ok:true}}
 catch(e){NM.err=e&&e.name==="AbortError"?"":String(e&&e.message||e);
  if(!_retry&&nmLocal()&&!window.NMT_BASE&&/\((404|0)\)/.test(NM.err)){NM.ab=null;NM.remote=true;return nmInstall(onProg,true)}/* ancienne appli sans modèle embarqué : on le télécharge sur GitHub */
  return{err:NM.err,aborted:!!(e&&e.name==="AbortError")}}
 finally{NM.ab=null}}
const nmPause=()=>{try{NM.ab&&NM.ab.abort()}catch(_){}};
async function nmVerify(){const out=[];for(const f of NMTF){const r=await nmGet("f",f.k).catch(()=>null);if(!r){out.push({k:f.k,ok:false,why:"absent"});continue}const sha=await nmSha(r.buf),ok=sha===f.sha&&r.buf.byteLength===f.size;if(ok)delete NM.bad[f.k];else NM.bad[f.k]=1;out.push({k:f.k,ok,why:ok?"":"empreinte différente"})}return out}
async function nmRemove(){nmPause();NM.eng=null;NM.engP=null;try{const w=NM.worker;w&&w.terminate&&w.terminate()}catch(_){}
 for(const k of await nmKeys("f"))await nmDel("f",k);for(const k of await nmKeys("p"))await nmDel("p",k);NM.err="";return true}
/* ----- moteur : Worker créé depuis des Blob (aucun fichier distant au moment de traduire) ----- */
const nmBlob=(buf,type)=>URL.createObjectURL(new Blob([buf],{type}));
async function nmEngine(){if(Object.keys(NM.bad).length){const k=Object.keys(NM.bad)[0];throw new Error("Modèle altéré (« "+k+" » ne correspond plus à son empreinte) : supprime-le puis réinstalle-le.")}if(NM.eng)return NM.eng;if(NM.engP)return NM.engP;
 NM.engP=(async()=>{const g={};for(const f of NMTF){const r=await nmGet("f",f.k);if(!r||r.sha!==f.sha||NM.bad[f.k])throw new Error("Modèle absent ou incomplet : installe-le d'abord.");const h=await nmSha(r.buf);if(h!==f.sha||r.buf.byteLength!==f.size){NM.bad[f.k]=1;NM.eng=null;throw new Error("Modèle altéré (« "+f.k+" » ne correspond plus à son empreinte) : supprime-le puis réinstalle-le.")}g[f.k]=r.buf}
  const dec=b=>new TextDecoder().decode(b),wasm=nmBlob(g["bergamot-translator-worker.wasm"],"application/wasm"),glue=nmBlob(g["bergamot-translator-worker.js"],"text/javascript");
  let wk=dec(g["translator-worker.js"]);
  if(!wk.includes("new URL('./bergamot-translator-worker.wasm', self.location)")||!wk.includes("self.importScripts('bergamot-translator-worker.js')"))throw new Error("Moteur inattendu (version différente du moteur épinglé).");
  wk=wk.replace("new URL('./bergamot-translator-worker.wasm', self.location)",JSON.stringify(wasm)).replace("self.importScripts('bergamot-translator-worker.js')","self.importScripts("+JSON.stringify(glue)+")");
  const workerUrl=nmBlob(new TextEncoder().encode(wk),"text/javascript");let tj=dec(g["translator.js"]);const W0="new Worker(new URL('./worker/translator-worker.js', import.meta.url))";if(!tj.includes(W0))throw new Error("Moteur inattendu (version différente du moteur épinglé).");tj=tj.replace(W0,"new Worker("+JSON.stringify(workerUrl)+")");const tjs=nmBlob(new TextEncoder().encode(tj),"text/javascript");
  const md={};for(const k of["model","lex","vocab"]){const f=NMTF.find(x=>x.k===k);md[k]={name:nmBlob(g[k],"application/octet-stream"),size:f.size,expectedSha256Hash:f.sha}}
  const reg=nmBlob(new TextEncoder().encode(JSON.stringify({enfr:md})),"application/json");
  const M=await import(/* @vite-ignore */tjs);const T=new M.LatencyOptimisedTranslator({registryUrl:reg,workerUrl,downloadTimeout:0});NM.eng=T;return T})();
 try{return await NM.engP}catch(e){NM.engP=null;throw e}}
const nmRaw=async txt=>{const T=await nmEngine(),r=await T.translate({from:"en",to:"fr",text:txt,html:false});return String(r.target.text||"")};
/* ----- glossaire protégé (règles officielles françaises ; usage confirmé sur les phrases déjà validées de la bibliothèque) ----- */
const NMG=[ /* [anglais (regex, insensible à la casse), français, source] */
 [/\bre-?rolls?\b/gi,"relancer","règles FR : relancer"],[/\bre-?rolled\b/gi,"relancé","règles FR"],
 [/\bhit rolls\b/gi,"jets de touche","glossaire officiel"],[/\bhit roll\b/gi,"jet de touche","glossaire officiel"],
 [/\bwound rolls\b/gi,"jets de blessure","glossaire officiel"],[/\bwound roll\b/gi,"jet de blessure","glossaire officiel"],
 [/\bmortal wounds\b/gi,"blessures mortelles","glossaire officiel"],[/\bmortal wound\b/gi,"blessure mortelle","glossaire officiel"],
 [/\binvulnerable saves\b/gi,"sauvegardes invulnérables","glossaire officiel"],[/\binvulnerable save\b/gi,"sauvegarde invulnérable","glossaire officiel"],
 [/\bshooting phase\b/gi,"phase de Tir","glossaire officiel"],[/\bfight phase\b/gi,"phase de Combat","glossaire officiel"],[/\bcommand phase\b/gi,"phase de Commandement","glossaire officiel"],
 [/\bmovement phase\b/gi,"phase de Mouvement","glossaire officiel"],[/\bcharge phase\b/gi,"phase de Charge","glossaire officiel"],
 [/\bbattle-shocked\b/gi,"Ébranlé","glossaire officiel"],[/\bengagement range\b/gi,"portée d'engagement","glossaire officiel"],
 [/\bfeel no pain\b/gi,"Insensible à la douleur","glossaire officiel"],[/\bdeep strike\b/gi,"Frappe en profondeur","glossaire officiel"],
 [/\blethal hits\b/gi,"Touches fatales","glossaire officiel"],[/\bsustained hits\b/gi,"Touches soutenues","glossaire officiel"],[/\bdevastating wounds\b/gi,"Blessures dévastatrices","glossaire officiel"],
 [/\bstratagems\b/gi,"stratagèmes","glossaire officiel"],[/\bstratagem\b/gi,"stratagème","glossaire officiel"],
 [/\bstarting strength\b/gi,"effectif initial","glossaire officiel"],[/\bobjective markers\b/gi,"marqueurs d'objectif","règles FR"],[/\bobjective marker\b/gi,"marqueur d'objectif","règles FR"]];
const NMKW={INFANTRY:"INFANTERIE",VEHICLE:"VÉHICULE",MONSTER:"MONSTRE",CHARACTER:"PERSONNAGE",BATTLELINE:"LIGNE",WALKER:"MARCHEUR",TITANIC:"TITANESQUE",FORTIFICATION:"FORTIFICATION",PSYKER:"PSYKER",FLY:"VOL",TRANSPORT:"TRANSPORT",MOUNTED:"MONTÉ"};
/* noms propres connus (unités, factions, aptitudes, stratagèmes…) : ils restent tels quels */
let NMN=null;const nmNames=()=>{if(NMN)return NMN;const s=new Set();try{D.units.forEach(u=>{s.add(nk(u.n));(u.f||[]).forEach(f=>s.add(nk(f)))});(D.dets||[]).forEach(x=>s.add(nk(x.n)))}catch(_){}s.delete("");return NMN=s};
const nmTok=i=>"XQ"+i+"X";
function nmProtect(sent){const map={};let n=0,t=sent;const put=(fr,src)=>{const k=nmTok(++n);map[k]={fr,src};return k};
 NMG.forEach(([rx,fr,src])=>{t=t.replace(rx,m=>{let f=fr;if(/^[A-ZÉ]/.test(m)&&/^[a-zé]/.test(f))f=f[0].toUpperCase()+f.slice(1);return put(f,src)})});
 /* mots-clés en majuscules : équivalent officiel s'il existe, sinon inchangés */
 t=t.replace(/\b[A-Z][A-Z'’\-]{2,}(?:\s+[A-Z][A-Z'’\-]{2,})*\b/g,m=>{const f=m.split(/\s+/).map(w=>NMKW[w]||w).join(" ");return put(f,"mot-clé")});
 /* noms propres connus (suite de mots à majuscule trouvée dans les fiches de la bibliothèque) */
 const names=nmNames();if(names.size)t=t.replace(/\b[A-Z][a-zA-Z'’\-]+(?:\s+[A-Z][a-zA-Z'’\-]+){0,4}\b/g,m=>{const w=m.split(/\s+/);for(let len=w.length;len>=1;len--){const c=w.slice(0,len).join(" ");if(names.has(nk(c))&&nk(c).length>3&&(len>1||c.length>=8)&&!/^XQ\d+X$/.test(c)){return put(c,"nom connu")+(len<w.length?" "+w.slice(len).join(" "):"")}}return m});
 return{t,map}}
function nmRestore(out,map){let t=out,lost=[];for(const k of Object.keys(map)){const rx=new RegExp("\\b"+k+"\\b","gi");if(rx.test(t)){t=t.replace(rx,()=>map[k].fr)}else lost.push(map[k].fr)}return{t,lost}}
/* ----- contrôles de sens (critères vérifiables, indépendants du modèle) ----- */
const NMW={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10},NMF={un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10};
const nmNums=(t,fr)=>{const o=[];String(t).replace(/(\d+(?:[.,]\d+)?)(\s*(?:\+|"|%|”|″))?|\b\d*D\d+\b/gi,(m,a,b)=>{o.push(String(m).toUpperCase().replace(/\s+/g,"").replace(",","."));return m});const W=fr?NMF:NMW;String(t).toLowerCase().replace(/[a-zàâçéèêëîïôùûü]+/g,w=>{const v=W[w];if(v&&v>1)o.push(String(v));return w});return o.sort()};
const nmNeg=(t,fr)=>{const s=fr?nmA(t):String(t).toLowerCase().replace(/’/g,"'");return fr?(s.match(/\b(ne|n')\s*[a-z' -]{0,25}\b(pas|plus|jamais|aucun|aucune|rien)\b|\baucun(e)?s?\b|\bsans\b|\bnon\b|\bpas\b/g)||[]).length:(s.match(/\b(not|no|never|cannot|can't|cant|without|n't|neither|nor)\b/g)||[]).length};
const NMR=[ /* [clé, anglais, français attendu (appliqué au texte français SANS accents), message, gravité] */
 ["each",/\beach\b/i,/\b(chaque|chacun|chacune|tout|toute|tous|toutes)\b/,"« each » (chaque)","bad"],
 ["every",/\bfor every\b/i,/\b(par tranche|pour chaque|tous les|toutes les|chaque|pour tout|par groupe)\b/,"« for every » (par tranche de…)","bad"],
 ["upto",/\bup to\b/i,/\b(jusqu'?a|au plus|maximum|au maximum)\b/,"« up to » (jusqu'à)","bad"],
 ["atleast",/\bat least\b/i,/\b(au moins|minimum|au minimum|a partir de)\b/,"« at least » (au moins)","bad"],
 ["atmost",/\bat most\b/i,/\b(au plus|maximum|au maximum|pas plus)\b/,"« at most » (au plus)","bad"],
 ["can",/\b(can|may)\b/i,/\b(peu(t|vent|x)|pouvez|pouvoir|possible|autoris[a-z]*|permis|choisir|choisit|choisissez|puisse[a-z]*)\b/,"« can / may » (permission : peut)","bad"],
 ["must",/\b(must|has to|have to|is required)\b/i,/\b(doi(t|vent)|devez|devoir|oblige[a-z]*|dois|devra|devront)\b/,"« must » (obligation : doit)","bad"],
 ["instead",/\binstead( of)?\b/i,/\b(au lieu|a la place|plutot|remplac[a-z]*)\b/,"« instead of » (à la place de)","bad"],
 ["addition",/\bin addition to\b|\bas well as\b/i,/\b(en plus|egalement|ainsi que|en outre|et aussi)\b/,"« in addition to » (en plus de)","bad"],
 ["once",/\bonce per (turn|battle|phase|round|game)\b/i,/\bune fois (par|durant|pendant|au cours|a chaque|en)\b|\b(par tour|par bataille|par phase|par partie)\b/,"« once per … » (une fois par …)","bad"],
 ["wholly",/\bwholly within\b/i,/\b(entierement|completement|tout entier|toute entiere)\b/,"« wholly within » (entièrement à …)","bad"],
 ["within",/\bwithin\b/i,/\b(ou moins|a moins de|dans un rayon|a portee|dans les|a \d+|dans)\b|\d+["”″]/,"« within » (à … ou moins)","warn"],
 ["before",/\bbefore\b/i,/\bavant\b/,"« before » (avant)","bad"],
 ["after",/\bafter\b/i,/\bapres\b/,"« after » (après)","bad"],
 ["unless",/\bunless\b/i,/\b(sauf|a moins que|a moins qu'|sinon|excepte|si ce n'est)\b/,"« unless » (sauf si)","bad"],
 ["only",/\bonly\b/i,/\b(seul|seulement|uniquement|que|exclusivement|seule|seuls|seules)\b/,"« only » (seulement)","warn"],
 ["all",/\ball\b/i,/\b(tou(t|s|te|tes)|l'ensemble)\b/,"« all » (tous)","warn"]];
const nmA=t=>String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/’/g,"'");
const NMFIX=[[/\b(re-?rouler?|re-?rouler|reroulez|rouleau|roulez)\b/i,"« rouler / rouleau » mal traduit : le glossaire dit « relancer »"],[/\b(lancer de (hit|wound)|rouleau (hit|wound)|jet de (hit|wound))\b/i,"« Hit / Wound roll » : le glossaire dit « jet de touche / de blessure »"],[/\bblessures? (mortelle|mortelles)? ?(?:de)? ?D\d/i,""]];
const NMEN=/\b(the|of|and|this|that|unit|units|each|model|models|within|from|with|your|their|can|must|not|until|end|phase|when|if|than|more|less|any|other|one|two|is|are|has|have|its|an)\b/gi;
function nmChecks(en,fr,ctx){const A=[],ok=[];const add=(lv,msg)=>A.push({lv,msg});const E0=stripMd(en),F0=String(fr||"");
 /* 1. nombres et valeurs */
 const a=nmNums(E0,false),b=nmNums(F0,true);
 if(JSON.stringify(a)!==JSON.stringify(b)){const ca=a.slice(),mi=[];b.forEach(x=>{const i=ca.indexOf(x);if(i>=0)ca.splice(i,1);else mi.push(x)});add("bad","Nombres ou valeurs différents : l'anglais contient "+(a.join(" ")||"aucun")+", la traduction "+(b.join(" ")||"aucun")+".")}
 else ok.push("Quantités, valeurs, portées et jets : conformes ("+(a.length?a.join(" "):"aucun nombre")+").");
 /* 2. négations */
 const na=nmNeg(E0,false),nb=nmNeg(F0,true),FA=nmA(F0);
 if(na&&!nb)add("bad","Négation perdue : le texte anglais contient une négation (not / no / cannot / without…), pas la traduction.");
 else if(!na&&nb)add("warn","La traduction contient une négation absente du texte anglais.");
 else ok.push(na?"Négations : conservées.":"Aucune négation dans le texte.");
 /* 3. mots sensibles (obligation, permission, quantités, conditions) */
 const sens=[];NMR.forEach(([k,re,fre,lbl,lv])=>{if(re.test(E0)&&!fre.test(FA))sens.push([lbl,lv])});
 sens.forEach(([m,lv])=>add(lv,"Mot sensible sans équivalent repéré : "+m+"."));
 /* « once per X » : la période doit être la même (tour ≠ bataille) */
 {const m=E0.match(/\bonce per (turn|battle|phase|round|game)\b/i);if(m){const P={turn:/\bpar tour\b|\bchaque tour\b/,battle:/\b(par|de la|durant la|pendant la|au cours de la) (bataille|partie)\b|\bpar bataille\b/,phase:/\bpar phase\b|\bchaque phase\b/,round:/\bpar round\b|\bpar tour de bataille\b|\bchaque round\b/,game:/\bpar partie\b|\bpar bataille\b/}[m[1].toLowerCase()];if(P&&!P.test(FA)&&!sens.some(x=>/once/.test(x[0])))add("bad","« once per "+m[1].toLowerCase()+" » : la période (par "+({turn:"tour",battle:"bataille",phase:"phase",round:"round",game:"partie"})[m[1].toLowerCase()]+") n'est pas conservée.")}}
 /* contradiction permission/obligation */
 if(/\b(can|may)\b/i.test(E0)&&!/\b(must|has to|have to|required)\b/i.test(E0)&&/\b(doi(t|vent)|devez|dois)\b/.test(FA))add("bad","Permission transformée en obligation : « can/may » (peut) est devenu « doit ».");
 if(/\b(must|has to|have to)\b/i.test(E0)&&!/\b(can|may)\b/i.test(E0)&&/\b(peu(t|vent)|pouvez)\b/.test(FA)&&!/\b(doi(t|vent)|devez)\b/.test(FA))add("bad","Obligation transformée en permission : « must » (doit) est devenu « peut ».");
 if(!sens.length&&!A.some(x=>/Permission|Obligation|sensible/.test(x.msg)))ok.push("Conditions, quantités et mots sensibles (chaque, jusqu'à, doit/peut, à la place de…) : conservés.");
 /* 4. terminologie */
 const bad=[];NMFIX.forEach(([re,m])=>{if(m&&re.test(FA))bad.push(m)});bad.forEach(m=>add("bad","Terminologie : "+m+"."));
 const lost=(ctx&&ctx.lost)||[];lost.forEach(l=>add("bad","Terme du glossaire perdu par le moteur : « "+l+" »."));
 if(!bad.length&&!lost.length)ok.push("Terminologie : conforme au glossaire"+(ctx&&ctx.nprot?" ("+ctx.nprot+" terme(s) protégé(s))":"")+".");
 /* 5. structure et reste d'anglais */
 const lna=(E0.match(/\n/g)||[]).length,lnb=(F0.match(/\n/g)||[]).length,bu=s=>(s.match(/^\s*[•\-–*]/gm)||[]).length;
 if(bu(E0)!==bu(F0)||Math.abs(lna-lnb)>0&&bu(E0)){add("warn","Mise en forme : le nombre de lignes ou de puces diffère de l'original.")}
 const rest=(F0.replace(/XQ\d+X/g,"").match(NMEN)||[]).filter(w=>!/^(un|une|des|ou|et|son|sa|se|les|le|la|de|du|en|si|ce|cette)$/i.test(w));
 const frw=F0.split(/\s+/).filter(Boolean).length,enw=E0.split(/\s+/).filter(Boolean).length;
 if(rest.length>=3)add("warn","Mots anglais restants dans la traduction : "+[...new Set(rest.map(x=>x.toLowerCase()))].slice(0,6).join(", ")+".");
 if(enw>=6&&(frw<enw*.6||frw>enw*1.9))add("warn","Longueur très différente de l'original ("+enw+" mots → "+frw+") : une partie a pu être omise ou ajoutée.");
 if(!F0.trim())add("bad","Traduction vide.");
 return{alerts:A,ok}}
/* ----- statut de confiance : calculé à partir des contrôles, jamais du score du modèle ----- */
function nmStatusOf(res){if(!res||res.fail)return{k:"imp",t:"TRADUCTION IMPOSSIBLE",c:"bad",why:(res&&res.fail)||"Le traducteur local n'est pas disponible."};
 const bad=res.alerts.filter(a=>a.lv==="bad"),warn=res.alerts.filter(a=>a.lv==="warn");
 if(bad.length)return{k:"inc",t:"TRADUCTION INCERTAINE",c:"bad",why:"Un contrôle de sens a échoué : relis attentivement avant de valider."};
 if(res.memOnly&&!warn.length)return{k:"fia",t:"TRADUCTION FIABLE",c:"ok",why:"Reprise de traductions déjà validées par toi (aucun moteur neuronal), contrôles conformes."};
 return{k:"ver",t:"TRADUCTION À VÉRIFIER",c:"warn",why:warn.length?"Les contrôles automatiques ont relevé des points à relire.":"Les contrôles automatiques ne trouvent rien d'anormal, mais une traduction automatique doit toujours être relue."}}
/* ----- proposition complète pour un texte (par ligne, puis par phrase) ----- */
async function nmPropose(en){en=String(en||"");const src=stripMd(en).replace(/\r/g,"");if(!src.trim())return{fail:"Texte vide."};
 const lb=LB(),lines=src.split("\n"),outL=[],used=[],lostAll=[];let nprot=0,neural=0,mem=0;
 for(const line of lines){if(!line.trim()){outL.push("");continue}
  const m=line.match(/^(\s*(?:[•\-–*]\s+|\d+[.)]\s+)?)(.*)$/),pre=(m[1]||"").replace(/\*/g,"•"),body=m[2];const parts=sents(body),res=[];
  for(const s of parts){const e=lb.tm["s:"+hh(s)];if(e&&e.fr&&e.st==="ok"){res.push(e.fr);mem++;continue}
   const tt=lb.tm["t:"+hh(s)];if(tt&&tt.fr){res.push(tt.fr);mem++;continue}
   const p=nmProtect(s);nprot+=Object.keys(p.map).length;const raw=await nmRaw(p.t),r=nmRestore(raw,p.map);lostAll.push(...r.lost);res.push(r.t.replace(/\s+([,.;:!?])/g,"$1").trim());neural++}
  outL.push(pre.replace(/^\s+/,"")+res.join(" "))}
 const fr=outL.join("\n"),ck=nmChecks(src,fr,{lost:lostAll,nprot});
 const out={en:src,fr,alerts:ck.alerts,ok:ck.ok,neural,mem,memOnly:neural===0&&mem>0,at:Date.now(),model:NM.ver};out.status=nmStatusOf(out);return out}
/* ===== mémoire locale des traductions validées (réversible, avec origine) ===== */
function nmValidate(en,fr,orig,prop){const lb=LB(),k=hh(en),key="t:"+k,old=lb.tm[key],rec={en:stripMd(en),fr:String(fr).trim(),st:"ok",src:"validated",orig:orig||"manuel",at:Date.now()};
 if(prop)rec.nmt={fr:prop.fr,st:prop.status&&prop.status.k,at:prop.at};
 const prev=(old&&old.prev?old.prev.slice():[]);if(old&&old.fr&&old.fr!==rec.fr)prev.push({fr:old.fr,orig:old.orig||old.src||"",at:old.at});if(prev.length)rec.prev=prev.slice(-12);
 lb.tm[key]=rec;try{learnPair(en,rec.fr)}catch(_){}sv();return rec}
function nmRefuse(en,prop){const lb=LB();lb.nmtRef=lb.nmtRef||{};lb.nmtRef[hh(en)]={at:Date.now(),fr:prop&&prop.fr||""};sv()}
const nmRestorePrev=(en,i)=>{const lb=LB(),key="t:"+hh(en),o=lb.tm[key];if(!o||!o.prev||!o.prev[i])return false;const p=o.prev[i],rec=Object.assign({},o,{fr:p.fr,orig:p.orig||"restaurée",at:Date.now()});rec.prev=o.prev.filter((_,j)=>j!==i).concat([{fr:o.fr,orig:o.orig||"",at:o.at}]);lb.tm[key]=rec;sv();return true};
const nmOn=()=>!LB().nmtOff;
const nmSetOn=v=>{const lb=LB();if(v)delete lb.nmtOff;else lb.nmtOff=true;sv()};
/* ===== interface ===== */
const NMS={};/* état par texte : NMS[k]={busy,res,err,edit,txt} */
function nmCss(){if(document.getElementById("nmtcss"))return;const s=document.createElement("style");s.id="nmtcss";s.textContent=`.nmt{border:1px solid #c9a22788;border-left:4px solid #c9a227;border-radius:10px;padding:8px 10px;margin:8px 0;background:rgba(201,162,39,.06)}.nmt h5{margin:0 0 4px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#c9a227}.nmt .nmq{border:1px solid var(--bd);border-radius:8px;padding:6px 8px;margin:4px 0;font-size:14px;white-space:pre-wrap}.nmt .nmf{width:100%;box-sizing:border-box;font-size:16px;min-height:96px}.nmt .nms{display:inline-block;font-weight:800;padding:2px 10px;border-radius:99px;font-size:12px;letter-spacing:.04em;margin:4px 0}.nmt .nms.ok{background:#2e9d6b33;color:#2e9d6b}.nmt .nms.warn{background:#e0a03033;color:#c98a14}.nmt .nms.bad{background:#e0555533;color:#d64541}.nmt ul{margin:4px 0;padding-left:18px;font-size:13px}.nmt li.bad{color:#d64541;font-weight:600}.nmt li.warn{color:#c98a14}.nmt li.ok{color:var(--mu)}.nmt .nmb{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.nmt .nmb .b{min-height:44px;flex:1 1 30%}.nmt .nmbar{height:8px;border-radius:4px;background:var(--bd);overflow:hidden;margin:6px 0}.nmt .nmbar i{display:block;height:100%;background:#c9a227;width:0}.nmt .nmw{border:1px solid #d9a93a;background:rgba(240,190,60,.14);border-radius:8px;padding:6px 8px;font-size:13px;margin:6px 0}`;document.head.appendChild(s)}
const nmSync=async()=>{try{NM.inst=(await nmStatus()).state==="installed"}catch(_){NM.inst=false}return NM.inst};nmSync();
const nmQ=s=>`<div class="nmq">${E(s)}</div>`;
async function nmCard(){nmCss();const st=await nmStatus(),on=nmOn(),pr=NM.prog;
 const lab={absent:"Non installé",partial:"Téléchargement interrompu (reprise possible)",download:"Téléchargement en cours…",installed:"Installé",error:"Erreur"}[st.state];
 let h=`<div class="nmt" id="nmtcard"><h5>🧠 Traducteur local (facultatif)</h5><p class="bib-meta">Traduit des phrases entières anglais → français <b>sur ton téléphone</b>, sans Internet une fois installé. Aucune phrase n'est envoyée nulle part. Il ne fait que <b>proposer</b> : tu valides, modifies ou refuses.</p>${nmLocal()?`<p class="bib-meta">📦 Le modèle est <b>inclus dans l'application</b> : il s'installe tout seul au premier lancement, sans Internet.</p>`:""}
 <div class="bib-meta">Modèle : ${E(NM.ver)}<br>Taille : ${nmMB(st.total)} (modèle + moteur) · Licence MPL-2.0<br>État : <b>${E(lab)}</b>${st.state==="installed"?" · "+nmMB(st.bytes)+" sur l'appareil":""}</div>`;
 if(pr)h+=`<div class="nmbar"><i style="width:${Math.round(100*pr.done/Math.max(1,pr.total))}%"></i></div><div class="bib-meta">${nmMB(pr.done)} / ${nmMB(pr.total)} (${E(pr.file)})</div>`;
 if(st.err)h+=`<div class="cxer">⚠ ${E(st.err)}</div>`;
 if(NM.msg)h+=`<div class="cxok">${E(NM.msg)}</div>`;
 h+=`<div class="nmb">`;
 if(st.state==="download")h+=`<button class="b" data-nmt="pause">⏸ Mettre en pause</button>`;
 else if(st.state==="installed")h+=`<button class="b" data-nmt="verify">🔍 Vérifier l'intégrité</button><button class="b" data-nmt="del">🗑 Supprimer le modèle</button>`;
 else h+=`<button class="b p" data-nmt="install">⬇ ${st.state==="partial"?"Reprendre le téléchargement":(nmLocal()?"Installer le modèle (inclus dans l'application)":"Télécharger le modèle ("+nmMB(st.total)+")")}</button>`;
 if(st.state==="partial"||st.state==="error"&&st.files.some(f=>f.part))h+=`<button class="b" data-nmt="del">Effacer le téléchargement partiel</button>`;
 h+=`</div><label class="dtog" style="margin-top:8px"><input type="checkbox" data-nmt="on" ${on?"checked":""}> Utiliser le traducteur local pour proposer des traductions</label></div>`;return h}
async function nmCardRender(){await nmSync();const c=document.getElementById("nmtcard");if(!c)return;const w=document.createElement("div");w.innerHTML=await nmCard();c.replaceWith(w.firstElementChild)}
/* bloc de traduction d'un texte anglais (un par texte) */
function nmBlock(en,label,opt){en=String(en||"");try{const kk=hh(en);if(TXM[kk]){TXM[kk].nl=label;TXM[kk].no=opt}}catch(_){}if(!nmOn()||!stripMd(en).trim())return"";try{if(window.CXHIDE&&CXHIDE()&&trDesc(en).st==="ok")return""}catch(_){}if(opt&&opt.needInst&&!NM.inst)return"";nmCss();const k=hh(en),lb=LB();TXM[k]={en,name:false};const t=trDesc(en),s=NMS[k]||{};
 const isName=opt&&opt.name||stripMd(en).split(/\s+/).length<=3&&!/[.:;]/.test(en);
 let h=`<div class="nmt" id="nmt-${k}" data-nk="${k}"><h5>🧠 ${E(label||"Traduction du texte")}</h5>`;
 if(isName)return h+`<p class="bib-meta">Les noms (unités, armes, équipements, aptitudes…) ne passent pas par le traducteur automatique : utilise le champ « Nom français » et le glossaire.</p></div>`;
 if(opt&&opt.compact){}else if(t.st==="ok")h+=`<p class="bib-meta">🟢 Traduction validée (${E(({user:"toi",validated:"toi",validé:"source officielle",officiel:"source officielle"})[t.src]||t.src||"")}${lb.tm["t:"+k]&&lb.tm["t:"+k].orig?" · origine : "+E(lb.tm["t:"+k].orig):""}). Elle n'est jamais remplacée sans ton accord.</p>${nmQ(t.t)}`;
 else if(t.st==="chk"&&t.prop&&!(opt&&opt.compact))h+=`<p class="bib-meta">🟠 Proposition des règles hors ligne (à vérifier) :</p>${nmQ(t.prop)}`;
 h+=nmPanelBody(k,en,s,t);return h+`</div>`}
const nmOld=k=>{const old=LB().tm["t:"+k]&&LB().tm["t:"+k].prev;return old&&old.length?`<details><summary class="bib-meta">Anciennes versions (${old.length})</summary>${old.map((p,i)=>`<div class="row" style="justify-content:space-between;gap:6px">${nmQ(p.fr)}<button class="b" data-nmt="back" data-k="${k}" data-i="${i}">Reprendre</button></div>`).join("")}</details>`:""};
function nmPanelBody(k,en,s,t){const lb=LB();let h="";
 if(s.busy)return h+`<p class="bib-meta">⏳ Traduction en cours sur ton appareil… (le premier lancement charge le moteur)</p>`;
 if(s.err)h+=`<div class="cxer">⚠ ${E(s.err)}</div>`;
 const r=s.res;
 if(!r){const ref=lb.nmtRef&&lb.nmtRef[k];
  return h+`${ref?`<p class="bib-meta">Une proposition a été refusée le ${new Date(ref.at).toLocaleDateString("fr-FR")}.</p>`:""}<div class="nmb"><button class="b p" data-nmt="prop" data-k="${k}">🧠 ${t.st==="ok"?"Voir une autre proposition":"Proposer une traduction"}</button></div>${nmOld(k)}`}
 const stt=r.status;
 h+=`<h5 style="margin-top:8px">Texte anglais (original)</h5>${nmQ(r.en)}<h5>Proposition française</h5>`;
 if(s.edit)h+=`<textarea class="nmf" data-nmf="${k}">${E(s.txt!=null?s.txt:r.fr||"")}</textarea>`;else h+=nmQ(s.txt!=null?s.txt:r.fr);
 h+=`<div class="nms ${stt.c}">${E(stt.t)}</div><p class="bib-meta">${E(stt.why)}</p>`;
 if(r.alerts&&r.alerts.length||r.ok&&r.ok.length)h+=`<ul>${(r.alerts||[]).map(a=>`<li class="${a.lv}">${a.lv==="bad"?"✖":"⚠"} ${E(a.msg)}</li>`).join("")}${(r.ok||[]).map(m=>`<li class="ok">✔ ${E(m)}</li>`).join("")}</ul>`;
 if(!r.fail&&r.neural)h+=`<p class="bib-meta">Origine : traducteur neuronal local${r.mem?" + "+r.mem+" phrase(s) déjà validée(s)":""}. Une traduction n'est jamais « officielle » parce que le modèle la juge bonne.</p>`;
 const own=t.st==="ok"&&t.src!=="officiel";
 h+=`<div class="nmb">${s.edit?`<button class="b p" data-nmt="save" data-k="${k}">✔ Enregistrer ma version</button><button class="b" data-nmt="editx" data-k="${k}">Annuler</button>`:
  `<button class="b p" data-nmt="ok" data-k="${k}">✔ Valider</button><button class="b" data-nmt="edit" data-k="${k}">✎ Modifier</button><button class="b" data-nmt="ko" data-k="${k}">✖ Refuser</button>`}</div>`;
 if(t.st==="ok")h+=`<p class="bib-meta">Valider remplacera la traduction validée ci-dessus <b>après ta confirmation</b> ; l'ancienne reste récupérable.</p>`;
 return h+nmOld(k)}
function nmRender(k){const c=document.getElementById("nmt-"+k);if(!c||!TXM[k])return;const w=document.createElement("div");w.innerHTML=nmBlock(TXM[k].en,TXM[k].nl,TXM[k].no);const n=w.firstElementChild;if(n)c.replaceWith(n)}
async function nmRun(k){const m=TXM[k];if(!m)return;const s=NMS[k]=NMS[k]||{};s.busy=true;s.err="";nmRender(k);
 try{const st=await nmStatus();if(st.state!=="installed"){s.err="Le modèle n'est pas installé : télécharge-le d'abord (Administratum → Traducteur local).";s.res=null}else{const r=await nmPropose(m.en);s.res=r;s.txt=r.fr;s.edit=false;if(r.fail){s.err=r.fail;s.res=null}}}
 catch(e){s.err="Traduction impossible : "+String(e&&e.message||e);s.res=null}
 s.busy=false;nmRender(k)}
/* actions (clics délégués) */
document.addEventListener("click",async e=>{const b=e.target.closest&&e.target.closest("[data-nmt]");if(!b||b.tagName==="INPUT")return;const a=b.dataset.nmt,k=b.dataset.k;e.preventDefault();e.stopPropagation();
 if(a==="install"){NM.msg="";try{delete LB().nmtNoAuto;sv()}catch(_){}const r0=await nmInstall(()=>{const c=document.getElementById("nmtcard");if(!c)return;const p=NM.prog;if(!p)return;const bar=c.querySelector(".nmbar i");if(bar)bar.style.width=Math.round(100*p.done/Math.max(1,p.total))+"%";else nmCardRender()});
  NM.msg=r0.ok?"✓ Modèle installé et vérifié.":r0.aborted?"Téléchargement mis en pause : tu peux le reprendre.":"";await nmCardRender();return}
 if(a==="pause"){nmPause();return}
 if(a==="verify"){const r=await nmVerify();NM.msg=r.every(x=>x.ok)?"✓ Les "+r.length+" fichiers sont intacts (SHA-256 conforme).":"⚠ Fichier(s) altéré(s) : "+r.filter(x=>!x.ok).map(x=>x.k+" ("+x.why+")").join(", ")+". Supprime le modèle puis réinstalle-le.";await nmCardRender();return}
 if(a==="del"){const go=()=>nmRemove().then(()=>{try{LB().nmtNoAuto=true;sv()}catch(_){}NM.msg="Modèle supprimé. Tes traductions validées sont conservées.";return nmCardRender()});if(typeof ask==="function")ask({t:"Supprimer le modèle du traducteur ?",p:"Les fichiers du modèle seront effacés de l'appareil (≈ "+nmMB(NMTF.reduce((a,f)=>a+f.size,0))+"). Tes traductions déjà validées ne sont PAS touchées. Tu pourras le télécharger de nouveau.",ok:"Supprimer"},()=>go());else go();return}
 if(!k||!TXM[k])return;const s=NMS[k]=NMS[k]||{};
 if(a==="prop"){nmRun(k);return}
 if(a==="edit"){const ta=document.querySelector('[data-nmf="'+k+'"]');s.edit=true;nmRender(k);return}
 if(a==="editx"){s.edit=false;nmRender(k);return}
 const fin=(fr,orig)=>{const t=trDesc(TXM[k].en);const doit=()=>{nmValidate(TXM[k].en,fr,orig,s.res);s.res=null;s.edit=false;NMS[k]={ok:fr};try{refreshOpen()}catch(_){}try{toast("Traduction validée ✓")}catch(_){}nmRender(k);try{CXI=null;SI=null}catch(_){}};
  if(t.st==="ok"&&nk(t.t)!==nk(fr)&&typeof ask==="function")ask({t:"Remplacer la traduction validée ?",p:"La traduction actuelle sera remplacée par la nouvelle. L'ancienne reste dans « Anciennes versions ».",ok:"Remplacer"},()=>doit());else doit()};
 if(a==="ok"&&s.res){fin(s.txt!=null?s.txt:s.res.fr,"neuronal+validé")}
 else if(a==="save"){const ta=document.querySelector('[data-nmf="'+k+'"]'),v=(ta?ta.value:s.txt||"").trim();if(!v){s.err="Écris la traduction.";nmRender(k);return}s.txt=v;fin(v,s.res&&v!==s.res.fr?"correction manuelle":"neuronal+validé")}
 else if(a==="ko"){nmRefuse(TXM[k].en,s.res);s.res=null;s.edit=false;s.err="";nmRender(k)}
 else if(a==="back"){nmRestorePrev(TXM[k].en,+b.dataset.i);try{refreshOpen();CXI=null}catch(_){}nmRender(k)}},true);
document.addEventListener("change",e=>{const c=e.target;if(c&&c.dataset&&c.dataset.nmt==="on"){nmSetOn(c.checked);try{cxRedraw&&cxRedraw()}catch(_){}try{refreshOpen()}catch(_){}}});
document.addEventListener("input",e=>{const t=e.target;if(t&&t.dataset&&t.dataset.nmf){const s=NMS[t.dataset.nmf];if(s)s.txt=t.value}});
/* installation automatique dans l'application Android (le modèle est dans l'APK) : une seule fois, en arrière-plan, sauf si tu l'as supprimé toi-même */
async function nmAuto(n){n=n||0;if(!nmLocal()||NM.autoDone)return;let lb;try{lb=LB()}catch(_){}
 if(!lb||!lb.tm){if(n<8)setTimeout(()=>nmAuto(n+1),3000);return}
 if(lb.nmtNoAuto||lb.nmtOff){NM.autoDone=true;return}
 const st=await nmStatus();if(st.state==="installed"||st.state==="download"){NM.autoDone=true;return}
 NM.autoDone=true;const r=await nmInstall();await nmSync();try{nmCardRender()}catch(_){}
 if(r&&r.ok){try{toast("🧠 Traducteur local installé")}catch(_){}}}
setTimeout(()=>{nmAuto().catch(()=>{})},3500);
/* ===== Administratum : chaque texte anglais est montré aussi EN FRANÇAIS, sans rien cliquer =====
   1) traduction déjà validée / proposition par règles → affichée tout de suite ; 2) sinon, si le traducteur local est installé, il propose en arrière-plan
   (jamais enregistré : c'est un simple affichage « à vérifier ») ; 3) sinon, une phrase en français dit comment l'obtenir. */
const NAUTO=new Map(),NAQ=[];let naBusy=false;
function naRun(){if(naBusy)return;const it=NAQ.shift();if(!it)return;naBusy=true;
 nmPropose(it.en).then(r=>{const v=r&&r.fr&&!r.fail?{fr:r.fr,st:(r.status&&r.status.t)||"à vérifier",bad:(r.alerts||[]).some(a=>a.lv==="bad")}:{err:(r&&r.fail)||"échec"};
  NAUTO.set(it.k,v);if(NAUTO.size>400)NAUTO.delete(NAUTO.keys().next().value);
  document.querySelectorAll('.nauto[data-nk="'+it.k+'"]').forEach(e=>{e.outerHTML=naView(it.k)})}).catch(()=>NAUTO.set(it.k,{err:"échec"})).finally(()=>{naBusy=false;naRun()})}
function naView(k){const v=NAUTO.get(k);if(!v)return`<span class="nauto bib-meta" data-nk="${k}">⏳ Traduction en français en cours sur ton appareil…</span>`;
 if(v.err)return`<span class="nauto bib-meta" data-nk="${k}">🇫🇷 Traduction automatique indisponible pour ce texte.</span>`;
 return`<span class="nauto" data-nk="${k}">${v.bad?"🔴":"🟠"} <b>Traduction automatique (${E(v.bad?"incertaine : vérifie avec l'anglais":v.st)}) :</b> ${E(v.fr)}</span>`}
function nmAutoHtml(en,kind){en=String(en||"").replace(/\*\*/g,"").trim();if(!en)return"";
 let x;try{x=frItem(en,kind||"texte")}catch(_){return""}
 if(x.st==="ok")return x.html;
 if(x.st==="chk")return"🟠 <b>Traduction à vérifier :</b> "+x.html;
 const k=x.k;if(NAUTO.has(k))return naView(k);
 if(!NM.inst&&Date.now()-(NM._ts||0)>3000){NM._ts=Date.now();nmSync()}
 if(nmOn()&&NM.inst){if(!NAQ.some(q=>q.k===k)){NAQ.push({k,en});setTimeout(naRun,0)}return naView(k)}
 return`<span class="bib-meta">🇫🇷 Ce texte est encore en anglais. Installe le traducteur local (Administratum › Traducteur) pour le voir ici en français.</span>`}
window.NMT={autoHtml:nmAutoHtml,auto:nmAuto,local:nmLocal,status:nmStatus,install:(...a)=>nmInstall(...a).then(async r=>{await nmSync();return r}),pause:nmPause,verify:nmVerify,remove:(...a)=>Promise.resolve(nmRemove(...a)).then(async r=>{await nmSync();return r}),engine:nmEngine,raw:nmRaw,propose:nmPropose,checks:nmChecks,protect:nmProtect,restore:nmRestore,statusOf:nmStatusOf,validate:nmValidate,refuse:nmRefuse,restorePrev:nmRestorePrev,on:nmOn,setOn:nmSetOn,card:nmCard,block:nmBlock,files:NMTF,state:NM,hash:hh,cfg:NM};
