/* ===== Effets d'équipement =====
   Catégorie DISTINCTE des profils d'armes : un équipement sans profil d'arme (bouclier, étendard, drone, heaume…) peut apporter une caractéristique
   à la figurine par l'intermédiaire d'une aptitude de la fiche (« Combat Shield : cette figurine possède une sauvegarde invulnérable de 5+ »).
   • détection : on rapproche les noms d'équipement des options et les aptitudes DE LA MÊME FICHE, puis on lit la valeur explicitement écrite dans le texte ;
   • rien n'est inventé : chaque effet cite le texte source ; une valeur absente du texte n'est jamais créée ;
   • natif / conditionnel : le profil (sauvegarde invulnérable du profil, aptitude indépendante) reste actif en permanence ; un effet conditionnel n'existe
     que si l'équipement est porté et ne remplace jamais une caractéristique native plus favorable ;
   • local : les validations sont enregistrées PAR FICHE (cx.fx[<fiche>]) ; rien n'est appliqué à une autre fiche sans vérification et choix volontaire ;
   • le moteur d'équipement, les profils d'armes et les restrictions ne sont pas modifiés : ce module les complète. */
const FXLAB={inv:"Sauvegarde invulnérable",fnp:"Insensible à la douleur",dmgred:"Réduction de dégâts",oth:"Autre effet"};
/* caractéristiques du profil : [nom, abréviation, sens (1 = plus haut est meilleur, -1 = plus bas est meilleur)] */
const FXST={M:["Mouvement","Mvt",1],E:["Endurance","End.",1],SV:["Sauvegarde d'armure","Svg",-1],PV:["Points de vie","PV",1],CD:["Commandement","Cd",-1],CO:["Contrôle d'objectif","CO",1]};
const FXWS={A:"Attaques",F:"Force",PA:"PA",D:"Dégâts"};
const FXRE={M:/\bmove\b/i,E:/\btoughness\b/i,SV:/\bsave\b/i,PV:/\bwounds?\b|\bW\b/i,CD:/\bleadership\b|\bLd\b/i,CO:/\bobjective control\b|\bOC\b/i};
let FXV=0;const FXC=new WeakMap();
function fxChanged(){FXV++}
/* ---------- textes ---------- */
const fxT=s=>String(s==null?"":s).replace(/\*\*|\^\^|__/g,"").replace(/[’`]/g,"'").replace(/\u00a0/g," ").replace(/[ \t]+/g," ").trim();
const fxN=s=>fxT(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9' ]+/g," ").replace(/\s+/g," ").trim();
/* clé d'un nom d'équipement ou d'aptitude : insensible à la casse, au pluriel, aux articles, aux quantités, aux « 's » et à l'astérisque */
function fxKey(n){const s=fxN(String(n||"").replace(/\*+/g,"")).replace(/^(?:up to\s+)?\d+\s*[x×]?\s*/,"").replace(/^(?:an?|one|the|additional|any number of)\s+/,"").replace(/'s\b/g,"").replace(/'/g,"").replace(/\barmor\b/g,"armour");
 return s.split(" ").filter(Boolean).map(w=>w.length>3&&/[sx]$/.test(w)&&!/(?:ss|us)$/.test(w)?w.slice(0,-1):w).join(" ")}
const fxBase=n=>{try{return lckBase(n)}catch(_){return fxKey(n)}};
/* empreinte du texte d'une aptitude : insensible aux espaces, retours à la ligne et marques de gras (deux fiches au même texte ont la même empreinte) */
const fxTH=s=>fxHash(fxT(s).replace(/\s+/g," "));
const fxHash=s=>{try{return eqHash(String(s))}catch(_){let a=5381;s=String(s);for(let i=0;i<s.length;i++)a=((a<<5)+a+s.charCodeAt(i))|0;return(a>>>0).toString(36)}};
/* mots de matériel : un nom qui en contient un (bouclier, étendard, drone…) désigne un équipement SANS profil d'arme, jamais une arme d'un autre genre (« Relic Shield » ≠ « Relic Weapon ») */
const FXGEAR=/^(?:shield|shieldvane|aegis|drone|banner|icon|standard|vexilla|helm|crest|collar|amulet|talisman|familiar|generator|dome|halo|warding|cloak|sarcophagus|vox|beacon|augur|uplink|sensor|orb|nuncio|projector|mandible|medipack|narthecium|rod|prow|platform|totem|trophy)$/;
const fxGearWords=n=>fxKey(n).split(" ").filter(w=>FXGEAR.test(w));
const fxIsGear=n=>fxGearWords(n).length>0;
/* ---------- extraction d'une valeur explicite dans un texte d'aptitude ---------- */
function fxClauses(text){const out=[];let lead=null;
 String(text==null?"":text).split(/\n/).forEach(raw=>{const bullet=/^\s*(?:[-–•*]|\d+[.)])\s+/.test(raw)||/^\s{2,}\S/.test(raw),t0=fxT(raw).replace(/^[\s\-–•*]+/,"").trim();if(!t0)return;if(!bullet)lead=null;
  /* « While a unit is riled up: » / « Models in this unit: » : les puces qui suivent héritent de la condition et du sujet de l'en-tête */
  if(/:\s*$/.test(t0)){lead={cond:FXCOND.test(t0)||!!(lead&&lead.cond),sj:FXSUBJ(t0.toLowerCase())||(lead&&lead.sj)||""};out.push({t:t0,lead:null});return}
  t0.replace(/([.!?])\s+(?=[A-Z(\-•])/g,"$1\n").replace(/\s+and\s+(?=each time\b)/gi,"\n").split(/\n+|•/).map(x=>x.replace(/^[\s\-–]+/,"").trim()).filter(Boolean).forEach(x=>out.push({t:x,lead}))});
 return out}
const FXCOND=/\b(?:tant que|lorsque|pendant|une fois par|au d[ée]but|sauf si|change (?:this|the) model|infantry only|replace the list|remove the|keywords?|while|if|when|once per|once,|until|each time|at the start|at the end|in your|can only|cannot|unless|within|battle-shocked|during|after|before|first time|if equipped)\b/i;
const FXSUBJ=l=>{if(/\b(?:le porteur|ce mod[èe]le|le mod[èe]le)\b/.test(l)&&!/\bmod[èe]les? de (?:cette|l'|la) unit/.test(l))return"bearer";if(/\bmod[èe]les? (?:de|dans) (?:cette|l'|la) unit[ée](?![a-zà-ÿ])/.test(l))return"unit";if(/\bcette unit[ée](?![a-zà-ÿ])/.test(l))return"self";if(/\bthat unit\b|\bfriendly\b|\bthose models\b|\bunits? (?:that|within|wholly)\b/.test(l))return"unit";if(/\bmodels in (?:the bearer's unit|this unit|that unit|the unit)\b|\beach model in\b|\bmodels in this unit\b/.test(l))return /\bleading\b/.test(l)?"led":"unit";if(/\b(?:leading a unit|is leading)\b/.test(l))return"led";if(/\b(?:the bearer|this model|the model)\b/.test(l))return"bearer";if(/\bthis unit\b/.test(l))return"self";return""};
const FXQ=l=>{const m=/\bagainst ([a-z' -]+?)(?:[.,;:]|$| and each| and the)/.exec(l);return m?m[1].trim():""};
const FXQFR={"ranged attacks":"contre les attaques à distance","melee attacks":"contre les attaques de mêlée","psychic attacks":"contre les attaques psychiques","mortal wounds":"contre les blessures mortelles","psychic attacks and mortal wounds":"contre les attaques psychiques et les blessures mortelles","mortal wounds and psychic attacks":"contre les attaques psychiques et les blessures mortelles"};
const fxQFr=q=>q?(FXQFR[q]||"contre : "+q):"";
/* effets lisibles dans une clause (en anglais, langue de la source) ; ok = effet simple (porteur seul, sans condition ni précision) */
function fxAtoms(clause,ctx,lead){const l=fxT(clause).toLowerCase(),out=[],sj=FXSUBJ(l)||(lead&&lead.sj)||"",cond=FXCOND.test(l)||!!(lead&&lead.cond),q=FXQ(l);
 const push=a=>{a.sc=a.sc||(sj==="self"?(ctx&&ctx.single?"bearer":"unit"):sj||"bearer");if(ctx&&ctx.single&&a.sc==="unit")a.sc="bearer";a.bw=/\bthe bearer\b/.test(l)?1:0;a.q=a.q||q;a.cd=cond&&!q&&a.k!=="dmgred"?1:0;a.raw=fxT(clause).slice(0,160);a.ok=a.sc==="bearer"&&!a.q&&!a.cd&&(sj!==""||(ctx&&ctx.single));out.push(a)};
 const has=/\b(?:has|have|gains?|gets?)\b/.test(l);
 /* sauvegarde invulnérable : « a 5+ invulnerable save », « 4+ InSv », « invulnerable save of 4+ » */
 {let m=/(\d)\s*\+\s*\**\s*(?:invulnerable save|invulnerable|invsv|insv|invuln)\b/i.exec(l)||/\b(?:invulnerable save|invsv|insv)\s*(?:of|:)?\s*(\d)\s*\+/i.exec(l)||/(\d)\s*\+\+/.exec(l);
  if(m&&has&&!/\b(?:cannot|no invulnerable|has no)\b/.test(l)){const v=+m[1];if(v>=2&&v<=6)push({k:"inv",op:"set",v})}}
 /* sauvegarde invulnérable écrite en français : « a une sauvegarde invulnérable de 5+ » */
 {const m=/sauvegarde invuln[ée]rable\s*(?:de\s*)?(\d)\s*\+/i.exec(l)||/(\d)\s*\+\s*(?:de\s*)?sauvegarde invuln[ée]rable/i.exec(l);
  if(m&&/\b(?:a|ont|poss[èe]de|poss[èe]dent|b[ée]n[ée]ficie|b[ée]n[ée]ficient|conf[èe]re|obtient|gagne)\b/.test(l)&&!/\b(?:ne peut pas|aucune|pas de)\b/.test(l)){const v=+m[1];if(v>=2&&v<=6)push({k:"inv",op:"set",v})}}
 {const m=/insensible [àa] la douleur\s*(\d)\s*\+/i.exec(l);if(m&&/\b(?:a|ont|poss[èe]de|b[ée]n[ée]ficie|conf[èe]re)\b/.test(l)){const v=+m[1];if(v>=2&&v<=6)push({k:"fnp",op:"set",v})}}
 /* insensible à la douleur */
 {const m=/feel no pain\s*(\d)\s*\+/i.exec(l);if(m&&has){const v=+m[1];if(v>=2&&v<=6)push({k:"fnp",op:"set",v})}}
 /* réduction de dégâts : « each time an attack is allocated to the bearer, subtract 1 from the Damage characteristic of that attack » */
 {const m=/each time an attack is allocated to (?:the bearer|this model)[^.]*?subtract (\d+) from the damage characteristic/i.exec(l);if(m)push({k:"dmgred",op:"add",v:+m[1],sc:"bearer",ok:true})}
 /* caractéristique fixée : « has a Wounds characteristic of 4 » ; « has a 3+ Save characteristic » ; « Move characteristic of 8" » */
 if(has||/characteristic of/.test(l)){Object.keys(FXRE).forEach(s=>{const sn={M:"move",E:"toughness",SV:"save",PV:"wounds",CD:"leadership",CO:"objective control|oc"}[s];
   const a=new RegExp("(\\d+)(\"|\\+)?\\s*(?:"+sn+")\\s+characteristic","i").exec(l),b=new RegExp("(?:"+sn+")\\s+characteristic\\s+of\\s+(\\d+)(\"|\\+)?","i").exec(l),m=a||b;
   if(m&&!/\badd \d+ to\b|\bimprove\b|\bsubtract\b/.test(l.slice(0,Math.max(0,l.indexOf(m[0]))))){const v=+m[1];if(Number.isFinite(v))push({k:"stat",s,op:"set",v})}})}
 /* ajout : « Add 1 to the bearer's Wounds characteristic », « has +1 W », « +1 OC » */
 {const re=/add (\d+) to the (?:bearer's |this model's |models' )?(wounds?|toughness|objective control|move|leadership) characteristic/i,m=re.exec(l);if(m){const s={wound:"PV",wounds:"PV",toughness:"E",move:"M","objective control":"CO",leadership:"CD"}[m[2].toLowerCase()];if(s&&s!=="CD")push({k:"stat",s,op:"add",v:+m[1]})}
  const m2=/\bhas \+(\d)\s*\**(W|OC|T|M)\b/.exec(fxT(clause));if(m2){const s={W:"PV",OC:"CO",T:"E",M:"M"}[m2[2]];if(s)push({k:"stat",s,op:"add",v:+m2[1]})}
  const m3=/improve the (leadership|save) characteristic of (?:the bearer|models in [a-z' ]+?|this model) by (\d+)/i.exec(l);if(m3)push({k:"stat",s:m3[1]==="leadership"?"CD":"SV",op:"add",v:-(+m3[2])})}
 /* armes du porteur : « Add 1 to the Attacks and Strength characteristics of the bearer's melee weapons » */
 {const m=/add (\d+) to the (attacks|strength|damage|armour penetration)(?: and (attacks|strength|damage|armour penetration))?(?: characteristics?)? of the bearer's (melee|ranged)? ?weapons/i.exec(l);
  if(m){[m[2],m[3]].filter(Boolean).forEach(x=>{const s={attacks:"A",strength:"F",damage:"D","armour penetration":"PA"}[x.toLowerCase()];push({k:"wpn",s,w:(m[4]||"all").toLowerCase(),op:"add",v:+m[1],sc:"bearer"})})}
  const b=/(ranged|melee) weapons have a (ballistic|weapon) skill characteristic of (\d)\s*\+/i.exec(l);if(b)push({k:"wpn",s:b[2].toLowerCase()==="ballistic"?"CT":"CC",w:b[1].toLowerCase(),op:"set",v:+b[3],sc:"bearer"});
  const c=/(?:bearer's )?(melee|ranged)? ?weapons have an? (attacks|strength|damage|armour penetration) characteristic of (-?\d+)\b/i.exec(l);if(c&&!b){const s={attacks:"A",strength:"F",damage:"D","armour penetration":"PA"}[c[2].toLowerCase()];push({k:"wpn",s,w:(c[1]||"all").toLowerCase(),op:"set",v:+c[3],sc:"bearer"})}}
 return out}
/* toutes les valeurs explicites d'un texte (sans doublon) */
function fxExtract(text,ctx){const seen=new Set(),out=[];fxClauses(text).forEach(c=>fxAtoms(c.t,ctx,c.lead).forEach(a=>{const k=[a.k,a.s||"",a.w||"",a.op,a.v,a.q,a.sc].join("|");if(seen.has(k))return;seen.add(k);out.push(a)}));return out}
/* libellé français d'un effet */
function fxVal(a){if(a.k==="inv"||a.k==="fnp")return a.v+"+";if(a.k==="dmgred")return String(a.v);if(a.k==="stat"){const s=a.s;if(a.op==="set")return s==="M"?a.v+'"':(s==="SV"||s==="CD")?a.v+"+":String(a.v);const sg=FXST[s]&&FXST[s][2]<0?-a.v:a.v;return(sg>=0?"+":"−")+Math.abs(a.v)}return a.op==="add"?(a.v>=0?"+":"−")+Math.abs(a.v):a.v+"+"}
function fxLabel(a,short){let t;
 if(a.k==="inv")t=(short?"Inv. ":"Sauvegarde invulnérable ")+a.v+"+";else if(a.k==="fnp")t=(short?"Insens. ":"Insensible à la douleur ")+a.v+"+";else if(a.k==="dmgred")t="Réduction de dégâts "+a.v;
 else if(a.k==="stat"){const n=FXST[a.s]?FXST[a.s][0]:a.s;if(a.op==="set")t=n+" "+fxVal(a);else{const imp=FXST[a.s]&&FXST[a.s][2]<0;t=(a.v!==0?(imp?(a.v<0?"Améliore ":"Dégrade "):(a.v>0?"":"")):"")+n+" "+(imp?"":(a.v>=0?"+":"−"))+(imp?Math.abs(a.v):Math.abs(a.v))}}
 else if(a.k==="wpn"){const w=a.w==="melee"?"armes de mêlée":a.w==="ranged"?"armes de tir":"armes";t=a.s==="CT"||a.s==="CC"?"Armes "+(a.w==="melee"?"de mêlée":a.w==="ranged"?"de tir":"")+" : "+(a.s==="CT"?"CT":"CC")+" "+a.v+"+":"Porteur : "+w+" — "+(FXWS[a.s]||a.s)+" "+(a.op==="add"?(a.v>=0?"+":"−")+Math.abs(a.v):a.v)}
 else t=a.txt||FXLAB.oth;
 return t+(a.q?" ("+fxQFr(a.q)+")":"")}
/* ---------- détection : équipements des options ↔ aptitudes DE LA FICHE ---------- */
const FXABSKIP=/^(?:core|faction|primarch|fortification|wargear profile)/i;
const FXWPNTXT=/\b(?:this weapon|that weapon|weapon profile|made with this weapon|attacks? made with)\b/i;
function fxMatch(eqN,abN){const a=fxKey(eqN),b=fxKey(abN);if(!a||!b)return null;
 if(a===b)return{tier:1,conf:.95,why:"nom identique"};
 let fa="",fb="";try{fa=fxKey(tName(eqN).t);fb=fxKey(tAB(abN).t)}catch(_){}
 if(fa&&fa===fb)return{tier:2,conf:.8,why:"même nom en français"};
 try{if(lckBase(eqN)===lckBase(abN))return{tier:2,conf:.85,why:"variante de nom connue"}}catch(_){}
 const ta=a.split(" "),tb=b.split(" "),sa=new Set(ta),sb=new Set(tb);
 if((ta.length>=2||tb.length>=2)&&(ta.every(x=>sb.has(x))||tb.every(x=>sa.has(x))))return{tier:3,conf:.6,why:"un des noms contient l'autre"};
 const la=ta[ta.length-1],lb=tb[tb.length-1];if(la===lb&&fxIsGear(la))return{tier:3,conf:.5,why:"même type d'objet (« "+la+" »)"};
 return null}
const fxFrag=n=>{try{return eqSentenceLike(n)||/[,;]/.test(String(n))}catch(_){return false}};
const fxMention=(key,text)=>{const t=" "+fxN(text).replace(/'s\b/g,"").replace(/'/g,"")+" ";return t.includes(" "+key+" ")||t.includes(" "+key+"s ")};
const fxCanon=lib=>{try{const a=eqAdm(lib);return a&&a.canon?a.canon:null}catch(_){return null}};
function fxSingle(lib){try{const M=EQE.model(lib);return!!(M&&M.types&&M.types.length===1&&M.types[0].min===1&&M.types[0].max===1)}catch(_){return false}}
/* détection brute (sans les décisions de l'administrateur) */
function fxDetect(lib){const out={cands:[],links:[],natives:[],abOther:[],abGear:[],eqNone:[],eqs:[],single:fxSingle(lib)};if(!lib)return out;
 let N=null;try{N=EQE.names(lib)}catch(_){}
 const seen=new Set();((N&&N.names)||[]).forEach(x=>{const key=x&&x.n?fxKey(x.n):"";if(!key||seen.has(key))return;seen.add(key);out.eqs.push({n:x.n,k:fxBase(x.n),key})});
 const ctx={single:out.single},abs=(lib.ab||[]).filter(a=>a&&a.n&&!FXABSKIP.test(a.ty||"")&&!FXWPNTXT.test(String(a.d||""))),linked=new Set(),byId=new Map(),eqHit=new Set();
 const add=(e,a,ai,m,at)=>{const abKey=fxKey(a.n),id="x"+fxHash(e.key+"|"+abKey+"|"+at.k+":"+(at.s||"")+":"+(at.w||"")+":"+(at.q||""));
  const why=[];let st="chk";if(m.tier===1&&at.ok)st="auto";else{if(m.tier>1)why.push("nom proche : "+m.why);if(m.tier===1&&at.sc==="unit")why.push("effet sur toute l'unité");else if(m.tier===1&&at.sc==="led")why.push("effet sur l'unité dirigée : sans effet sur cette figurine");if(at.q)why.push("précision du texte : "+fxQFr(at.q));if(at.cd)why.push("condition dans le texte")}
  const c={id,eq:{n:e.n,k:e.k,key:e.key},ab:{n:a.n,d:String(a.d||""),h:fxTH(a.d),ty:a.ty||""},tier:m.tier,conf:m.conf,why:m.why,a:Object.assign({},at),det:Object.assign({},at),st,why2:why,by:"auto",cond:null,ty:[],note:""};
  const old=byId.get(id);if(old){if(c.tier<old.tier||(c.tier===old.tier&&c.conf>old.conf))byId.set(id,Object.assign(c,{dup:(old.dup||0)+1}));else old.dup=(old.dup||0)+1;return}byId.set(id,c)};
 abs.forEach((a,ai)=>{const atoms=fxExtract(a.d,ctx);let hit=false;
  out.eqs.forEach(e=>{const m=fxMatch(e.n,a.n);if(!m)return;hit=true;linked.add(ai);eqHit.add(e.key);if(!atoms.length)out.links.push({eq:{n:e.n,k:e.k,key:e.key},ab:{n:a.n,d:String(a.d||"")},tier:m.tier,why:m.why});else atoms.forEach(at=>add(e,a,ai,m,at))});
  /* à défaut de nom proche : l'aptitude cite l'équipement dans son texte (confiance faible, toujours à vérifier) */
  if(!hit&&atoms.length)out.eqs.forEach(e=>{if(e.key.split(" ").length<2&&!fxIsGear(e.key))return;if(fxMention(e.key,a.d)){linked.add(ai);eqHit.add(e.key);atoms.forEach(at=>add(e,a,ai,{tier:4,conf:.45,why:"l'aptitude cite l'équipement dans son texte"},at))}})});
 /* deux aptitudes de même équipement qui donnent des valeurs différentes pour la même caractéristique : on ne choisit pas à la place de l'administrateur */
 const list=[...byId.values()],grp=new Map();list.forEach(c=>{const g=[c.eq.key,c.a.k,c.a.s||"",c.a.w||"",c.a.q||"",c.a.sc].join("|");(grp.get(g)||grp.set(g,[]).get(g)).push(c)});
 grp.forEach(l=>{if(new Set(l.map(c=>c.a.v)).size>1)l.forEach(c=>{c.st="chk";c.why2=(c.why2||[]).concat(["valeurs différentes selon les aptitudes"])});
  /* même équipement, même effet par un nom plus lointain : on garde le meilleur rapprochement */
  const best=Math.min(...l.map(c=>c.tier));l.forEach(c=>{if(c.tier>best&&l.some(o=>o!==c&&o.tier===best&&o.a.v===c.a.v))c.drop=true})});
 /* noms d'équipement en phrase (fragment d'une option que l'appli ne comprend pas) : une seule proposition par aptitude et par effet, et aucune si un nom propre existe déjà */
 {const g2=new Map();list.forEach(c=>{const k=fxKey(c.ab.n)+"|"+c.a.k+":"+(c.a.s||"")+":"+(c.a.w||"")+":"+(c.a.q||"")+":"+c.a.v;(g2.get(k)||g2.set(k,[]).get(k)).push(c)});
  g2.forEach(l=>{const fr=l.filter(c=>fxFrag(c.eq.n)),ok=l.filter(c=>!fxFrag(c.eq.n));if(!fr.length)return;if(ok.length){fr.forEach(c=>c.drop=true);return}
   const keep=fr.find(c=>fxKey(c.eq.n).endsWith(fxKey(c.ab.n)))||fr[0];fr.forEach(c=>{if(c!==keep)c.drop=true});keep.why2=(keep.why2||[]).concat(["nom d'équipement incomplet : phrase d'une option que l'appli ne comprend pas"])})}
 out.cands=list.filter(c=>!c.drop);
 /* aptitudes sans équipement correspondant : natives si l'effet est simple, sinon conservées telles quelles */
 (lib.ab||[]).forEach(a=>{const nm=/^feel no pain\s*(\d)\s*\+?\s*(\*)?/i.exec(String(a&&a.n||"").trim());if(nm&&!out.natives.some(x=>x.k==="fnp"&&x.ab===a.n))out.natives.push({k:"fnp",v:+nm[1],star:!!nm[2],ab:a.n,txt:String(a.d||"")})});
 abs.forEach((a,ai)=>{if(linked.has(ai))return;if(/^feel no pain\s*\d/i.test(String(a.n||"").trim()))return;
  /* une aptitude qui décrit un objet (nom de bouclier, type « Wargear », « the bearer ») n'est JAMAIS une caractéristique native : sans équipement correspondant dans les options, elle reste indépendante */
  const all=fxExtract(a.d,ctx),gearLike=fxIsGear(a.n)||/^wargear/i.test(a.ty||""),at=all.filter(x=>x.ok&&!x.bw&&!gearLike&&(x.k==="inv"||x.k==="fnp"||x.k==="dmgred"));
  if(at.length)at.forEach(x=>out.natives.push({k:x.k,v:x.v,ab:a.n,txt:String(a.d||""),raw:x.raw}));else{out.abOther.push({n:a.n,d:String(a.d||"")});if(all.length&&(gearLike||all.some(x=>x.bw)))out.abGear.push({n:a.n,d:String(a.d||""),labels:[...new Set(all.map(x=>fxLabel(x)))]})}});
 out.eqNone=out.eqs.filter(e=>!eqHit.has(e.key));return out}
/* l'équipement fait-il partie de ce que le moteur d'options permet de porter (équipement de base ou option comprise) ? sinon l'effet n'a aucune figurine à qui s'appliquer */
function fxReach(lib,c){try{const M=EQE.model(lib);if(!M)return true;const canon=fxCanon(lib),ks=fxKeys(c,canon),it=new Set(),add=n=>{if(n)it.add(fxBase(typeof n==="string"?n:n.n))};
 Object.values(M.base||{}).forEach(l=>(l||[]).forEach(add));(M.rules||[]).forEach(r=>{(r.from||[]).forEach(add);(r.alts||[]).forEach(a=>a.forEach(add))});
 for(const k of ks)if(it.has(k))return true;return false}catch(_){return true}}
/* ---------- décisions de l'administrateur : cx.fx[<fiche>] — locales à la fiche, jamais propagées automatiquement ---------- */
const fxRec=lib=>{try{const r=(cx().fx||{})[lib.id];return r&&typeof r==='object'&&r.d&&typeof r.d==='object'?r:null}catch(_){return null}};
const fxOn=c=>c.st==="auto"||c.st==="ok";
/* détection + décisions : état de chaque effet = auto (reconnu automatiquement) · ok (validé) · chk (à vérifier) · ko (refusé) */
function fxResolve(lib){if(!lib)return{cands:[],natives:[],abOther:[],abGear:[],links:[],eqNone:[],eqs:[],single:false};const h=FXC.get(lib);if(h&&h.v===FXV)return h.r;
 const det=fxDetect(lib),rec=fxRec(lib),out=[],ids=new Set();
 det.cands.forEach(c=>{ids.add(c.id);const r=rec&&rec.d&&rec.d[c.id];if(!r||typeof r!=="object"){out.push(c);return}
  const m=Object.assign({},c,{rec:r,det:c.det||c.a,st:r.st==="ko"?"ko":"ok",by:r.by||"admin",note:r.note||"",cond:r.cond||null,ty:r.ty||[]});if(r.st!=="ko"&&r.a&&typeof r.a==="object"&&r.a.k)m.a=Object.assign({},r.a);
  m.srcChanged=!!(r.ab&&r.ab.h&&r.ab.h!==c.ab.h);out.push(m)});
 if(rec&&rec.d)Object.keys(rec.d).forEach(id=>{if(ids.has(id))return;const r=rec.d[id];if(!r||typeof r!=="object"||!r.a||typeof r.a!=="object"||!r.eq||typeof r.eq!=="object")return;out.push({id,eq:r.eq||{n:"",k:"",key:""},ab:Object.assign({n:"",d:"",h:""},r.ab||{}),tier:0,conf:1,why:r.by==="copie"?"copiée depuis une autre fiche après vérification":"ajoutée par toi",a:Object.assign({},r.a),det:Object.assign({},r.a),st:r.st==="ko"?"ko":"ok",by:r.by||"manuel",cond:r.cond||null,ty:r.ty||[],note:r.note||"",rec:r,orphan:true,why2:[]})});
 const R={cands:out,natives:det.natives,abOther:det.abOther,abGear:det.abGear,links:det.links,eqNone:det.eqNone,eqs:det.eqs,single:det.single};FXC.set(lib,{v:FXV,r:R});return R}
/* clés sous lesquelles un équipement peut être porté : son nom et le nom canonique choisi par l'administrateur — sauf si l'association relie un matériel (bouclier…) à une arme d'un autre genre : l'effet ne passe jamais par une telle association */
const fxKeys=(c,canon)=>{const s=new Set([fxBase(c.eq.n)]);if(canon){try{const w=canon(c.eq.n);if(w&&eqGearOk(c.eq.n,w))s.add(fxBase(w))}catch(_){}}return s};
const fxNum=s=>{const m=/-?\d+/.exec(String(s==null?"":s));return m?+m[0]:null};
const fxFmt=(s,v)=>s==="M"?v+'"':(s==="SV"||s==="CD")?v+"+":String(v);
const fxBetter=(a,b,dir)=>dir>0?a>b:a<b;
/* ---------- caractéristiques d'UNE figurine : profil d'origine (jamais modifié) + natives + effets actifs de l'équipement porté ---------- */
function fxFigure(lib,M,size,figs,v,i,pr){const out={cells:[],mods:{},list:[],extra:[],pending:[],skipped:[],active:[]};
 if(!lib||!M||!figs||!v||!v.final||!figs[i])return out;
 const R=fxResolve(lib),canon=fxCanon(lib),t=M.types&&M.types[figs[i].t],keysOf=j=>{const s=new Set();(v.final[j]||[]).forEach(x=>{if((x.q||0)>0)s.add(fxBase(x.n))});return s},mine=keysOf(i),all=v.final.map((_,j)=>keysOf(j));
 const carries=(c,set)=>{for(const k of fxKeys(c,canon))if(set.has(k))return true;return false};
 const condOk=c=>{if(c.ty&&c.ty.length&&!(t&&c.ty.includes(t.k)))return false;const cd=c.cond;if(!cd)return true;
  if(cd.with&&cd.with.length&&!cd.with.every(n=>mine.has(fxBase(n))))return false;if(cd.without&&cd.without.length&&cd.without.some(n=>mine.has(fxBase(n))))return false;
  if(cd.size&&cd.size.n){const ok=cd.size.op==="<="?size<=cd.size.n:size>=cd.size.n;if(!ok)return false}return true};
 const act=[],dupK=new Set();
 R.cands.forEach(c=>{const sees=c.a.sc==="unit"?all.some(s=>carries(c,s)):carries(c,mine);if(!sees)return;
  if(!fxOn(c)){if(c.st==="chk")out.pending.push({id:c.id,eq:c.eq.n,label:fxLabel(c.a),why:(c.why2||[]).join(" · ")});return}
  if(!condOk(c))return;
  if(c.a.sc==="led"){out.extra.push({id:c.id,eq:c.eq.n,label:fxLabel(c.a),note:"s'applique à l'unité dirigée, pas à cette figurine"});return}
  {const k=[c.eq.key,c.a.k,c.a.s||"",c.a.w||"",c.a.op,c.a.v,c.a.q||"",c.a.sc].join("|");if(dupK.has(k))return;dupK.add(k)}
  act.push(c)});
 const row=pr||{};
 /* natives : profil + aptitudes sans équipement */
 const nat=[];{const m=/^(\d)\s*\+?\s*(\*)?/.exec(String(row.inv==null?"":row.inv).trim());if(m&&+m[1]>=2&&+m[1]<=6)nat.push({k:"inv",v:+m[1],star:!!m[2],src:"profil",ab:""})}
 R.natives.forEach(x=>nat.push(Object.assign({src:"aptitude"},x)));
 /* sauvegarde invulnérable / insensible à la douleur : on garde la meilleure valeur, jamais deux fois le même effet ; une valeur native à égalité l'emporte */
 ["inv","fnp"].forEach(k=>{const cs=[];nat.filter(x=>x.k===k).forEach(x=>cs.push({v:x.v,star:x.star,src:"native",from:x}));
  act.filter(c=>c.a.k===k&&!c.a.q).forEach(c=>cs.push({v:c.a.v,src:"equip",c}));
  const q=act.filter(c=>c.a.k===k&&c.a.q);q.forEach(c=>out.extra.push({id:c.id,eq:c.eq.n,label:fxLabel(c.a),note:"précision du texte source : sans valeur fixe dans le profil"}));
  if(!cs.length)return;const best=cs.reduce((p,c)=>(!p||c.v<p.v||(c.v===p.v&&p.src!=="native"&&c.src==="native"))?c:p,null);
  out.cells.push({k,l:k==="inv"?"Inv.":"Insens.",v:best.v+"+"+(best.star?"*":""),src:best.src,eq:best.c?best.c.eq.n:"",title:best.src==="native"?(best.from.src==="profil"?"Caractéristique native du profil":"Caractéristique native : aptitude « "+best.from.ab+" »"):"Apportée par l'équipement « "+best.c.eq.n+" »"});
  cs.forEach(c=>{if(c.src==="native")out.list.push({src:"native",id:"n:"+k+":"+(c.from.ab||"profil"),label:fxLabel({k,v:c.v}),from:c.from.src==="profil"?"profil":"aptitude « "+c.from.ab+" »",state:c===best?"applied":"same"});
   else out.list.push({src:"equip",id:c.c.id,label:fxLabel(c.c.a),eq:c.c.eq.n,ab:c.c.ab.n,txt:c.c.ab.d,state:c===best&&best.src==="equip"?"applied":"same",note:c===best&&best.src==="equip"?"":"valeur moins favorable ou égale à une autre : une seule sauvegarde est utilisée"})})});
 /* réduction de dégâts : natives puis équipement (listées, jamais fusionnées) */
 R.natives.filter(x=>x.k==="dmgred").forEach(x=>out.list.push({src:"native",id:"n:dmgred:"+x.ab,label:fxLabel({k:"dmgred",v:x.v}),from:"aptitude « "+x.ab+" »",state:"applied"}));
 act.filter(c=>c.a.k==="dmgred").forEach(c=>out.list.push({src:"equip",id:c.id,label:fxLabel(c.a),eq:c.eq.n,ab:c.ab.n,txt:c.ab.d,state:"applied"}));
 /* caractéristiques du profil : valeur fixée (seulement si plus favorable) puis ajouts ; le profil d'origine n'est jamais modifié */
 Object.keys(FXST).forEach(s=>{const es=act.filter(c=>c.a.k==="stat"&&c.a.s===s&&!c.a.q);if(!es.length)return;const dir=FXST[s][2],base=fxNum(row[s]);
  if(base==null){es.forEach(c=>out.skipped.push({id:c.id,eq:c.eq.n,label:fxLabel(c.a),why:"caractéristique absente du profil de cette figurine"}));return}
  let val=base;const sets=es.filter(c=>c.a.op==="set"),adds=es.filter(c=>c.a.op==="add"),used=[];
  if(sets.length){const b=sets.reduce((p,c)=>!p||fxBetter(c.a.v,p.a.v,dir)?c:p,null);
   if(fxBetter(b.a.v,base,dir)){val=b.a.v;used.push(b)}else{out.skipped.push({id:b.id,eq:b.eq.n,label:fxLabel(b.a),why:b.a.v===base?"identique au profil":"moins favorable que le profil : le profil est conservé"});out.list.push({src:"equip",id:b.id,label:fxLabel(b.a),eq:b.eq.n,ab:b.ab.n,txt:b.ab.d,state:"same",note:b.a.v===base?"identique au profil":"moins favorable : non appliquée"})}
   sets.filter(c=>c!==b).forEach(c=>out.skipped.push({id:c.id,eq:c.eq.n,label:fxLabel(c.a),why:"une autre valeur plus favorable est déjà prise en compte"}))}
  adds.forEach(c=>{val+=c.a.v;used.push(c)});
  const lo=s==="SV"||s==="CD"?2:s==="M"?0:1;val=Math.max(lo,val);
  used.forEach(c=>out.list.push({src:"equip",id:c.id,label:fxLabel(c.a),eq:c.eq.n,ab:c.ab.n,txt:c.ab.d,state:"applied"}));
  if(val!==base)out.mods[s]={base:fxFmt(s,base),val:fxFmt(s,val),effs:used.map(c=>c.eq.n)}});
 /* effets sur les armes ou autres effets sans valeur de profil : affichés, jamais fusionnés dans une arme */
 act.filter(c=>c.a.k==="wpn"||(c.a.k==="stat"&&c.a.q)||c.a.k==="oth").forEach(c=>out.list.push({src:"equip",id:c.id,label:fxLabel(c.a),eq:c.eq.n,ab:c.ab.n,txt:c.ab.d,state:"info",note:c.a.k==="wpn"?"le profil de l'arme reste celui de la fiche":""}));
 out.active=act.map(c=>c.id);return out}
/* effets d'un équipement (pour l'affichage d'une option) : libellés des effets actifs, nombre d'effets à vérifier */
function fxItemInfo(lib,name){const R=fxResolve(lib),k=fxBase(name),canon=fxCanon(lib),on=[],chk=[];
 R.cands.forEach(c=>{if(!fxKeys(c,canon).has(k))return;const cn=(c.cond||(c.ty&&c.ty.length))?" (sous condition)":"";if(fxOn(c))on.push(fxLabel(c.a)+cn);else if(c.st==="chk")chk.push(fxLabel(c.a))});return{on,chk}}
/* configurateur : texte d'effet d'un objet, affiché à la place de « Profil non disponible » (jamais un profil d'arme) */
function fxItemHtml(lib,name){let r;try{r=fxItemInfo(lib,name)}catch(_){return""}if(!r||(!r.on.length&&!r.chk.length))return"";
 return`<span class="bld-ws">${r.on.map(l=>`<span class="bld-fx bld-fxe">✨ ${E(l)}<em> — effet d'équipement</em></span>`).join("")}${r.chk.map(l=>`<span class="bld-fx bld-fxq">❓ ${E(l)}<em> — à vérifier, non appliqué (Administratum)</em></span>`).join("")}</span>`}
const fxAltHtml=(lib,items)=>(items||[]).map(it=>fxItemHtml(lib,it&&it.n)).join("");
function fxBadge(lib,items){try{return(items||[]).some(it=>fxItemInfo(lib,it&&it.n).on.length)?'<span class="bld-k fx">Effet</span>':""}catch(_){return""}}
/* bloc « Effets d'équipement » de la fiche d'une figurine */
function fxBlockHtml(FX){if(!FX)return"";const L=[];
 FX.list.forEach(x=>{L.push(`<div class="bld-fxl${x.state==="same"||x.state==="info"?" q":""}"><b>${E(x.label)}</b> <em>${x.src==="native"?"natif — "+E(x.from):E(x.eq)+" — aptitude « "+E(x.ab)+" »"}${x.state==="same"&&x.note?" · "+E(x.note):x.state==="info"&&x.note?" · "+E(x.note):""}</em>${x.txt&&x.src==="equip"?`<small class="bld-fxs">${E(String(x.txt).replace(/\*\*/g,"").slice(0,200))}</small>`:""}</div>`)});
 FX.extra.forEach(x=>L.push(`<div class="bld-fxl q"><b>${E(x.label)}</b> <em>${E(x.eq)} — ${E(x.note)}</em></div>`));
 FX.skipped.forEach(x=>L.push(`<div class="bld-fxl q"><b>${E(x.label)}</b> <em>${E(x.eq)} — non appliqué : ${E(x.why)}</em></div>`));
 FX.pending.forEach(x=>L.push(`<div class="bld-fxl q"><b>${E(x.label)}</b> <em>${E(x.eq)} — à vérifier, non appliqué${x.why?" ("+E(x.why)+")":""} : à confirmer dans l'Administratum</em></div>`));
 return L.length?`<div class="bld-sec fx">✨ Effets d'équipement</div><div class="bld-fxb">${L.join("")}</div>`:""}
/* état d'un nom d'équipement pour L'Administratum : fxe (effet reconnu) · fxq (effet à vérifier) · fxn (aptitude liée sans valeur numérique) */
function fxNameInfo(lib,name){if(!lib)return null;const R=fxResolve(lib),key=fxKey(name),all=R.cands.filter(c=>c.eq.key===key),cs=all.filter(c=>c.st!=="ko"),on=cs.filter(fxOn),ch=cs.filter(c=>c.st==="chk");
 if(on.length)return{st:"fxe",labels:on.map(c=>fxLabel(c.a)),cands:cs};if(ch.length)return{st:"fxq",labels:ch.map(c=>fxLabel(c.a)),cands:cs};
 /* toutes les associations de ce nom ont été refusées par l'administrateur : décision prise, plus d'alerte */
 if(all.length&&!cs.length)return{st:"fxk",labels:all.map(c=>fxLabel(c.a)),cands:all};
 /* aptitude de même nom sans valeur lisible : seulement pour un matériel reconnaissable (bouclier, étendard, drone…) ; un nom qui peut être une arme reste « non associé » comme avant */
 if(fxIsGear(name)&&R.links.some(l=>l.eq.key===key))return{st:"fxn",labels:[],cands:[]};return null}
/* ---------- écriture : sauvegarde avant, historique annulable, moteur rechargé ---------- */
function fxWrite(u,label,fn){const c=cx();try{eqBackup("avant modification des effets d'équipement")}catch(_){}
 cxEdit(label,{unit:u.id,fx:u.id},[["cx","fx",u.id]],()=>{c.fx=c.fx||{};const d=c.fx[u.id]=c.fx[u.id]||{v:1,d:{}};d.d=d.d||{};fn(d.d,d);if(!Object.keys(d.d).length)delete c.fx[u.id]});
 try{eqChanged()}catch(_){fxChanged()}}
const fxSnap=c=>({id:c.id,eq:{n:c.eq.n,k:fxBase(c.eq.n),key:c.eq.key||fxKey(c.eq.n)},ab:{n:c.ab.n,d:c.ab.d,h:c.ab.h||fxTH(c.ab.d)},a:Object.assign({},c.a),cond:c.cond?JSON.parse(JSON.stringify(c.cond)):null,ty:(c.ty||[]).slice(),note:c.note||"",at:Date.now()});
const fxCand=(u,id)=>fxResolve(u).cands.find(x=>x.id===id)||null;
/* valeur numérique refusée si elle sort de ce qu'une caractéristique peut valoir : rien n'est inventé ni absurde */
function fxCheckAtom(a){const k=a.k,v=+a.v;if(!["inv","fnp","dmgred","stat","wpn","oth"].includes(k))return"Choisis la caractéristique.";
 if(k==="oth"){return String(a.txt||"").trim()?"":"Décris l'effet en quelques mots."}
 if(!Number.isFinite(v))return"La valeur doit être un nombre.";
 if(k==="inv"||k==="fnp")return v>=2&&v<=6?"":"Une sauvegarde va de 2+ à 6+.";
 if(k==="dmgred")return v>=1&&v<=6?"":"La réduction de dégâts va de 1 à 6.";
 if(k==="stat"){if(!FXST[a.s])return"Choisis la caractéristique du profil.";if(a.op==="set"){if(a.s==="SV"||a.s==="CD")return v>=2&&v<=6?"":"Cette valeur va de 2+ à 6+.";return v>=(a.s==="M"?0:1)&&v<=40?"":"Valeur hors limites."}return Math.abs(v)>=1&&Math.abs(v)<=10?"":"La variation doit être comprise entre 1 et 10."}
 if(k==="wpn"){if(!FXWS[a.s]&&a.s!=="CT"&&a.s!=="CC")return"Choisis la caractéristique de l'arme.";return a.op==="add"?(Math.abs(v)>=1&&Math.abs(v)<=10?"":"La variation doit être comprise entre 1 et 10."):(Number.isFinite(v)?"":"Valeur invalide.")}
 return""}
function fxConfirm(u,id){const c=fxCand(u,id);if(!c)return"Effet introuvable.";const m=fxCheckAtom(c.a);if(m)return m;
 fxWrite(u,"Effet d'équipement confirmé : « "+c.eq.n+" » → "+fxLabel(c.a),d=>{d[id]=Object.assign(fxSnap(c),{st:"ok",by:c.rec&&c.rec.by==="copie"?"copie":"admin",from:c.rec&&c.rec.from||null})});return""}
function fxRefuse(u,id){const c=fxCand(u,id);if(!c)return"Effet introuvable.";
 fxWrite(u,"Effet d'équipement refusé : « "+c.eq.n+" » → "+fxLabel(c.a)+" (aptitude « "+c.ab.n+" »)",d=>{d[id]=Object.assign(fxSnap(c),{st:"ko",by:"admin"})});return""}
/* supprime la décision enregistrée : l'effet revient à ce que dit la détection automatique (ou disparaît s'il avait été ajouté à la main) */
function fxDelete(u,id){const c=fxCand(u,id);if(!c||!c.rec)return"Aucune décision enregistrée pour cet effet.";
 fxWrite(u,"Effet d'équipement retiré : « "+c.eq.n+" » → "+fxLabel(c.a),d=>{delete d[id]});return""}
/* formulaire → effet : variation exprimée « améliore / dégrade de N » (le sens d'une caractéristique dépend d'elle : Svg et Cd sont meilleurs plus bas) */
function fxAtomOf(f){const [k,s]=String(f.kk||"").split(":"),n=+f.v,a={k,op:"set",v:n,sc:f.sc||"bearer",q:String(f.q||"").trim()};
 if(k==="stat"){a.s=s;if(f.op==="imp"||f.op==="deg"){const dir=FXST[s]?FXST[s][2]:1;a.op="add";a.v=(f.op==="imp"?1:-1)*dir*Math.abs(n)}}
 else if(k==="wpn"){a.s=s;a.w=f.w||"all";if(f.op==="imp"||f.op==="deg"){a.op="add";a.v=(f.op==="imp"?1:-1)*Math.abs(n)}}
 else if(k==="dmgred"){a.op="add"}
 else if(k==="oth"){a.txt=String(f.txt||"").trim();a.v=0}
 return a}
function fxFormOf(c){const a=c.a,dir=a.k==="stat"&&FXST[a.s]?FXST[a.s][2]:1,imp=a.op==="add"?(a.v*dir>0?"imp":"deg"):"set";
 return{id:c.id,eq:c.eq.n,ab:c.ab.n,kk:a.k==="stat"||a.k==="wpn"?a.k+":"+a.s:a.k,op:a.k==="inv"||a.k==="fnp"?"set":imp,v:a.op==="add"&&a.k!=="dmgred"?Math.abs(a.v):a.v,w:a.w||"all",q:a.q||"",sc:a.sc||"bearer",txt:a.txt||"",with:((c.cond||{}).with||[]).slice(),without:((c.cond||{}).without||[]).slice(),size:(c.cond||{}).size?JSON.parse(JSON.stringify(c.cond.size)):null,ty:(c.ty||[]).slice(),note:c.note||""}}
function fxCondOf(f){const w=(f.with||[]).filter(Boolean),x=(f.without||[]).filter(Boolean),z=f.size&&+f.size.n>0?{op:f.size.op==="<="?"<=":">=",n:+f.size.n}:null;return w.length||x.length||z?{with:w,without:x,size:z}:null}
function fxEditSave(u,f){const c=fxCand(u,f.id);if(!c)return"Effet introuvable.";const a=fxAtomOf(f),m=fxCheckAtom(a);if(m)return m;
 const nc=fxCondOf(f),cdTxt=fxCondText({cond:nc,ty:f.ty||[]},null),cdOld=fxCondText({cond:c.cond||null,ty:c.ty||[]},null);
 fxWrite(u,"Effet d'équipement modifié : « "+c.eq.n+" » → "+fxLabel(a)+(cdTxt!==cdOld?" · condition d'activation : "+(cdTxt||"aucune"):""),d=>{d[f.id]=Object.assign(fxSnap(c),{a,cond:nc,ty:(f.ty||[]).slice(),note:String(f.note||"").trim(),st:"ok",by:"admin",edited:true,from:c.rec&&c.rec.from||null})});return""}
/* association à la main : l'administrateur relie une aptitude de la fiche à un équipement (les valeurs explicites du texte sont reprises ; rien n'est inventé) */
function fxAssoc(u,eqName,abName){const ab=(u.ab||[]).find(x=>x.n===abName),R=fxResolve(u),e=R.eqs.find(x=>x.n===eqName);if(!ab||!e)return"Équipement ou aptitude introuvable.";
 const atoms=fxExtract(ab.d,{single:R.single});if(!atoms.length)return"Aucune valeur explicite dans le texte de cette aptitude : rien n'est créé. Tu peux ajouter l'effet à la main.";
 fxWrite(u,"Association faite à la main : « "+e.n+" » ↔ aptitude « "+ab.n+" »",d=>{atoms.forEach(at=>{const id="x"+fxHash(e.key+"|"+fxKey(ab.n)+"|"+at.k+":"+(at.s||"")+":"+(at.w||"")+":"+(at.q||""));
  d[id]={id,st:"ok",by:"manuel",eq:{n:e.n,k:e.k,key:e.key},ab:{n:ab.n,d:String(ab.d||""),h:fxTH(ab.d)},a:at,cond:null,ty:[],note:"",at:Date.now()}})});return""}
/* effet créé entièrement à la main (texte source choisi parmi les aptitudes de la fiche, valeur saisie) */
function fxCreate(u,f){const R=fxResolve(u),e=R.eqs.find(x=>x.n===f.eq);if(!e)return"Choisis l'équipement.";const ab=(u.ab||[]).find(x=>x.n===f.ab);if(!ab)return"Choisis l'aptitude qui décrit cet effet : elle sert de texte source.";
 const a=fxAtomOf(f),m=fxCheckAtom(a);if(m)return m;
 const dup=R.cands.find(c=>c.eq.key===e.key&&c.a.k===a.k&&(c.a.s||"")===(a.s||"")&&(c.a.w||"")===(a.w||"")&&c.a.op===a.op&&c.a.v===a.v&&(c.a.q||"")===(a.q||"")&&c.a.sc===a.sc);
 if(dup)return dup.st==="ko"?"Cet effet a été refusé : rétablis-le dans « Effets refusés ».":"Cet effet existe déjà pour cet équipement (voir plus haut) : il ne peut pas être compté deux fois.";
 fxWrite(u,"Effet d'équipement ajouté : « "+e.n+" » → "+fxLabel(a),d=>{const id="m"+fxHash(e.key+"|"+fxKey(ab.n)+"|"+a.k+":"+(a.s||"")+":"+Date.now().toString(36));
  d[id]={id,st:"ok",by:"manuel",eq:{n:e.n,k:e.k,key:e.key},ab:{n:ab.n,d:String(ab.d||""),h:fxTH(ab.d)},a,cond:fxCondOf(f),ty:(f.ty||[]).slice(),note:String(f.note||"").trim(),at:Date.now()}});return""}
/* ---------- réutilisation volontaire sur d'autres fiches : seulement après vérification de la compatibilité ---------- */
function fxCopyTargets(u,id){const c=fxCand(u,id);if(!c)return[];const out=[],sd=c.det||c.a,def=x=>JSON.stringify([x.a,x.cond||null,(x.ty||[]).slice().sort()]);
 D.units.forEach(x=>{if(x===u||!x.ab||!x.ab.length||!x.wp)return;let T;try{T=fxResolve(x)}catch(_){return}
  if(!T.eqs.some(e=>e.key===c.eq.key))return;
  const t=T.cands.find(y=>y.eq.key===c.eq.key&&y.a.k===c.a.k&&(y.a.s||"")===(c.a.s||"")&&(y.a.w||"")===(c.a.w||"")&&(y.a.q||"")===(c.a.q||""));
  if(!t){out.push({u:x,st:"none"});return}
  const td=t.det||t.a,same=t.ab.h===c.ab.h&&td.v===sd.v&&td.op===sd.op&&td.sc===sd.sc;
  out.push({u:x,st:t.st==="ko"?"ko":!same?"diff":(t.rec&&t.st==="ok"&&def(t)===def(c))||(t.st==="auto"&&def(t)===def(c))?"done":"ok",cand:t})});return out}
function fxCopy(u,id,uids){const src=fxCand(u,id);if(!src)return{err:"Effet introuvable.",n:0};const tg=fxCopyTargets(u,id).filter(x=>x.st==="ok"&&uids.includes(x.u.id));if(!tg.length)return{err:"Aucune fiche compatible sélectionnée.",n:0};
 try{eqBackup("avant réutilisation d'un effet d'équipement sur "+tg.length+" fiche"+(tg.length>1?"s":""),true)}catch(_){}
 tg.forEach(x=>{const t=x.cand;fxWrite(x.u,"Effet d'équipement repris de « "+tName(u.n).t+" » : « "+t.eq.n+" » → "+fxLabel(src.a),d=>{d[t.id]=Object.assign(fxSnap(t),{a:Object.assign({},src.a),cond:src.cond?JSON.parse(JSON.stringify(src.cond)):null,ty:(src.ty||[]).slice(),st:"ok",by:"copie",from:{unit:u.id,id:src.id}})})});return{err:"",n:tg.length}}
/* « partout » : la décision est reprise sur les fiches identiques (même texte d'options, même équipement, même texte d'aptitude, même valeur) qui n'ont encore aucune décision ; une décision déjà prise sur une autre fiche n'est jamais remplacée ; les autres fiches (texte d'options différent) restent à traiter à part, ou par « Réutiliser sur d'autres fiches » */
function fxSpread(u,id,kind){try{const src=fxCand(u,id);if(!src)return[];const tw=new Set(eqTwins(u).map(x=>x.id)),tg=fxCopyTargets(u,id).filter(x=>x.st==="ok"&&!x.cand.rec&&tw.has(x.u.id));if(!tg.length)return[];
 tg.forEach(x=>{const t=x.cand;fxWrite(x.u,"Effet d'équipement "+(kind==="ko"?"refusé":"confirmé")+" comme sur « "+tName(u.n).t+" » (fiche identique) : « "+t.eq.n+" » → "+fxLabel(src.a),d=>{d[t.id]=Object.assign(fxSnap(t),{a:Object.assign({},src.a),cond:src.cond?JSON.parse(JSON.stringify(src.cond)):null,ty:(src.ty||[]).slice(),st:kind==="ko"?"ko":"ok",by:"copie",from:{unit:u.id,id:src.id}})})});return tg.map(x=>x.u)}catch(_){return[]}}
/* effet créé à la main : repris sur les fiches identiques (même texte d'options) qui ont le même équipement et la même aptitude (texte identique) */
function fxSpreadManual(u,eqName,abName,rec){try{const out=[],ek=fxKey(eqName),ab=(u.ab||[]).find(x=>x.n===abName);if(!ab)return out;const h=fxTH(ab.d);
 eqTwins(u).forEach(x=>{if(x===u||!x.ab||!x.wp)return;const xa=x.ab.find(y=>fxKey(y.n)===fxKey(abName)&&fxTH(y.d)===h);if(!xa)return;let T;try{T=fxResolve(x)}catch(_){return}const e=T.eqs.find(y=>y.key===ek);if(!e)return;
  if(T.cands.some(c=>c.eq.key===ek&&c.a.k===rec.a.k&&(c.a.s||"")===(rec.a.s||"")&&(c.a.w||"")===(rec.a.w||"")&&c.a.op===rec.a.op&&c.a.v===rec.a.v&&(c.a.q||"")===(rec.a.q||"")&&c.a.sc===rec.a.sc))return;
  fxWrite(x,"Effet d'équipement ajouté comme sur « "+tName(u.n).t+" » (fiche identique) : « "+e.n+" » → "+fxLabel(rec.a),d=>{const nid="m"+fxHash(e.key+"|"+fxKey(xa.n)+"|"+rec.a.k+":"+(rec.a.s||"")+":"+Date.now().toString(36)+":"+x.id);d[nid]={id:nid,st:"ok",by:"copie",eq:{n:e.n,k:e.k,key:e.key},ab:{n:xa.n,d:String(xa.d||""),h:fxTH(xa.d)},a:Object.assign({},rec.a),cond:rec.cond?JSON.parse(JSON.stringify(rec.cond)):null,ty:(rec.ty||[]).slice(),note:rec.note||"",at:Date.now(),from:{unit:u.id}}});out.push(x)});return out}catch(_){return[]}}
const fxSpreadMsg=l=>l&&l.length?" Appliqué aussi à "+l.length+" fiche"+(l.length>1?"s":"")+" identique"+(l.length>1?"s":"")+" ("+l.slice(0,3).map(x=>tName(x.n).t).join(", ")+(l.length>3?"…":"")+").":"";
/* ---------- Administratum : section « Détection des effets d'équipement » ---------- */
function fxCss(){if(document.getElementById("fxcss"))return;const s=document.createElement("style");s.id="fxcss";s.textContent=`.fxc{border:1px solid #8884;border-left-width:4px;border-radius:10px;padding:8px;margin:6px 0}.fxc.ok{border-left-color:#55c46e}.fxc.warn{border-left-color:#e0a030}.fxc.bad{border-left-color:#e05555}.fxc.nat{border-left-color:#55a0e0}.fxc.hl{box-shadow:0 0 0 2px #c9a227}
.fxh{font-size:15px;line-height:1.4}.fxv{display:inline-block;padding:1px 8px;border-radius:9px;background:#c9a22722;border:1px solid #c9a22788;font-weight:700}.fxcf{display:inline-block;font-size:12px;padding:1px 7px;border-radius:9px;border:1px solid #8886;margin-left:4px}.fxcf.h{border-color:#55c46e;color:#55c46e}.fxcf.m{border-color:#e0a030;color:#e0a030}.fxcf.l{border-color:#e05555;color:#e05555}
.fxf{border:1px solid #c9a227aa;border-radius:10px;padding:8px;margin:6px 0}.fxf label{display:block;margin-top:6px;font-size:14px}.fxf select,.fxf input[type=text],.fxf input[type=number]{width:100%;box-sizing:border-box;font-size:16px;margin-top:2px}.fxf .fxck{display:flex;align-items:center;gap:8px;min-height:36px;margin-top:0}.fxf .fxck input{width:22px;height:22px;flex:none}.fxrow{display:flex;gap:8px}.fxrow>*{flex:1}.fxsum{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.fxsum span{padding:2px 9px;border-radius:9px;border:1px solid #8886;font-size:13px}.fxcb{max-height:170px;overflow:auto;border:1px solid #8883;border-radius:8px;padding:2px 8px;margin-top:2px}`;document.head.appendChild(s)}
const FXCONF=c=>c>=.9?["h","élevée"]:c>=.7?["h","bonne"]:c>=.55?["m","moyenne"]:["l","faible"];
const FXKINDS=[["inv","Sauvegarde invulnérable"],["fnp","Insensible à la douleur (Feel No Pain)"],["dmgred","Réduction de dégâts"]].concat(Object.keys(FXST).map(s=>["stat:"+s,FXST[s][0]+" (profil de la figurine)"]),[["wpn:A","Armes du porteur : Attaques"],["wpn:F","Armes du porteur : Force"],["wpn:PA","Armes du porteur : PA"],["wpn:D","Armes du porteur : Dégâts"],["wpn:CT","Armes de tir : CT"],["wpn:CC","Armes de mêlée : CC"],["oth","Autre effet (décrit en quelques mots)"]]);
const fxDisp=n=>{try{return eqDisp(n)}catch(_){return n}};
const fxAbFr=n=>{try{return tAB(n).t||n}catch(_){return n}};
function fxStTxt(c){return c.st==="ko"?["bad","Refusé"]:c.st==="chk"?["warn","À confirmer"]:c.st==="ok"?["ok",c.by==="copie"?"Confirmé (repris d'une autre fiche vérifiée)":c.by==="manuel"?"Ajouté par toi":(c.rec&&c.rec.edited?"Confirmé et modifié":"Confirmé")]:["ok","Reconnu automatiquement"]}
function fxCondText(c,M){const p=[],cd=c.cond;if(cd){if(cd.with&&cd.with.length)p.push("porté avec « "+cd.with.map(fxDisp).join(" », « ")+" »");if(cd.without&&cd.without.length)p.push("sans « "+cd.without.map(fxDisp).join(" », « ")+" »");if(cd.size&&cd.size.n)p.push("unité de "+cd.size.n+" figurine"+(cd.size.n>1?"s":"")+(cd.size.op==="<="?" ou moins":" ou plus"))}
 if(c.ty&&c.ty.length){const nm=k=>{const t=M&&(M.types||[]).find(x=>x.k===k);return t?t.name:k};p.push("figurines : "+c.ty.map(nm).join(", "))}return p.join(" · ")}
const fxScopeTxt=a=>a.sc==="unit"?"toute l'unité (le porteur et les figurines de son unité)":a.sc==="led"?"l'unité dirigée par le porteur (sans effet sur cette fiche)":"la figurine qui porte l'équipement";
/* texte source de l'aptitude (original + traduction connue) */
function fxSrcHtml(c){let fr="";try{fr=(window.NMT&&NMT.autoHtml?NMT.autoHtml(c.ab.d,"description de l'aptitude"):frItem(c.ab.d,"description de l'aptitude").html)}catch(_){}
 return`<div class="eqt"><b>Aptitude « ${E(c.ab.n)} »</b>${fxAbFr(c.ab.n)!==c.ab.n?" <small>("+E(fxAbFr(c.ab.n))+")</small>":""}\n${E(String(c.ab.d||"").replace(/\*\*/g,""))||"(texte vide)"}</div>${fr&&String(c.ab.d||"").trim()?`<div class="bib-meta" style="margin-top:4px">${fr}</div>`:""}${(c.det&&c.det.raw)||c.a.raw?`<p class="bib-meta">Phrase lue : « ${E((c.det&&c.det.raw)||c.a.raw)} »</p>`:""}`}
const fxFormNew=()=>({id:null,eq:"",ab:"",kk:"inv",op:"set",v:"",w:"all",q:"",sc:"bearer",txt:"",with:[],without:[],size:null,ty:[],note:"",err:"",sec:""});
function fxFormRead(s){const F=s.fx,f=F&&(F.f||F.add);if(!f||!document.getElementById("fxf"))return;const q=n=>document.querySelector('#fxf [data-fxf="'+n+'"]'),qa=p=>[...document.querySelectorAll('#fxf [data-fxf^="'+p+'"]')];
 ["eq","ab","kk","op","v","w","q","sc","txt","note"].forEach(n=>{const i=q(n);if(i)f[n]=i.value});
 const w=qa("with:"),x=qa("without:"),t=qa("ty:");if(w.length||x.length){f.with=w.filter(i=>i.checked).map(i=>i.dataset.fxf.slice(5));f.without=x.filter(i=>i.checked).map(i=>i.dataset.fxf.slice(8))}if(t.length)f.ty=t.filter(i=>i.checked).map(i=>i.dataset.fxf.slice(3));
 const zo=q("zop"),zn=q("zn");if(zo&&zn)f.size=zn.value!==""&&+zn.value>0?{op:zo.value,n:+zn.value}:null}
function fxFormHtml(u,R,M,f,isNew){const o=(v,l,sel)=>`<option value="${E(v)}"${sel?" selected":""}>${E(l)}</option>`,kind=f.kk||"inv",stat=kind==="stat"||/^stat:/.test(kind),wp=/^wpn:/.test(kind),needOp=stat||wp,eqsAll=R.eqs,others=eqsAll.filter(e=>!f.eq||e.n!==f.eq);
 const cb=(pre,list,sel)=>list.map(n=>`<label class="fxck"><input type="checkbox" data-fxf="${pre}${E(n)}"${sel.some(z=>fxBase(z)===fxBase(n))?" checked":""}><span>${E(fxDisp(n))}</span></label>`).join("")||'<span class="bib-meta">Aucun autre équipement dans cette fiche.</span>';
 const types=(M&&M.types)||[],showAbs=(u.ab||[]).filter(a=>a&&a.n),moreOpen=!!f.sec||!!((f.with||[]).length||(f.without||[]).length||f.size||(f.ty||[]).length||f.q||f.note);
 return`<div class="fxf" id="fxf">`+(f.err?`<div class="cxer">${E(f.err)}</div>`:"")
 +(isNew?`<p class="eqask">Quel équipement apporte cet effet, et quelle aptitude de la fiche le décrit ?</p><label>Équipement<select data-fxf="eq">${o("","— choisir —",!f.eq)}${eqsAll.map(e=>o(e.n,fxDisp(e.n)+(fxDisp(e.n)!==e.n?" ("+e.n+")":""),f.eq===e.n)).join("")}</select></label><label>Aptitude qui décrit l'effet (texte source)<select data-fxf="ab">${o("","— choisir —",!f.ab)}${showAbs.map(a=>o(a.n,fxAbFr(a.n)+(fxAbFr(a.n)!==a.n?" ("+a.n+")":""),f.ab===a.n)).join("")}</select></label><div class="cxbt"><button class="b" data-cx="eqfxrd">Lire la valeur dans le texte de l'aptitude</button></div><p class="bib-meta">La valeur est lue dans le texte quand il l'écrit clairement ; rien n'est inventé. Tu peux aussi la saisir toi-même.</p>`:"")
 +`<label>Ce que l'équipement apporte<select data-fxf="kk" data-cx-chg="eqfxkind">${FXKINDS.map(([v,l])=>o(v,l,v===kind||(v==="inv"&&!kind))).join("")}</select></label>`
 +(kind==="oth"?`<label>Description de l'effet<input type="text" data-fxf="txt" value="${E(f.txt||"")}" autocomplete="off"></label>`:`<div class="fxrow">${needOp?`<label>Effet<select data-fxf="op">${o("set","Valeur fixée",f.op==="set")}${o("imp","Améliore de",f.op==="imp")}${o("deg","Dégrade de",f.op==="deg")}</select></label>`:""}<label>Valeur${kind==="inv"||kind==="fnp"||f.op==="set"&&(kind==="stat:SV"||kind==="stat:CD")?" (ex. 5 pour 5+)":""}<input type="number" inputmode="numeric" data-fxf="v" value="${E(f.v)}" min="0" max="40"></label></div>`)
 +(wp&&kind!=="wpn:CT"&&kind!=="wpn:CC"?`<label>Armes concernées<select data-fxf="w">${o("all","Toutes les armes du porteur",f.w==="all")}${o("melee","Armes de mêlée",f.w==="melee")}${o("ranged","Armes de tir",f.w==="ranged")}</select></label>`:"")
 +`<label>Pour qui ?<select data-fxf="sc">${o("bearer","Le modèle qui porte l'équipement",f.sc==="bearer")}${o("unit","Toute l'unité du porteur",f.sc==="unit")}${f.sc==="led"?o("led","L'unité dirigée (sans effet sur cette fiche)",true):""}</select></label>`
 +`<details class="eqo fxmoreopts" data-fxmo="1"${moreOpen?" open":""}><summary><b>Plus d'options</b> <small class="bib-meta">(condition, précision, note)</small></summary>`
 +`<label>Précision du texte (facultatif, ex. « ranged attacks » : l'effet ne vaut que contre cela)<input type="text" data-fxf="q" value="${E(f.q||"")}" autocomplete="off"></label>`
 +`<div class="eqsec" style="margin-top:10px" id="fxcond">Condition d'activation</div><p class="bib-meta">Sans condition, l'effet est actif dès que l'équipement est porté.</p>`
 +`<label>Actif seulement si le modèle porte aussi :</label><div class="fxcb">${cb("with:",others.map(e=>e.n),f.with||[])}</div>`
 +`<label>Inactif si le modèle porte :</label><div class="fxcb">${cb("without:",others.map(e=>e.n),f.without||[])}</div>`
 +`<div class="fxrow"><label>Taille de l'unité<select data-fxf="zop">${o(">=","au moins",!f.size||f.size.op===">=")}${o("<=","au plus",f.size&&f.size.op==="<=")}</select></label><label>Nombre de figurines<input type="number" inputmode="numeric" data-fxf="zn" value="${f.size&&f.size.n?E(f.size.n):""}" min="0" placeholder="aucune"></label></div>`
 +(types.length>1?`<label>Figurines concernées (aucune cochée = toutes) :</label><div class="fxcb">${types.map(t=>`<label class="fxck"><input type="checkbox" data-fxf="ty:${E(t.k)}"${(f.ty||[]).includes(t.k)?" checked":""}><span>${E(t.name)}</span></label>`).join("")}</div>`:"")
 +`<label>Note (facultatif)<input type="text" data-fxf="note" value="${E(f.note||"")}" autocomplete="off"></label></details>`
 +`<div class="cxbt"><button class="b p" data-cx="${isNew?"eqfxnsv":"eqfxsv"}">✔ Enregistrer</button><button class="b" data-cx="eqfxcn">Annuler</button></div></div>`}
/* un effet « à confirmer » : une question claire, trois réponses */
function fxQCardHtml(u,c,F,R,M){const f=F.f&&F.f.id===c.id?F.f:null,fr=fxDisp(c.eq.n),why=(c.why2||[]).filter(Boolean),lab=fxLabel(c.a),hl=F.focus&&F.focus===c.eq.key,open=!!F.src[c.id],raw=String((c.det&&c.det.raw)||c.a.raw||c.ab.d||"").replace(/\*\*/g,"").replace(/\s+/g," ").trim();
 const q=c.a.sc==="unit"?`Toute l'unité du porteur obtient-elle <span class="fxv">${E(lab)}</span> quand cet équipement est porté ?`:c.a.sc==="led"?`Quand un chef porte cet équipement, l'unité qu'il dirige obtient-elle <span class="fxv">${E(lab)}</span> ?`:`Un modèle qui porte cet équipement obtient-il <span class="fxv">${E(lab)}</span> ?`;
 let h=`<div class="fxc eqq fx${hl?" hl":""}" data-fxid="${E(c.id)}"><div class="eqtag">Effet d'équipement à confirmer</div><div class="fxh eqh"><b>${E(c.eq.n)}</b>${fr!==c.eq.n?` <small class="bib-meta">(${E(fr)})</small>`:""}</div>`
  +`<div class="eqquote">L'aptitude « ${E(c.ab.n)} » dit : « ${E(raw.length>200?raw.slice(0,190)+" …":raw)} »</div>`+(window.NMT&&NMT.autoHtml&&raw?`<div class="bib-meta">${NMT.autoHtml(raw.slice(0,400),"description de l'aptitude")}</div>`:"")
  +`<p class="eqask">${q}</p>`
  +(why.length?`<p class="bib-meta">Pourquoi je demande : ${E(why.join(" · "))}.</p>`:"")
  +(!fxReach(u,c)?'<p class="bib-meta" style="color:#e0a030"><b>⚠ Cet équipement ne peut pas encore être choisi dans le configurateur</b> (le texte de l\'option qui le propose n\'est pas lu par HAMMER). Ta réponse sera gardée et servira dès que ce sera possible.</p>':"");
 if(f)return h+fxFormHtml(u,R,M,f,false)+"</div>";
 const bt=(a,l,p)=>`<button class="b${p?" p":""}" data-cx="${a}" data-id="${E(c.id)}">${l}</button>`;
 h+=`<div class="eqa">${bt("eqfxcf","✔ Oui, c'est bien ça","p")}${bt("eqfxrf","✕ Non")}${bt("eqfxed","✎ Oui, mais corriger…")}</div><details data-fxo="${E(c.id)}"${open?" open":""}><summary>📖 Voir le texte complet de l'aptitude</summary>${fxSrcHtml(c)}</details>`;
 return h+"</div>"}
/* un effet retenu (reconnu, confirmé, ajouté) ou refusé */
function fxCardHtml(u,c,F,R,M){if(c.st==="chk")return fxQCardHtml(u,c,F,R,M);
 const[cls,st]=fxStTxt(c),[cc,ct]=FXCONF(c.conf||0),f=F.f&&F.f.id===c.id?F.f:null,cnd=fxCondText(c,M),open=!!F.src[c.id],hl=F.focus&&F.focus===c.eq.key;
 const why=[].concat(c.tier>1?[c.why]:[],c.why2||[]).filter(Boolean);
 let h=`<div class="fxc ${cls==="ok"?"ok":cls==="warn"?"warn":"bad"}${hl?" hl":""}" data-fxid="${E(c.id)}"><div class="fxh"><b>${E(c.eq.n)}</b>${fxDisp(c.eq.n)!==c.eq.n?` <small class="bib-meta">(${E(fxDisp(c.eq.n))})</small>`:""} <span class="bib-meta">→</span> <span class="fxv">${E(fxLabel(c.a))}</span></div>`
  +`<div class="eqs ${cls}">${c.st==="ok"||c.st==="auto"?"✓":"✕"} ${E(st)}${c.by==="manuel"?"":`<span class="fxcf ${cc}">confiance ${ct}</span>`}</div>`
  +`<div class="bib-meta">Aptitude : « ${E(c.ab.n)} »${why.length?" · "+E(why.join(" · ")):""}${c.a.sc==="unit"||c.a.sc==="led"?"<br>Vaut pour : "+E(fxScopeTxt(c.a)):""}${cnd?"<br>Condition : "+E(cnd):""}${c.note?"<br>Note : "+E(c.note):""}${c.srcChanged?'<br><b style="color:#e0a030">Le texte de l\'aptitude a changé depuis ta confirmation : relis-le.</b>':""}${c.rec&&c.rec.from&&c.rec.from.unit?"<br>Repris de : "+E((D.byId[c.rec.from.unit]?tName(D.byId[c.rec.from.unit].n).t:"une autre fiche")):""}${c.dup>0?"<br>"+(c.dup+1)+" aptitudes identiques portent ce texte : une seule est comptée.":""}${c.st!=="ko"&&!fxReach(u,c)?'<br><b style="color:#e0a030">⚠ Cet équipement ne peut pas encore être choisi dans le configurateur (le texte de l\'option qui le propose n\'est pas lu par HAMMER). L\'effet servira dès que ce sera possible.</b>':""}</div>`;
 if(f)return h+fxFormHtml(u,R,M,f,false)+"</div>";
 h+=`<details data-fxo="${E(c.id)}"${open?" open":""}><summary>📖 Texte source</summary>${fxSrcHtml(c)}</details>`;
 const bt=(a,l,p)=>`<button class="b${p?" p":""}" data-cx="${a}" data-id="${E(c.id)}">${l}</button>`;
 h+=c.st==="ko"?`<div class="cxbt">${bt("eqfxdl","↩ Rétablir")}</div>`
  :`<div class="cxbt">${bt("eqfxed","✎ Modifier")}${bt("eqfxsup","🗑 Supprimer")}</div><details class="eqo fxmore"><summary>Plus…</summary><div class="cxbt"><button class="b" data-cx="eqfxed" data-id="${E(c.id)}" data-sec="cond">⚙ Condition d'activation</button>${bt("eqfxcp","⧉ Réutiliser sur d'autres fiches")}${c.rec&&!c.orphan?bt("eqfxdl","↩ Annuler ma décision"):""}</div></details>`;
 if(F.cp&&F.cp.id===c.id)h+=fxCopyHtml(u,c,F);
 return h+"</div>"}
/* réutilisation volontaire sur d'autres fiches : liste vérifiée, rien de coché d'avance */
function fxCopyHtml(u,c,F){const T=F.cp.t||[],ok=T.filter(x=>x.st==="ok"),lab={ok:"compatible",diff:"texte ou valeur différent : non copiable",ko:"effet refusé sur cette fiche",done:"déjà identique",none:"équipement présent mais aucune aptitude correspondante"};
 return`<div class="eqgd" id="fxcp"><b>Réutiliser cet effet sur d'autres fiches</b><p class="bib-meta">Rien n'est copié automatiquement. Seules les fiches qui ont <b>le même équipement</b> et <b>exactement le même texte d'aptitude</b> peuvent le recevoir ; chaque copie est enregistrée sur la fiche concernée, sauvegardée avant et annulable.</p>`
 +(T.length?`<div class="eqcl">${T.map(x=>`<label class="fxck"><input type="checkbox" data-fxcp="${E(x.u.id)}"${x.st==="ok"?"":" disabled"}${F.cp.sel&&F.cp.sel.includes(x.u.id)?" checked":""}><span>${E(tName(x.u.n).t)} <small class="bib-meta">(${E(facLbl(x.u))}) — ${lab[x.st]||x.st}</small></span></label>`).join("")}</div>`:'<p class="bib-meta">Aucune autre fiche ne porte cet équipement.</p>')
 +`<div class="cxbt"><button class="b p" data-cx="eqfxcpgo"${ok.length?"":" disabled"}>Copier sur les fiches cochées</button><button class="b" data-cx="eqfxcpx">Fermer</button></div></div>`}
/* ---------- morceaux de l'écran « Options d'équipement » ---------- */
function fxCtx(u,A,s){fxCss();const F=s.fx=s.fx||{f:null,add:null,src:{},cp:null,msg:"",focus:"",go:0};let R;try{R=fxResolve(u)}catch(e){return{err:e&&e.message}}const cs=R.cands;return{F,R,M:A&&A.M,chk:cs.filter(c=>c.st==="chk"),act:cs.filter(fxOn),ko:cs.filter(c=>c.st==="ko")}}
/* les effets à confirmer : une carte-question chacun */
function fxQuestionCards(u,A,s){const X=fxCtx(u,A,s);if(X.err)return[];return X.chk.map(c=>({c,html:fxQCardHtml(u,c,X.F,X.R,X.M)}))}
/* les effets retenus pour cette fiche */
function fxUnderHtml(u,A,s){const X=fxCtx(u,A,s);if(X.err)return`<p class="cxer">${E(X.err)}</p>`;
 return`<div class="eqsec" id="eqfx">Effets retenus pour cette fiche (${X.act.length})</div><p class="bib-meta">Ce que HAMMER applique dans le configurateur quand l'équipement est porté. Un effet que tu règles ici vaut aussi pour les fiches identiques (même texte d'options, même aptitude). Ce n'est jamais une arme.</p>`+(X.act.length?X.act.map(c=>fxCardHtml(u,c,X.F,X.R,X.M)).join(""):`<p class="bib-meta">Aucun effet d'équipement retenu pour cette fiche.</p>`)}
/* les autres réglages : refusés, caractéristiques natives, aptitudes sans équipement, ajout à la main */
function fxAdvHtml(u,A,s){const X=fxCtx(u,A,s);if(X.err)return"";const{F,R,M,ko}=X;let h=`<div class="eqsec">Effets d'équipement : autres réglages</div>`;
 if(ko.length)h+=`<details class="eqo" data-fxo="_ko"${F.src._ko?" open":""}><summary><b>Effets refusés (${ko.length})</b></summary>${ko.map(c=>fxCardHtml(u,c,F,R,M)).join("")}</details>`;
 const nat=[];(u.pr||[]).forEach(p=>{const m=/^(\d)\s*\+?\s*(\*)?/.exec(String(p.inv==null?"":p.inv).trim());if(m&&+m[1]>=2&&+m[1]<=6)nat.push(fxLabel({k:"inv",v:+m[1]})+(m[2]?"*":"")+" — profil de « "+tName(p.n).t+" »")});
 R.natives.forEach(x=>nat.push(fxLabel({k:x.k,v:x.v})+" — aptitude « "+x.ab+" »"));
 if(nat.length)h+=`<details class="eqo" data-fxo="_nat"${F.src._nat?" open":""}><summary><b>Caractéristiques natives (${nat.length})</b></summary><p class="bib-meta">Toujours actives : elles ne dépendent d'aucun équipement et ne sont jamais retirées quand un équipement l'est.</p>${nat.map(t=>`<div class="fxc nat"><div class="fxh">${E(t)}</div></div>`).join("")}</details>`;
 const nn=[];if(R.links.length)nn.push(`<p class="bib-meta"><b>Aptitude de même nom qu'un équipement, sans valeur lisible :</b> ${E(R.links.map(l=>"« "+l.eq.n+" » ↔ « "+l.ab.n+" »").join(" · "))}. Conservée telle quelle ; tu peux ajouter l'effet toi-même.</p>`);
 if(R.eqNone.length)nn.push(`<p class="bib-meta"><b>Équipements sans effet trouvé (${R.eqNone.length}) :</b> ${E(R.eqNone.map(e=>fxDisp(e.n)).join(" · "))}</p>`);
 if(R.abGear&&R.abGear.length)nn.push(`<p class="bib-meta"><b>Aptitudes d'équipement à valeur lisible mais sans équipement correspondant dans les options (${R.abGear.length}) :</b> ${E(R.abGear.map(a=>"« "+fxAbFr(a.n)+" » ("+a.labels.join(", ")+")").join(" · "))}. Conservées telles quelles : jamais traitées comme caractéristiques natives, et sans effet tant qu'aucun équipement ne les porte.</p>`);
 const gn=new Set((R.abGear||[]).map(a=>a.n)),oth=R.abOther.filter(a=>!gn.has(a.n));
 if(oth.length)nn.push(`<p class="bib-meta"><b>Aptitudes conservées telles quelles, sans équipement correspondant (${oth.length}) :</b> ${E(oth.map(a=>fxAbFr(a.n)).join(" · "))}</p>`);
 if(nn.length)h+=`<details class="eqo" data-fxo="_nn"${F.src._nn?" open":""}><summary><b>Sans correspondance (conservés indépendamment)</b></summary>${nn.join("")}</details>`;
 return h}
/* « Créer la fiche d'un équipement » : le bouton, ou le formulaire quand il est ouvert (étape 3) */
function fxAddHtml(u,A,s){const X=fxCtx(u,A,s);if(X.err)return"";const{F,R,M}=X;
 if(F.add)return`<div class="eqsec" style="margin-top:8px" id="fxadd">Créer la fiche d'un équipement</div>`+fxFormHtml(u,R,M,F.add,true);
 return`<div class="cxbt"><button class="b" data-cx="eqfxadd">＋ Créer la fiche d'un équipement</button></div>`}
/* actions : toutes les actions de la section commencent par « eqfx » (l'Administratum les transmet à eqClick → fxClick) */
function fxClick(a,b,ed,u,s){const F=s.fx=s.fx||{f:null,add:null,src:{},cp:null,msg:"",focus:"",go:0},d=b.dataset;let m="";F.msg="";
 const id=d.id,c=id?fxCand(u,id):null,rd=()=>fxFormRead(s);
 if(a==="eqfxcf"){m=fxConfirm(u,id);if(!m)F.msg="✓ Effet confirmé : il est maintenant pris en compte dans le configurateur."+fxSpreadMsg(fxSpread(u,id,"ok"))}
 else if(a==="eqfxrf"){m=fxRefuse(u,id);if(!m)F.msg="✓ Effet refusé : l'aptitude reste indépendante. Tu peux le rétablir dans « Effets refusés »."+fxSpreadMsg(fxSpread(u,id,"ko"))}
 else if(a==="eqfxdl"){m=fxDelete(u,id);if(!m)F.msg="✓ Décision retirée : l'effet revient à ce que HAMMER détecte tout seul."}
 else if(a==="eqfxsup"){if(!c)m="Effet introuvable.";else if(confirm("Supprimer cet effet ? « "+c.eq.n+" » n'apportera plus « "+fxLabel(c.a)+" ». Tu pourras le rétablir dans « Effets refusés ».")){m=c.rec&&(c.rec.by==="manuel"||c.orphan)?fxDelete(u,id):fxRefuse(u,id);if(!m)F.msg="✓ Effet supprimé (annulable dans l'historique)."}}
 else if(a==="eqfxed"){if(!c)m="Effet introuvable.";else{F.f=Object.assign(fxFormOf(c),{err:"",sec:d.sec||""});F.add=null;F.cp=null;if(d.sec==="cond")F.go="fxcond"}}
 else if(a==="eqfxsv"){rd();m=fxEditSave(u,F.f);if(m){F.f.err=m;m=""}else{const fid=F.f.id;F.msg="✓ Effet modifié et enregistré."+fxSpreadMsg(fxSpread(u,fid,"ok"));F.f=null}}
 else if(a==="eqfxcn"){F.f=null;F.add=null}
 else if(a==="eqfxadd"){F.add=fxFormNew();F.f=null;F.go="fxf";s.step=3}
 else if(a==="eqfxnew"){const R=fxResolve(u),k=fxKey(d.n||""),e=R.eqs.find(x=>x.key===k);F.add=Object.assign(fxFormNew(),{eq:e?e.n:""});F.f=null;F.go="fxf";s.step=3}
 else if(a==="eqfxrd"){rd();const f=F.add;if(!f||!f.ab)m="Choisis d'abord l'aptitude.";else{const ab=(u.ab||[]).find(x=>x.n===f.ab),R=fxResolve(u),at=ab?fxExtract(ab.d,{single:R.single}):[];if(!at.length)f.err="Aucune valeur explicite dans le texte de cette aptitude : saisis la caractéristique et la valeur toi-même.";else{const x=at[0],imp=x.op==="add"?(((x.k==="stat"&&FXST[x.s]?FXST[x.s][2]:1)*x.v)>0?"imp":"deg"):"set";Object.assign(f,{kk:x.k==="stat"||x.k==="wpn"?x.k+":"+x.s:x.k,op:x.k==="inv"||x.k==="fnp"||x.k==="dmgred"?"set":imp,v:x.op==="add"&&x.k!=="dmgred"?Math.abs(x.v):x.v,w:x.w||"all",q:x.q||"",sc:x.sc==="led"?"led":x.sc==="unit"?"unit":"bearer",err:at.length>1?"Le texte donne "+at.length+" valeurs : la première est reprise ; ajoute les autres séparément.":""})}}}
 else if(a==="eqfxnsv"){rd();const fa=F.add;m=fxCreate(u,fa);if(m){F.add.err=m;m=""}else{let sp=[];try{const R2=fxResolve(u),ek=fxKey(fa.eq),rc=R2.cands.filter(c=>c.rec&&c.rec.by==="manuel"&&c.eq.key===ek&&c.ab.n===fa.ab).sort((p,q)=>(q.rec.at||0)-(p.rec.at||0))[0];if(rc)sp=fxSpreadManual(u,fa.eq,fa.ab,rc.rec)}catch(_){}F.msg="✓ Fiche d'équipement créée et enregistrée."+fxSpreadMsg(sp);F.add=null}}
 else if(a==="eqfxcp"){if(F.cp&&F.cp.id===id)F.cp=null;else{F.cp={id,sel:[],t:fxCopyTargets(u,id)};F.f=null}}
 else if(a==="eqfxcpx"){F.cp=null}
 else if(a==="eqfxcpgo"){const ids=[...document.querySelectorAll("[data-fxcp]:checked")].map(i=>i.dataset.fxcp);if(!ids.length)m="Coche au moins une fiche.";else if(confirm("Copier cet effet sur "+ids.length+" fiche"+(ids.length>1?"s":"")+" ? Une sauvegarde est faite avant.")){const r=fxCopy(u,F.cp.id,ids);if(r.err)m=r.err;else{F.msg="✓ Effet copié sur "+r.n+" fiche"+(r.n>1?"s":"")+" (chacune reste modifiable séparément).";F.cp.t=fxCopyTargets(u,F.cp.id);F.cp.sel=[]}}else{F.cp.sel=ids}}
 else if(a==="eqfxgo"){F.focus=d.k||"";F.go="eqfx";try{eqOd(s).und=true}catch(_){}}
 return m}
document.addEventListener("toggle",e=>{const d=e.target;if(!d||!d.dataset||d.dataset.fxo===undefined)return;try{const ed=CXS&&CXS.ed;if(ed&&ed.eq){const F=ed.eq.fx=ed.eq.fx||{f:null,add:null,src:{},cp:null,msg:"",focus:"",go:0};F.src[d.dataset.fxo]=d.open}}catch(_){}},true);
document.addEventListener("toggle",e=>{const d=e.target;if(!d||!d.dataset||d.dataset.fxmo===undefined)return;try{const ed=CXS&&CXS.ed,F=ed&&ed.eq&&ed.eq.fx,f=F&&(F.f||F.add);if(f)f.sec=d.open?"open":""}catch(_){}},true);
document.addEventListener("change",e=>{const t=e.target;if(!t||!t.dataset||t.dataset.cxChg!=="eqfxkind")return;try{const ed=CXS&&CXS.ed,s=ed&&ed.eq,F=s&&s.fx;if(!F)return;fxFormRead(s);const f=F.f||F.add;if(f){f.err="";if(!/^(stat|wpn):/.test(f.kk)&&f.op!=="set")f.op="set";cxRedraw()}}catch(_){}},true);
/* après une action de la section : fait défiler jusqu'à l'endroit utile */
function fxAfter(a){try{const ed=CXS&&CXS.ed,F=ed&&ed.eq&&ed.eq.fx;if(!F)return;const go=F.go;F.go=0;setTimeout(()=>{let x=null;if(go==="fxcond")x=document.getElementById("fxcond");else if(go==="fxf")x=document.getElementById("fxf");else if(go==="eqfx")x=document.querySelector("#cxed .fxc.hl")||document.querySelector("#cxed .fxc.eqq")||document.getElementById("eqfx");else if(a==="eqfxcp")x=document.getElementById("fxcp");else if(/^eqfx(?:ed|add|rd)$/.test(a))x=document.getElementById("fxf");else if(/^eqfx(?:sv|nsv)$/.test(a)&&F.msg)x=document.getElementById("eqfx");x&&x.scrollIntoView({block:"center"})},40)}catch(_){}}
/* crochet de test */
window.FXE={add:fxAddHtml,spread:fxSpread,detect:fxDetect,resolve:fxResolve,figure:fxFigure,extract:fxExtract,label:fxLabel,key:fxKey,match:fxMatch,itemInfo:fxItemInfo,nameInfo:fxNameInfo,changed:fxChanged,confirm:fxConfirm,refuse:fxRefuse,del:fxDelete,editSave:fxEditSave,assoc:fxAssoc,create:fxCreate,copyTargets:fxCopyTargets,copy:fxCopy,formOf:fxFormOf,checkAtom:fxCheckAtom,rec:fxRec,panel:fxUnderHtml,questions:fxQuestionCards,adv:fxAdvHtml,click:fxClick,reach:fxReach,block:fxBlockHtml,itemHtml:fxItemHtml,after:fxAfter,gearWords:fxGearWords,base:fxBase};
