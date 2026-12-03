/* ===== BSD : options d'équipement et restrictions BSData (wh40k-11e) =====
   Données : bloc « bsd » de la bibliothèque (build-bsdata.py), mis à jour chaque jour par GitHub (sans IA).
   Rôle :
   1. bsdApply()  : complète les fiches de la bibliothèque (profils de figurines et aptitudes absents, fiches absentes),
                    sans jamais modifier ce qui existe déjà. Chaque ajout est marqué « BSData ».
   2. bsdRules()  : rend sélectionnables les options que le lecteur de texte Wahapedia ne comprend pas, à partir de
                    l'arbre de choix BSData (mêmes noms anglais que le moteur : l'affichage reste traduit en français).
   3. bsdCheck()  : contrôle strict d'une configuration avec les règles BSData : limites min/max par figurine, par
                    groupe de choix et par unité, modificateurs « par tranche de N figurines », conditions entre armes,
                    messages d'erreur de BSData. Une fiche n'est contrôlée que si sa configuration de base est reconnue
                    sans erreur (auto-étalonnage) : aucune fausse erreur sur l'équipement d'origine.
   Les noms restent en anglais à l'intérieur (identité des armes = nom anglais canonique) ; seul l'affichage est traduit. */
const BSD=(()=>{
 const NK=s=>String(s==null?"":s).replace(/[’‘]/g,"'").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/\[legends\]/g," ").replace(/[^a-z0-9]+/g," ").trim();
 /* clé d'équipement : nom anglais canonique, sans les préfixes de faction (« Militarum multi-laser » = « Multi-laser ») */
 const QUAL=/\b(?:militarum|astartes|astarte|aeldari|asuryani|ministorum|necron|imperial|imperium|chaos|ork|orks|tau|t au|drukhari|xenos|heretic|daemonic|daemon)\b/g;
 const KB=n=>{let k;try{k=lckBase(String(n||"").replace(/^➤\s*/,"").split(/\s+[-–]\s+/)[0])}catch(_){k=NK(n)}const q=String(k).replace(QUAL," ").replace(/\s+/g," ").trim().split(" ").map(w=>w.length>3?w.replace(/s$/,""):w).filter(w=>w!=="the").join(" ");return q||k};
 /* même équipement écrit autrement : faute de frappe (1 lettre), « Twin », possessif (« Juggernaut's bladed horn » = « Bladed horn ») */
 let UW=new Set();/* mots du nom de la fiche en cours (« Lancer Laser Destroyer » = « Laser Destroyer » du Gladiator Lancer) */
 const GEN=k=>k.replace(/\bpower (?:sword|axe|maul|mace|lance)\b/g,"power weapon");
 function rk(left,k){if(left.has(k))return k;let hit=null,n=0;for(const x of left.keys()){let ok=false;
   if(k.length>=8&&x.length>=8&&Math.abs(k.length-x.length)<=1&&lev1(k,x))ok=true;
   else{const [a,b]=k.length<x.length?[k,x]:[x,k];if(b.endsWith(" "+a)){const pre=b.slice(0,b.length-a.length).trim();if(/^(?:twin|the)$/.test(pre)||/(?:^| )s$/.test(pre)||(a.length>=8&&pre.split(" ").every(w=>UW.has(w))))ok=true}}
   if(ok){hit=x;n++}}if(n===1)return hit;
  /* dernier recours : « Master-crafted power sword » = « Master-crafted power weapon » (arme énergétique générique), si un seul candidat */
  if(!n){const g=GEN(k);const xs=[...left.keys()].filter(x=>x!==k&&GEN(x)===g);if(xs.length===1)return xs[0]}return null}
 function lev1(a,b){if(a===b)return true;let i=0;while(i<a.length&&i<b.length&&a[i]===b[i])i++;const A=a.slice(i),B=b.slice(i);return A.slice(1)===B.slice(1)||A.slice(1)===B||A===B.slice(1)||(A.length>1&&A[0]===B[1]&&A[1]===B[0]&&A.slice(2)===B.slice(2))}
 const tr=n=>{try{return frName(n)}catch(_){return n}};
 let IDX=null,VER="";
 const short=c=>String(c||"").split(" - ").pop();
 const data=()=>(typeof D!=="undefined"&&D.bsd)||null;
 function index(){const b=data();const v=b?(b.src&&b.src.commit||"")+"|"+(b.u||[]).length:"";if(IDX&&VER===v)return IDX;VER=v;IDX=new Map();if(!b)return IDX;
  (b.u||[]).forEach(u=>{const k=NK(u.n);if(!IDX.has(k))IDX.set(k,[]);IDX.get(k).push(u)});return IDX}
 const facW=s=>NK(s).split(" ").filter(w=>w.length>2&&!/^(the|and|imperium|chaos|xenos|adeptus|astartes|library)$/.test(w));
 /* fiche BSData correspondant à une fiche de la bibliothèque (même nom, faction compatible) */
 const UCACHE=new Map();
 function unitOf(lib){if(!lib)return null;const key=(lib.id||"")+"|"+VER;if(UCACHE.has(key))return UCACHE.get(key);const ix=index();let c=ix.get(NK(lib.n))||[];
  if(c.length>1){const fw=new Set((lib.f||[]).flatMap(facW));const home=NK(String(lib._c||"").replace(/-/g," "));/* armes de la fiche retrouvées dans la fiche BSData : départage les homonymes (Venerable Dreadnought des Grey Knights / des Space Wolves) */
   const lw=[...(lib.rw||[]),...(lib.mw||[])].map(w=>NK(String(w.n||"").replace(/^➤\s*/,"").split(/\s+[-–]\s+/)[0])).filter(Boolean),fit=u=>{if(!lw.length)return 0;const bw=new Set((u.w||[]).map(w=>NK(String(w.n||"").split(/\s+[-–]\s+/)[0])));return lw.filter(n=>bw.has(n)).length/lw.length};
   const sc=c.map(u=>({u,s:facW(u.c).filter(w=>fw.has(w)).length+(home&&NK(short(u.c))===home?10:0)+(lib.f&&lib.f.length===1&&NK(short(u.c))===NK(lib.f[0])?10:0)+Math.round(fit(u)*15)}));const best=Math.max(...sc.map(x=>x.s));const top=sc.filter(x=>x.s===best);c=top.length===1?[top[0].u]:(best>0?[top[0].u]:[])}
  const r=c.length===1?prep(c[0]):null;if(UCACHE.size>800)UCACHE.clear();UCACHE.set(key,r);return r}
 /* préparation d'une fiche : parents, ce que donne chaque option, nœuds par identifiant */
 function prep(u){if(u._p)return u;const all=[];const walk=(n,p)=>{n._p=p;all.push(n);(n.c||[]).forEach(c=>walk(c,n))};walk(u.t,null);u._all=all;
  const isFixed=n=>(n.k||[]).some(k=>k.y==="min"&&k.s==="parent"&&+k.v>=1)&&!(n.m||[]).some(m=>m.f===((n.k||[]).find(k=>k.y==="min"&&k.s==="parent")||{}).i);
  all.forEach(n=>{n._fixed=n.y==="x"&&isFixed(n)});
  /* ce que donne une option : ses armes fixes (avec leur nombre : « 7 Multi-lasers » = 7 × Multi-laser), sinon son nom (« A and B » = A + B) */
  const qOf=n=>Math.max(1,...(n.k||[]).filter(k=>k.y==="min"&&k.s==="parent").map(k=>+k.v));
  const gives=n=>{const fx=(n.c||[]).filter(c=>c.y==="x"&&c._fixed);if(fx.length){const o=[];fx.forEach(c=>{const g=gives(c);for(let i=0;i<qOf(c);i++)o.push(...g)});return o}
   return[n.n]};
  /* autres façons de nommer la même option : profils d'arme qu'elle porte, ou « A and B » = A + B */
  const alts=n=>{const o=[n._gives];if((n.c||[]).some(c=>c.y==="x"&&c._fixed)){if(n._gives.length&&!n._gives.some(g=>KB(g)===KB(n.n)))o.push([n.n])}else{if((n.p||[]).length)o.push(n.p.slice());const parts=String(n.n).split(/\s+(?:and|&)\s+|,\s*/i).map(x=>x.trim()).filter(Boolean);if(parts.length>1)o.push(parts)}return o};
  all.forEach(n=>{n._q=qOf(n);if(n.y==="x"){n._gives=gives(n);n._alts=alts(n)}});
  u._p=1;return u}
 /* enfants « directs » d'une sélection : on traverse les groupes, pas les autres entrées */
 function slots(n){const out=[];const go=(x,grp)=>{(x.c||[]).forEach(c=>{if(c.y==="g"){out.push({n:c,grp});go(c,grp.concat(c))}else out.push({n:c,grp})})};go(n,[]);return out}
 const isModel=n=>n.y==="m";
 /* ---------- instance : arbre de sélections construit depuis les figurines ---------- */
 function inst(n,par,grp,cnt){const o={n,par,grp:grp||[],cnt:cnt||1,kids:[]};if(par)par.kids.push(o);return o}
 /* choix des options d'une figurine : couvre ses équipements avec les options BSData ; renvoie ce qui reste */
 function fill(mi,items){const left=new Map();items.forEach(x=>{const k=KB(x.n);left.set(k,(left.get(k)||0)+(x.q||1))});let miss=0;
  const take1=g=>{const need=new Map();for(const n of g){const k=rk(left,KB(n));if(!k)return false;need.set(k,(need.get(k)||0)+1)}for(const [k,v] of need)if((left.get(k)||0)<v)return false;for(const [k,v] of need){const r=left.get(k)-v;if(r>0)left.set(k,r);else left.delete(k)}return true};
  const take=(g,n)=>{if(take1(g))return true;if(n&&n._alts)for(const a of n._alts.slice(1))if(take1(a)){n._used=a;return true}return false};
  const sl=slots(mi.n).filter(s=>s.n.y==="x");
  /* figurine « X w/ Death Totem » : ce qui est dans son nom n'est pas une option, c'est la figurine elle-même */
  if(isModel(mi.n)){const vm=/\s(?:w\/|with)\s*(.+)$/i.exec(mi.n.n);if(vm)vm[1].split(/\s+(?:and|&)\s+|,\s*/i).forEach(p=>{const k=rk(left,KB(p.replace(/^(?:two|2)\s+/i,"")));if(k&&!sl.some(s=>s.n._gives.some(g=>KB(g)===k))){const r=left.get(k)-1;if(r>0)left.set(k,r);else left.delete(k)}})}
  /* obligatoires d'abord */
  sl.filter(s=>s.n._fixed).forEach(s=>{for(let i=0;i<(s.n._q||1);i++){if(take(s.n._gives,s.n)){const x=inst(s.n,mi,s.grp);addFixed(x);nest(x,take)}
   /* équipement obligatoire sans profil d'arme (bouclier, coque…) que le texte ne liste pas : présent d'office */
   else if(!(s.n.p||[]).length&&!(s.n.c||[]).length){const x=inst(s.n,mi,s.grp);addFixed(x)}else miss++}});
  const opt=sl.filter(s=>!s.n._fixed);
  /* options « conteneur » (« Melee and Pistol » = un choix de pistolet + un choix de mêlée) : prises si chaque choix obligatoire est couvert par l'équipement */
  const minG=g=>{const k=(g.k||[]).find(k=>k.y==="min"&&k.s==="parent");return k&&!k.u?+k.v:0};const gUse=new Map();
  opt.filter(s=>!(s.n.c||[]).some(c=>c.y==="x"&&c._fixed)&&(s.n.c||[]).some(c=>c.y==="g")).forEach(s=>{if(!left.size||s.grp.some(g=>(gUse.get(g)||0)>=capG(g)))return;
   const snap=new Map(left);const x=inst(s.n,mi,s.grp);nest(x,take);const gs=(s.n.c||[]).filter(c=>c.y==="g");
   const ok=x.kids.length>0&&gs.every(g=>x.kids.filter(k=>k.grp.includes(g)).length>=minG(g));
   if(!ok){left.clear();snap.forEach((v,k)=>left.set(k,v));mi.kids.splice(mi.kids.indexOf(x),1);return}s.grp.forEach(g=>gUse.set(g,(gUse.get(g)||0)+1))});
  /* options combinées (plusieurs armes d'un coup) */
  opt.filter(s=>s.n._gives.length>1).forEach(s=>{let g=0;while(g++<20&&take(s.n._gives,s.n)){const x=inst(s.n,mi,s.grp);addFixed(x);nest(x,take)}});
  /* options simples : chaque équipement restant va dans le groupe qui a encore de la place (respect des « au plus N ») */
  const capOf=capG;
  /* une option obligatoire qui peut être prise plusieurs fois (« Rokkit Pistol » min 1, max 2) reste proposée pour les exemplaires suivants */
  const single=sl.filter(s=>s.n._gives.length===1&&(!s.n._fixed||capOf(s.n)>(s.n._q||1)));
  const keys=[];for(const [k,q] of left)for(let t=0;t<q;t++)keys.push(k);
  const offers=keys.map(k=>single.filter(s=>(s.n._alts||[s.n._gives]).some(a=>a.length===1&&rk(new Map([[k,1]]),KB(a[0]))===k)));
  const use=new Map();let best=null;const pick=new Array(keys.length).fill(-1);
  sl.filter(s=>s.n._fixed).forEach(s=>{const q=s.n._q||1;s.grp.forEach(g=>use.set(g,(use.get(g)||0)+q));use.set(s.n,(use.get(s.n)||0)+q)});
  opt.filter(s=>mi.kids.some(k=>k.n===s.n)).forEach(s=>{s.grp.forEach(g=>use.set(g,(use.get(g)||0)+1));use.set(s.n,(use.get(s.n)||0)+1)});
  const free=s=>s.grp.every(g=>(use.get(g)||0)<capOf(g))&&(use.get(s.n)||0)<capOf(s.n);
  const bump=(s,d)=>{s.grp.forEach(g=>use.set(g,(use.get(g)||0)+d));use.set(s.n,(use.get(s.n)||0)+d)};
  let steps=0;const dfs=(i,got)=>{if(++steps>4000)return;if(i===keys.length){if(!best||got>best.got)best={got,pick:pick.slice()};return}
   offers[i].forEach((s,j)=>{if(!free(s))return;bump(s,1);pick[i]=j;dfs(i+1,got+1);bump(s,-1);pick[i]=-1});
   dfs(i+1,got)};
  dfs(0,0);
  if(best)keys.forEach((k,i)=>{const j=best.pick[i];if(j<0)return;const s=offers[i][j];const r=left.get(k)-1;if(r>0)left.set(k,r);else left.delete(k);const x=inst(s.n,mi,s.grp);addFixed(x);nest(x,take)});
  return{left,miss}}
 /* choix internes d'une option déjà prise (« Kustom Choppa and Kombi-skorcha » = un choix de mêlée + un choix de tir) */
 /* tk : prise dans l'équipement restant de la figurine (choix d'un sous-groupe sans défaut : « Melee Weapon » = poing énergétique OU arme énergétique de maître) */
 const capG=g=>{const k=(g.k||[]).find(k=>k.y==="max"&&k.s==="parent");return k&&!k.u?+k.v:99};
 function nest(x,tk){const pool=new Map();(x.n._used||x.n._gives).forEach(n=>{const k=KB(n);pool.set(k,(pool.get(k)||0)+1)});const used=new Map();
  slots(x.n).filter(s=>s.n.y==="x"&&!s.n._fixed).forEach(s=>{if(s.grp.some(g=>(used.get(g)||0)>=capG(g)))return;const need=new Map();(s.n._alts.find(a=>a.every(n=>pool.has(KB(n))))||s.n._gives).forEach(n=>{const k=KB(n);need.set(k,(need.get(k)||0)+1)});
   let ok=true;for(const [k,v] of need)if((pool.get(k)||0)<v)ok=false;
   if(ok){for(const [k,v] of need)pool.set(k,pool.get(k)-v)}else if(!(tk&&tk(s.n._gives,s.n)))return;
   s.grp.forEach(g=>used.set(g,(used.get(g)||0)+1));const y=inst(s.n,x,s.grp);addFixed(y);nest(y,tk)})}
 function addFixed(x){(x.n.c||[]).forEach(c=>{if(c.y==="x"&&c._fixed)addFixed(inst(c,x,[],c._q))})}
 /* figurines -> sélections BSData ; renvoie null si l'équipement ne peut pas être rapproché */
 function build(u,M,size,final,figs){UW=new Set(NK(u.n).split(" ").filter(w=>w.length>2));const root=inst(u.t,null,[]);const tops=slots(u.t);const single=isModel(u.t);const bad=[];
  const typeName=i=>{const f=figs&&figs[i];const t=f&&M&&M.types&&M.types[f.t];return t?t.name:""};
  const unitOpts=tops.filter(s=>s.n.y==="x"&&!s.n._fixed);const sum=m=>[...m.values()].reduce((a,b)=>a+b,0);
  /* reste d'une figurine : équipement d'unité (Plasmacyte…) sinon non reconnu */
  const leftover=(r,i)=>{if(r.miss){bad.push({fig:i,miss:r.miss});return}for(const [k,q] of r.left){const s=unitOpts.find(s=>s.n._gives.length===1&&KB(s.n._gives[0])===k);if(s){for(let j=0;j<q;j++)inst(s.n,root,s.grp)}else{bad.push({fig:i,left:k});return}}};
  if(single){(final||[]).forEach((items,i)=>leftover(fill(root,items),i));return{root,bad}}
  /* figurines -> types de figurine BSData : nom du type, équipement couvert, nombre maximal de chaque type */
  const sing=t=>NK(t).split(" ").map(w=>w.length>3?w.replace(/ies$/,"y").replace(/men$/,"man").replace(/s$/,""):w).join(" ");
  const cands=tops.filter(s=>isModel(s.n)).map(c=>({c,cap:Math.min(...(c.n.k||[]).filter(k=>k.y==="max"&&k.s==="parent").map(k=>+k.v).concat([999])),used:0,nm:sing(c.n.n.replace(/\s+(?:w\/|with)\s.*$/i,"")),full:sing(c.n.n)}));
  const evals=(final||[]).map((items,i)=>{const nm=sing(typeName(i));return cands.map(c=>{const t={n:c.c.n,par:null,grp:c.c.grp,cnt:1,kids:[]};const r=fill(t,items);const lo=sum(r.left);
    const sim=!nm?0:(c.full===nm||c.nm===nm)?3:(c.nm.includes(nm)||nm.includes(c.nm))?1:0;return{c,t,r,sc:-r.miss*10-lo*4+sim}})});
  const order=evals.map((e,i)=>({i,top:Math.max(...e.map(x=>x.sc))})).sort((a,b)=>b.top-a.top);
  order.forEach(({i})=>{let e=evals[i].slice().sort((a,b)=>b.sc-a.sc);if(!e.length){bad.push({fig:i});return}
   /* une figurine de type « Champion » ne devient jamais une autre figurine : même nom de type d'abord */
   const nm0=sing(typeName(i)),same=e.filter(x=>x.c.full===nm0||x.c.nm===nm0);if(same.length)e=same;
   const best=e.find(x=>x.sc===e[0].sc&&x.sc>=0&&x.c.full===sing(typeName(i)))||e.find(x=>x.c.used<x.c.cap&&x.sc>=e[0].sc-3)||e[0];best.c.used++;best.t.par=root;root.kids.push(best.t);best.t.kids.forEach(k=>{k.par=best.t});leftover(best.r,i)});
  return{root,bad}}
 /* ---------- évaluation des conditions et des modificateurs ---------- */
 const up=(x,f)=>{for(let y=x;y;y=y.par)if(f(y))return y;return null};
 function scopeOf(ctx,s){if(s==="self")return ctx;if(s==="parent")return ctx.par||null;if(s==="unit")return up(ctx,y=>y.n.y==="u")||up(ctx,y=>!y.par);if(s==="model")return up(ctx,y=>y.n.y==="m");if(s==="ancestor")return ctx.par;
  return up(ctx,y=>y.n.i===s||y.n.l===s)||null}
 const match=(x,c)=>c==="any"||(c==="model"?x.n.y==="m":c==="unit"?x.n.y==="u":(x.n.i===c||x.n.l===c||(x.n.g||[]).includes(c)||x.grp.some(g=>g.i===c||g.l===c)));
 function count(sc,c,ch){if(!sc)return null;let t=0;const go=x=>{x.kids.forEach(k=>{if(match(k,c))t+=k.cnt;if(ch)go(k)})};go(sc);return t}
 function cond(ctx,c){if(c.y==="instanceOf"||c.y==="notInstanceOf"){const sc=c.s==="self"?ctx:ctx.par;let hit=false;for(let y=sc;y;y=y.par)if(match(y,c.c)){hit=true;break}return c.y==="instanceOf"?hit:!hit}
  const sc=scopeOf(ctx,c.s);const n=count(sc,c.c,!!c.ch);if(n==null)return null;const v=+c.v;
  switch(c.y){case"atLeast":return n>=v;case"atMost":return n<=v;case"greaterThan":return n>v;case"lessThan":return n<v;case"equalTo":return n===v;case"notEqualTo":return n!==v;default:return null}}
 function tree(ctx,t){if(!t)return true;const vals=[...(t.c||[]).map(c=>cond(ctx,c)),...(t.g||[]).map(g=>tree(ctx,g))];
  if(t.op==="or"){if(vals.some(v=>v===true))return true;return vals.some(v=>v===null)?null:false}
  if(vals.some(v=>v===false))return false;return vals.some(v=>v===null)?null:true}
 function times(ctx,r){if(!r)return 1;const n=count(scopeOf(ctx,r.s),r.c,!!r.ch);if(n==null)return 0;const q=n/(+r.v||1);return (r.up?Math.ceil(q):Math.floor(q))*(+r.n||1)}
 function value(ctx,node,k){let v=+k.v;(node.m||[]).forEach(m=>{if(m.f!==k.i)return;const ok=tree(ctx,m.cd);if(ok!==true)return;const t=times(ctx,m.r);const x=+m.v;
   for(let i=0;i<(m.r?t:1);i++){if(m.y==="set")v=x;else if(m.y==="increment")v+=x;else if(m.y==="decrement")v-=x;else if(m.y==="multiply")v*=x;else if(m.y==="divide")v=x?v/x:v;else if(m.y==="floor")v=Math.floor(v);else if(m.y==="ceil")v=Math.ceil(v)}});return v}
 /* ---------- contrôle ---------- */
 const gname=(n,model)=>/^(?:weapon|wargear|options?|weapon option|melee option|ranged weapon|equipment|replace)\b/i.test(n.n||"")&&model?"choix d'équipement de « "+tr(model.n.n)+" »":"« "+tr(n.n)+" »";
 function check(u,root){const out=[];const seen=new Set();
  const visit=P=>{
   /* contraintes des entrées et groupes possibles sous P */
   slots(P.n).forEach(s=>{const N=s.n;if(!(N.k||[]).length)return;const mine=P.kids.filter(k=>k.n===N||(N.y==="g"&&k.grp.includes(N)));
    const ctx=mine[0]||{n:N,par:P,grp:s.grp,cnt:0,kids:[]};
    (N.k||[]).forEach(k=>{if(k.u)return;let n;if(k.s==="parent")n=mine.reduce((a,x)=>a+x.cnt,0);else if(k.s==="self")return;else{const sc=scopeOf(ctx,k.s);if(!sc)return;n=count(sc,N.y==="g"?N.i:N.i,true);if(N.l&&N.y!=="g")n=Math.max(n,count(sc,N.l,true))}
     const v=value(ctx,N,k);if(!isFinite(v))return;const model=up(P,y=>y.n.y==="m");
     if(k.y==="max"&&n>v){const key="max|"+N.i+"|"+(k.s==="parent"?P.n.i:k.s);if(seen.has(key+n))return;seen.add(key+n);
      /* « souple » : interdiction posée par une condition (« tous ou aucun », choix exclusif) : signalée, mais ne verrouille pas l'option dans le configurateur */
      out.push({bsd:1,soft:v<=0&&+k.v>0?1:0,msg:N.y==="g"?gname(N,model)+" : "+(v<=0?"aucun choix permis":"au plus "+v+" choix")+" ("+n+" pris)":(v<=0?"« "+tr(N.n)+" » n'est pas permis ici":"« "+tr(N.n)+" » : maximum "+v+(k.s==="parent"&&model&&N.y!=="m"?" par figurine":k.s==="parent"?"":" dans l'unité")+" ("+n+" prévus)")})}
     if(k.y==="min"&&n<v){const key="min|"+N.i+"|"+P.n.i;if(seen.has(key))return;seen.add(key);
      out.push({bsd:1,soft:1,msg:N.y==="g"?gname(N,model)+" : au moins "+v+" choix ("+n+" pris)":"« "+tr(N.n)+" » : minimum "+v+(k.s==="parent"&&model&&N.y!=="m"?" par figurine":"")+" ("+n+" prévus)"})}})});
   /* messages d'erreur de BSData */
   P.kids.forEach(x=>{(x.n.m||[]).forEach(m=>{if(m.f!=="e")return;if(tree(x,m.cd)!==true)return;const t=String(m.v||"").replace(/\{this\}/g,x.n.n);const key="e|"+t;if(seen.has(key))return;seen.add(key);out.push({bsd:1,soft:1,msg:trMsg(t)})})});
   P.kids.forEach(visit)};
  /* erreurs portées par la racine elle-même */
  (root.n.m||[]).forEach(m=>{if(m.f==="e"&&tree(root,m.cd)===true)out.push({bsd:1,soft:1,msg:trMsg(String(m.v||"").replace(/\{this\}/g,root.n.n))})});
  visit(root);return out}
 /* messages BSData les plus fréquents, en français ; noms traduits quand c'est possible */
 function trMsg(t){let m;
  if((m=/^Max (\d+) (.+?) per (\d+) models?$/i.exec(t)))return"Au plus "+m[1]+" « "+tr(m[2])+" » par tranche de "+m[3]+" figurines";
  if((m=/^Max (\d+) (.+)$/i.exec(t)))return"Au plus "+m[1]+" « "+tr(m[2])+" »";
  t=String(t).trim();
  if(/^All models must (?:be equipped with|have) the same weapons?/i.test(t))return"Toutes les figurines doivent porter la même arme";
  if((m=/^All (.+?) models must (?:be equipped with|have) the same weapons?\.?$/i.test(t)&&/^All (.+?) models/i.exec(t)))return"Toutes les figurines « "+tr(m[1])+" » doivent porter la même arme";
  if((m=/^Squad size must be (\d+)\.?$/i.exec(t)))return"L'escouade doit compter exactement "+m[1]+" figurines";
  if((m=/^Cannot take more (?:than )?(\d+) of these types? of weapons\.?$/i.exec(t)))return"Au plus "+m[1]+" armes de ce type";
  if((m=/^(\d+) Tokens? per (\d+) Models?\.?$/i.exec(t)))return m[1]+" jeton par tranche de "+m[2]+" figurines";
  if((m=/^Cannot take (.+?) with less than (\d+) models in unit\.?$/i.exec(t)))return"Impossible de prendre « "+tr(m[1])+" » avec moins de "+m[2]+" figurines dans l'unité";
  if((m=/^Can only be taken if there are (\d+) models in the squad\.?$/i.exec(t)))return"Possible seulement si l'escouade compte "+m[1]+" figurines";
  if(/^An Attached Unit can only take 1 Enhancement\.?$/i.test(t))return"Une unité rattachée ne peut recevoir qu'une seule amélioration";
  if((m=/^Requires at least (\d+) models in unit to take (?:a |an )?(.+?)\.?$/i.exec(t)))return"Il faut au moins "+m[1]+" figurines dans l'unité pour prendre « "+tr(m[2])+" »";
  if((m=/^(?:You )?cannot (?:have|take) both (?:a |an )?(.+?) and (?:a |an )?(.+?)\.?$/i.exec(t)))return"Impossible d'avoir à la fois « "+tr(m[1])+" » et « "+tr(m[2])+" »";
  if((m=/^Max (\d+) (.+?) in (?:the )?squad\.?$/i.exec(t)))return"Au plus "+m[1]+" « "+tr(m[2])+" » dans l'escouade";
  if((m=/^Max (\d+) (.+?) per (\d+) models?\.?$/i.exec(t)))return"Au plus "+m[1]+" « "+tr(m[2])+" » par tranche de "+m[3]+" figurines";
  if((m=/^Max (\d+) (.+?)\.?$/i.exec(t)))return"Au plus "+m[1]+" « "+tr(m[2])+" »";
  if((m=/^You cannot have both (?:a |an )?(.+?) and (?:a |an )?(.+?)\.?$/i.exec(t)))return"Impossible d'avoir à la fois « "+tr(m[1])+" » et « "+tr(m[2])+" »";
  if((m=/^You must take (?:a |an )?(.+?) with this option\.?$/i.exec(t)))return"Cette option impose aussi « "+tr(m[1])+" »";
  try{if(typeof trDesc==="function"){const r=trDesc(t);if(r&&(r.st==="ok"||r.st==="chk")&&(r.t||r.prop))return(r.t||r.prop)+(r.st==="ok"?"":" (à vérifier)")}}catch(_){}return t+" (BSData, anglais)"}
 /* auto-étalonnage : la configuration de base doit être reconnue et sans erreur, sinon la fiche n'est pas contrôlée */
 const CAL=new Map();
 function calibrated(lib,M,u){const key=lib.id+"|"+VER+"|"+(M&&M.rules?M.rules.length:0);if(CAL.has(key))return CAL.get(key);let ok=true,why="",r0=null;
  try{const sizes=new Set();for(let s=1;s<=40;s++)if(EQE.counts(M,s))sizes.add(s);if(!sizes.size){ok=false;why="composition non lue"}
   for(const s of [Math.min(...sizes),Math.max(...sizes)]){if(!ok)break;const figs=EQE.newFigs(M,s);if(!figs){ok=false;why="effectif "+s;break}const fin=figs.map(f=>EQE.figItems(M,f).items);const b=build(u,M,s,fin,figs);
    if(b.bad.length){ok=false;why="équipement de base non rapproché";r0=b.bad.slice(0,4).map(x=>(figs[x.fig]&&M.types[figs[x.fig].t]?M.types[figs[x.fig].t].name:"?")+":"+(x.left||(x.miss?JSON.stringify(x.miss):"non placée")));break}const e=check(u,b.root);if(e.length){ok=false;why="configuration de base refusée : "+e[0].msg;break}}}catch(err){ok=false;why=String(err&&err.message||err)}
  const r={ok,why,d:r0};if(CAL.size>800)CAL.clear();CAL.set(key,r);return r}
 /* appelé par EQE.validate : ajoute les erreurs BSData */
 let OFF=false;
 function validate(M,size,final,errors,figs){const lib=M&&M.lib;if(OFF||!lib||!data())return;const u=unitOf(lib);if(!u){M.bsd={st:"none"};return}
  /* « remplace » saisi à la main dans L'Administratum : la correction de l'administrateur prime, BSData ne la contredit pas */
  if(((M.adm&&M.adm.rel)||[]).some(r=>r.t==="rep")){M.bsd={st:"off",why:"remplacement saisi dans L'Administratum"};return}
  const cal=calibrated(lib,M,u);if(!cal.ok){M.bsd={st:"off",why:cal.why};return}
  const b=build(u,M,size,final,figs);if(b.bad.length){M.bsd={st:"partial",why:"équipement non reconnu par BSData"};return}
  const e=check(u,b.root);M.bsd={st:"on",n:e.length};e.forEach(x=>errors.push(x))}
 /* ---------- options lues dans BSData pour les phrases que le lecteur de texte ne comprend pas ---------- */
 function candidates(u){const C=[];const models=u._all.filter(isModel);const fixedOf=m=>slots(m).filter(s=>s.n.y==="x"&&s.n._fixed).flatMap(s=>s.n._gives);
  models.forEach(m=>{
   slots(m).filter(s=>s.n.y==="g").forEach(s=>{const G=s.n;const ch=(G.c||[]).filter(c=>c.y==="x");if(ch.length<2)return;const gmin=Math.max(0,...(G.k||[]).filter(k=>k.y==="min"&&!k.u).map(k=>+k.v||0));
    /* un choix par défaut n'est « remplacé » que si le groupe est obligatoire ; sinon ce sont des ajouts (drones…) */
    const def=gmin>=1?ch.find(c=>c.i===G.d||c.l===G.d)||null:null;
    if(def)ch.filter(c=>c!==def).forEach(c=>C.push({m,from:def._gives,alt:c._gives,nn:c.n}));
    else ch.forEach(c=>C.push({m,from:[],alt:c._gives,nn:c.n}))});
   /* option facultative hors choix (groupe simple « Wargear » compris) */
   slots(m).filter(s=>s.n.y==="x"&&!s.n._fixed&&s.grp.every(g=>(g.c||[]).filter(c=>c.y==="x").length<2)).forEach(s=>C.push({m,from:[],alt:s.n._gives,nn:s.n.n}))});
  /* variantes de figurine (« X w/ arme ») : comparées plus tard à l'équipement de base du type de figurine */
  /* option facultative à l'intérieur d'une option (« si équipée d'un Neo-volkite Pistol, peut prendre un Storm Shield ») : exige l'équipement de l'option parente */
  models.forEach(m=>slots(m).filter(s=>s.n.y==="x"&&!s.n._fixed).forEach(s=>(s.n.c||[]).filter(c=>c.y==="x"&&!c._fixed&&!(c.c||[]).some(z=>z.y==="g")).forEach(c=>C.push({m,from:[],alt:c._gives,nn:c.n,req:s.n._gives.slice()}))));
  models.filter(m=>/\sw\/|\swith\s/i.test(m.n)).forEach(v=>{const vf=fixedOf(v);if(vf.length)C.push({m:v,variant:vf,from:[],alt:vf})});
  /* équipement d'unité (Plasmacyte…) */
  if(!isModel(u.t))slots(u.t).filter(s=>s.n.y==="x"&&!s.n._fixed).forEach(s=>C.push({m:null,from:[],alt:s.n._gives,nn:s.n.n}));
  return C}
 function typesFor(M,m,from){const T=M.types||[];if(!m)return T.map(t=>t.i);const pre=NK(m.n.replace(/\s+(?:w\/|with)\s.*$/i,""));
  let h=T.filter(t=>t.k===pre||NK(t.name)===pre);if(!h.length)h=T.filter(t=>{const a=NK(t.name);return a.includes(pre)||pre.includes(a)||a.replace(/s$/,"")===pre.replace(/s$/,"")});
  if(!h.length&&from.length)h=T.filter(t=>from.every(n=>(M.base[t.i]||[]).some(x=>KB(x.n)===KB(n))));
  return h.length?h.map(t=>t.i):(T.length===1?[0]:null)}
 function rules(lib,M){try{if(OFF)return;const b=data();if(!b||!M||!M.types||!M.types.length)return;const u=unitOf(lib);if(!u)return;
  const opts=(lib.wp&&lib.wp.opt)||[];const covered=new Set((M.rules||[]).map(r=>r.idx));const bsdOnly=!opts.length&&(lib.src==="bsd"||!!(lib.wp&&lib.wp._bsd));
  const targets=[];opts.forEach((t,idx)=>{if(covered.has(idx)||!String(t||"").trim())return;const f=String(t).split("\n")[0].replace(/\*\*/g,"").trim();if(/^none\.?$/i.test(f)||/^\s*\*/.test(f)||/^a model can only/i.test(f)||/ is equipped with:/i.test(f))return;
   let names=[];try{names=EQE.fbNames(t)}catch(_){}const full=String(t).replace(/\*\*/g,"");targets.push({idx,t:f,keys:new Set(names.map(KB)),sk:" "+KB(full.replace(/\n/g," "))+" "})});
  /* l'équipement proposé est cité dans la phrase (et n'est pas déjà dans l'équipement de base de la figurine) */
  const baseK=new Set(Object.values(M.base||{}).flat().map(x=>KB(x.n)));
  const SPL=n=>{const p=String(n).split(/\s+(?:and|&)\s+|,\s*/i).map(x=>x.trim()).filter(Boolean);return p.length>1?p:[n]};
  const men=(T,n)=>{const k=KB(n);return T.keys.has(k)||(k.length>3&&T.sk.includes(" "+k+" "))},cit=(T,n)=>!baseK.has(KB(n))&&men(T,n);
  /* strict : TOUT ce que l'option ajoute (hors équipement de base) doit être cité dans la phrase */
  const allCit=(T,alt)=>{const nb=alt.flatMap(SPL).filter(n=>!baseK.has(KB(n)));return nb.length>0&&nb.every(n=>men(T,n))};
  /* l'option est nommée dans la phrase par son nom (« gun drone ») plutôt que par l'arme qu'elle porte : on garde le nom de la phrase */
  const cites=(T,c)=>allCit(T,c.alt)?c:(c.nn&&!/\s(?:and|&)\s|,/i.test(c.nn)&&!c.alt.every(n=>baseK.has(KB(n)))&&cit(T,c.nn)?Object.assign({},c,{alt:[c.nn]}):null);
  if(!targets.length&&!bsdOnly)return;const C=candidates(u);const added=new Set();let hit=0;
  let T0=null;const push=(c,idx,txt)=>{if(c.variant){const ty=typesFor(M,c.m,[]);if(!ty)return false;let ok=false;ty.forEach(t=>{const base=(M.base[t]||[]).map(x=>x.n),bk=base.map(KB),vk=c.variant.map(KB);
    const from=base.filter(n=>!vk.includes(KB(n))),alt=c.variant.filter(n=>!bk.includes(KB(n)));if(alt.length&&push({m:c.m,from,alt,types:[t]},idx,txt))ok=true});return ok}
   if(c.from.some(n=>SPL(n).length>1)){const f=c.from.flatMap(SPL);if(!f.every(n=>baseK.has(KB(n))))return false;c=Object.assign({},c,{from:f})}
   const types=c.types||typesFor(M,c.m,c.from);if(!types)return false;const key=idx+"|"+types.join(",")+"|"+c.from.map(KB).join("+")+">"+c.alt.map(KB).join("+");if(added.has(key))return true;added.add(key);
   /* les alternatives qui partagent le même « remplacé » forment une seule règle */
   let r=(M.rules||[]).find(r=>r.bsd&&r.idx===idx&&r.types.join(",")===types.join(",")&&r.from.map(KB).join("+")===c.from.map(KB).join("+"));
   if(!r){r={id:M.rules.length,idx,txt,types,kind:"any",k:null,per:null,cond:null,from:c.from.slice(),req:c.req?c.req.filter(n=>T0&&men(T0,n)):[],alts:[],add:!c.from.length,bsd:1};if(c.req&&!r.req.length)r.req=c.req.slice();M.rules.push(r)}
   {const sp=c.alt.flatMap(n=>{const p=String(n).split(/\s+(?:and|&)\s+|,\s*/i).map(x=>x.trim()).filter(Boolean);return p.length>1?p:[n]});
    if(!r.alts.some(a=>a.map(x=>KB(x.n)).join("+")===sp.map(KB).join("+")))r.alts.push(sp.map(n=>({n,q:1})))}return true};
  if(bsdOnly)C.forEach(c=>{if(push(c,-1,"BSData"))hit++});
  targets.forEach(T=>{T0=T;let any=false;C.forEach(c0=>{const c=cites(T,c0);if(c){if(push(c,T.idx,T.t))any=true}});
   if(any){hit++;M.issues=(M.issues||[]).filter(m=>!(M.issuesX||[]).some(z=>z.idx===T.idx&&z.msg===m));M.issuesX=(M.issuesX||[]).filter(z=>z.idx!==T.idx);(M.bsdCover=M.bsdCover||[]).push(T.idx)}});
  /* notes « * … » (doublons interdits, arme non remplaçable…) : contrôlées par les limites BSData quand la fiche est reconnue */
  if(opts.some((t,idx)=>/^\s*\*/.test(String(t||""))&&(M.issuesX||[]).some(z=>z.idx===idx))){const c=calibrated(lib,M,u);if(c.ok){const ids=new Set();opts.forEach((t,idx)=>{if(/^\s*\*/.test(String(t||"")))ids.add(idx)});
   M.issues=(M.issues||[]).filter(m=>!(M.issuesX||[]).some(z=>ids.has(z.idx)&&z.msg===m));M.issuesX=(M.issuesX||[]).filter(z=>!ids.has(z.idx));ids.forEach(i=>(M.bsdCover=M.bsdCover||[]).push(i));hit++}}
  if(hit)M.bsdRules=hit}catch(_){}}
 /* ---------- compléments de la bibliothèque ---------- */
 const SKIPAB=/^(damaged:|khorne$|nurgle$|slaanesh$|tzeentch$|deep strike$|leader$|deadly demise|feel no pain|scouts|infiltrators|stealth|lone operative|fights first|firing deck|hover$)/i;
 const sig=p=>[p.M,p.E,p.SV,p.PV,p.CD,p.CO].map(x=>String(x||"").replace(/["+]/g,"").trim()).join("|");
 function apply(){const b=data();if(!b||typeof D==="undefined"||!D.units)return 0;index();UCACHE.clear();CAL.clear();let n=0;
  /* nombre de fiches DIFFÉRENTES qui ont cette aptitude (une règle partagée par beaucoup de fiches est générique) */
  const fq=new Map();(b.u||[]).forEach(u=>(u.ab||[]).forEach(a=>{const k=NK(a.n);if(!fq.has(k))fq.set(k,new Set());fq.get(k).add(NK(u.n))}));const freq=new Map([...fq].map(([k,v])=>[k,v.size]));
  const have=new Set();const CAT=new Map();/* catalogue BSData → faction de l'appli (_c) et liste de factions (f) les plus fréquentes */
  D.units.forEach(lib=>{const u=unitOf(lib);if(!u)return;have.add(u);
   {let m=CAT.get(u.c);if(!m)CAT.set(u.c,m=new Map());const k=lib._c+"\u0001"+JSON.stringify(lib.f||[]);m.set(k,(m.get(k)||0)+1)}
   /* fiche sans données Wahapedia (composition, équipement, options) : lues dans BSData */
   if(!lib.wp&&!/\[crucible\]/i.test(lib.n)&&!/\[legends\]/i.test(u.n)){try{const L=bsdLib(u);if(L&&L.wp&&L.wp.comp.length&&L.wp.loadout){lib.wp=Object.assign({},L.wp,{id:"bsd-"+lib.id,_bsd:1});n++}}catch(_){}}
   /* profils de figurines absents (caractéristiques différentes de tous les profils existants) */
   const prs=lib.pr||(lib.pr=[]);const ex=new Set(prs.map(sig));const names=prs.map(p=>NK(p.n));
   (u.pr||[]).forEach(p=>{if(/ref\.? only/i.test(p.n))return;const q={n:p.n,M:p.M,E:p.T,SV:p.SV,PV:p.W,CD:p.LD,CO:p.OC};const inv=String(p.inv||"").match(/^(\d)\+?$/);if(inv)q.inv=inv[1];
    const k=NK(p.n);if(names.some(x=>x===k||x.includes(k)||k.includes(x)))return;if(ex.has(sig(q)))return;q._bsd=1;prs.push(q);ex.add(sig(q));n++});
   /* aptitudes absentes (propres à la fiche : les règles génériques et celles partagées par de nombreuses fiches sont ignorées) */
   const abs=lib.ab||(lib.ab=[]);const an=abs.map(a=>NK(a.n));
   (u.ab||[]).forEach(a=>{const k=NK(a.n);if(!k||!String(a.d||"").trim()||SKIPAB.test(a.n)||((freq.get(k)||0)>=4&&!/^invulnerable save/i.test(a.n)))return;
    if(an.some(x=>x===k||(x.length>5&&(x.includes(k)||k.includes(x)))||lev(x,k)<=2))return;abs.push({n:a.n,d:a.d,src:"BSData",_bsd:1});an.push(k);n++})});
  /* fiches absentes de la bibliothèque (hors « Crucible ») : ajoutées avec leur composition et leur équipement lus dans BSData */
  const add=[];  const byN=new Map();D.units.forEach(l=>{const k=NK(l.n);if(!byN.has(k))byN.set(k,[]);byN.get(k).push(l)});
  (b.u||[]).forEach(u=>{if(/\[crucible\]/i.test(u.n))return;const fw=facW(u.c);if((byN.get(NK(u.n))||[]).some(l=>(l.f||[]).some(f=>fw.some(w=>facW(f).includes(w)))))return;
   const lib=bsdLib(u);if(!lib)return;
   /* même faction que les autres fiches de ce catalogue (ex. Tactical Squad → Space Marines, tous Chapitres) */
   const m=CAT.get(u.c);if(m&&m.size){const [k]=[...m].sort((a,b)=>b[1]-a[1])[0];const i=k.indexOf("\u0001");lib._c=k.slice(0,i);try{const f=JSON.parse(k.slice(i+1));if(f.length)lib.f=f}catch(_){}}else return;
   add.push(lib);n++});
  /* ajout en une fois : l'index des noms d'armes (lckIdx) dépend du nombre de fiches, il ne doit pas être recalculé à chaque ajout */
  add.forEach(lib=>{D.units.push(lib);D.byId[lib.id]=lib});
  D.bsdN=n;return n}
 function lev(a,b){if(a===b)return 0;if(Math.abs(a.length-b.length)>2)return 9;const d=[];for(let i=0;i<=a.length;i++){d[i]=[i];for(let j=1;j<=b.length;j++)d[i][j]=i?Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1)):j}return d[a.length][b.length]}
 /* fiche de bibliothèque construite depuis BSData : composition et équipement de base lus dans l'arbre */
 function bsdLib(u0){const u=prep(u0);const models=u._all.filter(isModel);if(!models.length&&u.t.y!=="m")return null;const ms=u.t.y==="m"?[u.t]:models;
  const minmax=m=>{let lo=0,hi=0;(m.k||[]).forEach(k=>{if(k.s!=="parent")return;if(k.y==="min")lo=+k.v;if(k.y==="max")hi=+k.v});return[lo,hi||lo||1]};
  const comp=[],load=[];const fixedOf=m=>{const out=[];slots(m).forEach(s=>{if(s.n.y==="x"&&s.n._fixed)out.push(...s.n._gives);if(s.n.y==="g"){const G=s.n,d=(G.c||[]).find(c=>c.i===G.d||c.l===G.d);if(d&&(G.k||[]).some(k=>k.y==="min"&&+k.v>=1))out.push(...d._gives)}});return out};
  const gb=new Map();u._all.filter(n=>n.y==="g"&&(n.c||[]).some(isModel)).forEach(g=>{let lo=null,hi=null;(g.k||[]).forEach(k=>{if(k.s!=="parent"||k.u)return;if(k.y==="min")lo=+k.v;if(k.y==="max")hi=+k.v});if(lo!=null||hi!=null)gb.set(g,{lo,hi})});
  const bounds=m=>{let [lo,hi]=minmax(m);const g=m._p&&m._p.y==="g"?gb.get(m._p):null;if(g){const isVar=x=>/\sw\/|\swith\s/i.test(x.n)&&minmax(x)[0]===0;const sib=(m._p.c||[]).filter(x=>isModel(x)&&x!==m&&!isVar(x));const fixed=sib.reduce((a,x)=>{const [l,h]=minmax(x);return a+(l===h?l:0)},0);
    if(!isVar(m)&&sib.every(x=>{const [l,h]=minmax(x);return l===h})){if(g.lo!=null)lo=Math.max(lo,g.lo-fixed);if(g.hi!=null)hi=Math.min(hi,g.hi-fixed)}}return[lo,Math.max(lo,hi)]};
  ms.forEach(m=>{const [lo,hi]=u.t.y==="m"?[1,1]:bounds(m);if(/\sw\/|\swith\s/i.test(m.n)&&lo===0)return;comp.push((lo===hi?lo:lo+"-"+hi)+" "+m.n);const f=fixedOf(m);if(f.length)load.push("**"+(ms.length===1?"This model":"Every "+m.n)+" is equipped with:** "+f.map(x=>"1 "+x).join("; ")+".")});
  const rw=[],mw=[];(u.w||[]).forEach(w=>{const o={n:w.n,r:w.r,a:w.a,sk:w.sk,s:w.s,ap:w.ap,d:w.d,kw:String(w.kw||"").split(",").map(x=>x.trim()).filter(x=>x&&x!=="-")};(w.m?mw:rw).push(o)});
  const pr=(u.pr||[]).filter(p=>!/ref\.? only/i.test(p.n)).map(p=>{const q={n:p.n,M:p.M,E:p.T,SV:p.SV,PV:p.W,CD:p.LD,CO:p.OC};const inv=String(p.inv||"").match(/^(\d)\+?$/);if(inv)q.inv=inv[1];return q});
  const fac=short(u.c);const id="bsd:"+NK(u.c)+"|"+NK(u.n);
  return{id,n:u.n,kw:u.kw||[],pr,rw,mw,ab:(u.ab||[]).map(a=>({n:a.n,d:a.d})),pts:null,sz:null,f:[fac],ids:{[fac]:id},_c:"bsd",src:"bsd",wp:{id,role:"",loadout:load.join("\n\n"),comp,opt:[],transport:"",link:"",pc:null,leads:[],ledby:[]},h:"bsd"}}
 /* état pour l'affichage (fiche de la bibliothèque, L'Administratum) */
 function status(lib){if(!data())return{st:"none",txt:"Données BSData non chargées"};const u=unitOf(lib);if(!u)return{st:"none",txt:"Fiche absente de BSData"};
  let M=null;try{M=EQE.model(lib)}catch(_){}if(!M||!M.usable)return{st:"off",txt:"Composition non lue : contrôle BSData impossible"};
  const c=calibrated(lib,M,u);return c.ok?{st:"on",txt:"Restrictions BSData actives"+(M.bsdRules?" · "+M.bsdRules+" option(s) lue(s) dans BSData":""),u}:{st:"off",txt:"Contrôle BSData désactivé pour cette fiche ("+c.why+")",u}}
 return{apply,rules,validate,unitOf,status,check,build,calibrated,index,candidates,_kb:n=>KB(n),_tr:trMsg,_D:()=>(typeof D!=="undefined"?D:null),_init:()=>(typeof init==="function"?init():null),_eqe:()=>EQE,_off:v=>{OFF=!!v}}})();
function bsdApply(){try{return BSD.apply()}catch(_){return 0}}
function bsdRules(lib,M){try{BSD.rules(lib,M)}catch(_){}}
function bsdCheck(M,size,final,errors,figs){try{BSD.validate(M,size,final,errors,figs)}catch(_){}}
window.BSD=BSD;
