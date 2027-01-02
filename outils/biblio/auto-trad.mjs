// Traduction automatique SANS IA externe : traducteur local Mozilla (data/nmt, déjà dans le dépôt) pour les textes anglais encore absents de fr.json.
// Usage : node outils/biblio/auto-trad.mjs [max=400]   (exécuté chaque jour par l'Action, après la construction de la bibliothèque)
// Les noms (unités, armes, capacités…) ne sont jamais traduits ici. Une phrase n'est gardée que si les contrôles passent (nombres, dés, mots protégés, longueur).
// Les entrées ajoutées portent auto:1 (traduction automatique, à relire).
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';
const R=path.resolve(path.dirname(new URL(import.meta.url).pathname),'../..');const MAX=+process.argv[2]||400;
const todo=JSON.parse(execFileSync('python3',[R+'/outils/biblio/todo-translate.py',R+'/data/biblio',String(MAX*3)],{encoding:'utf8',maxBuffer:1<<28,stdio:['ignore','pipe','inherit']}));
const items=todo.filter(x=>!/^nom/.test(x.kind)&&x.en.length>=12).slice(0,MAX);
if(!items.length){console.log('rien à traduire');process.exit(0)}
const src=fs.readFileSync(R+'/outils/biblio/nmt.js','utf8');
const arr=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);return src.slice(i+a.length,j+b.length-1)};
const NMG=eval('('+arr('const NMG=','];')+')');
const NMKW=eval('('+arr('const NMKW=','};')+')');
const files=JSON.parse(fs.readFileSync(R+'/outils/biblio/nmt-files.json'));let reg='';
const srv=http.createServer((q,s)=>{if(q.url==='/reg.json')return s.end(reg);try{s.end(fs.readFileSync(path.join(R,'data/nmt',decodeURIComponent(q.url.slice(1)))))}catch{s.statusCode=404;s.end()}}).listen(0);
await new Promise(r=>srv.on('listening',r));const B=`http://127.0.0.1:${srv.address().port}/`;
const md={};for(const k of['model','lex','vocab']){const f=files.find(x=>x.k===k);md[k]={name:B+f.path,size:f.size,expectedSha256Hash:f.sha}}reg=JSON.stringify({enfr:md});
const M=await import(R+'/data/nmt/engine/translator.js');
const T=new M.LatencyOptimisedTranslator({registryUrl:B+'reg.json',workerUrl:R+'/data/nmt/engine/worker/translator-worker.js',downloadTimeout:0});
const EXTRA=[[/\bwhile\b/g,'tant que'],[/\bWhile\b/g,'Tant que'],[/\b(\d+(?:-\d+)? )wounds remaining\b/gi,m=>m.replace(/wounds remaining/i,'PV restants')],[/\bcan be attached to\b/gi,()=>'peut être rattaché à'],[/\bcharge rolls?\b/gi,m=>/s$/i.test(m)?'jets de charge':'jet de charge'],
 [/\bObjective Control\b/g,"Contrôle d'objectif"],[/\bArmou?r Penetration\b/gi,"Pénétration d'armure"],[/\bDamage characteristics?/gi,()=>'Dégâts'],[/\bStrength characteristics?/gi,()=>'Force'],[/\bbenefit of cover\b/gi,'bénéfice du couvert'],[/\bbattle round\b/gi,'round de bataille']];
// Noms d'unités et d'armes cités dans une phrase : gardés en anglais, sauf nom français confirmé (ok) dans fr.json.
const fp=R+'/data/biblio/fr.json',fr=JSON.parse(fs.readFileSync(fp,'utf8'));
const hh=t=>createHash('sha1').update(t.replace(/\*\*?(.+?)\*\*?/g,'$1').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9+]+/g,' ').trim()).digest('hex').slice(0,12);
const names=new Set();
for(const c of JSON.parse(fs.readFileSync(R+'/data/biblio/manifest.json','utf8')).chunks){if(c.id==='fr')continue;const b=JSON.parse(fs.readFileSync(R+'/data/biblio/'+c.file,'utf8'));
 for(const u of[...(b.units||[]),...(c.id==='bsd'?b.u||[]:[])])for(const x of[u,...(u.rw||[]),...(u.mw||[]),...(u.w||[])])if(x.n&&x.n.trim().length>=4)names.add(x.n.trim())}
const esc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const NAMES=new RegExp('(?<![\\p{L}\\p{N}])(?:'+[...names].sort((a,b)=>b.length-a.length).map(esc).join('|')+')(?![\\p{L}\\p{N}])','gu');
const protect=s=>{const map={};let n=0,t=s;const put=fr=>{const k='XQ'+(++n)+'X';map[k]=fr;return k};
 t=t.replace(NAMES,m=>{const o=fr.tr[hh(m)];return put(o&&o.ok?o.fr:m)});
 [...EXTRA.map(([a,b])=>[a,typeof b==='string'?b:b]),...NMG].forEach(([rx,fr])=>{t=t.replace(rx,m=>typeof fr==='function'?put(fr(m)):put(/^[A-ZÉ]/.test(m)&&/^[a-zé]/.test(fr)?fr[0].toUpperCase()+fr.slice(1):fr))});
 t=t.replace(/\b[A-Z][A-Z'’\-]{2,}(?:\s+[A-Z][A-Z'’\-]{2,})*\b/g,m=>put(m.split(/\s+/).map(w=>NMKW[w]||w).join(' ')));return{t,map}};
const restore=(o,map)=>{let t=o;for(const k in map){const rx=new RegExp('\\b'+k+'\\b','gi');if(!rx.test(t))return null;t=t.replace(rx,()=>map[k])}return /XQ\d+X/.test(t)?null:t};
const nums=s=>(s.match(/\d+\+?|\bD\d+\b/gi)||[]).map(x=>x.toUpperCase()).sort().join(',');
const day=new Date().toISOString().slice(0,10);let ok=0,ko=0;
for(const it of items){try{
 const sents=it.en.replace(/\*\*/g,'').split(/(?<=[.!?:;])\s+(?=[A-Z■•])/);const out=[];let bad=false;
 for(const s of sents){const {t,map}=protect(s);const r=await T.translate({from:'en',to:'fr',text:t,html:false});const f=restore(String(r.target.text||''),map);
  if(!f||nums(s)!==nums(f.replace(/\bvingt\b/,'20'))&&nums(s)!==nums(f)||f.length<s.length*.5||f.length>s.length*2.4){bad=true;break}out.push(f)}
 if(bad){ko++;continue}fr.tr[it.k]={fr:out.join(' ').replace(/\bà les\b/g,'aux').replace(/\bde les\b/g,'des'),at:day,auto:1};ok++}catch(e){ko++}}
fr.count=Object.keys(fr.tr).length;fs.writeFileSync(fp,JSON.stringify(fr));
console.log(`auto-trad : ${ok} gardées, ${ko} refusées par les contrôles (restent en anglais, listées dans « À traduire »)`);process.exit(0)
