/* TEST F — les caractéristiques affichées correspondent EXACTEMENT à l'équipement sélectionné : pour chaque équipement à effet reconnu, la valeur finale est recalculée
   indépendamment (profil + natives + effets de l'équipement porté) puis comparée (1) au moteur sur toutes les fiches, (2) à l'écran réel du configurateur sur un échantillon ;
   retirer l'équipement ramène exactement l'état de départ ; le profil d'origine n'est jamais modifié. */
const H=require('./fxh.js');
/* calcul indépendant des caractéristiques finales (n'utilise aucune fonction du module d'effets) */
const expect=(row,nat,atoms)=>{const out={inv:null,fnp:null,stats:{}},inv=[],fnp=[],m=/^(\d)/.exec(String(row.inv==null?'':row.inv).trim());if(m&&+m[1]>=2&&+m[1]<=6)inv.push(+m[1]);
 nat.forEach(n=>{if(n.k==='fnp')fnp.push(n.v);if(n.k==='inv')inv.push(n.v)});atoms.forEach(a=>{if(a.q)return;if(a.k==='inv')inv.push(a.v);if(a.k==='fnp')fnp.push(a.v)});
 out.inv=inv.length?Math.min(...inv):null;out.fnp=fnp.length?Math.min(...fnp):null;
 for(const s of ['M','E','SV','PV','CD','CO']){const base=parseInt(String(row[s]).replace(/[^\d-]/g,''));if(!Number.isFinite(base))continue;const dir=(s==='SV'||s==='CD')?-1:1,es=atoms.filter(a=>a.k==='stat'&&a.s===s&&!a.q);if(!es.length)continue;let val=base;
  const sets=es.filter(a=>a.op==='set');if(sets.length){const best=dir>0?Math.max(...sets.map(a=>a.v)):Math.min(...sets.map(a=>a.v));if(dir>0?best>base:best<base)val=best}
  es.filter(a=>a.op==='add').forEach(a=>val+=a.v);val=Math.max(s==='SV'||s==='CD'?2:s==='M'?0:1,val);if(val!==base)out.stats[s]=val}
 return out};
const num=s=>{const m=/-?\d+/.exec(String(s==null?'':s));return m?+m[0]:null};
(async()=>{const t=await H.start(process.argv[2]);
console.log('TEST F — caractéristiques affichées = équipement sélectionné');
/* F1. moteur, toutes les fiches : état de départ de chaque type de figurine, puis chaque équipement à effet reconnu choisi seul sur une figurine */
const scan=await t.ev(async()=>{const D=BLDSHARE.D,F=window.FXE,E=BIBLCK.eqe(),A=window.EQADM,alts=[],base=[];
 for(const u of D.units){if(!u.wp||!u.ab)continue;const R=F.resolve(u);if(!R.cands.some(c=>c.st==='auto'||c.st==='ok'))continue;let M;try{M=E.model(u)}catch(_){continue}if(!M||!M.usable)continue;const sz=A.sz(u);if(!sz||!E.counts(M,sz))continue;const figs=E.newFigs(M,sz);if(!figs)continue;const seen=new Set();
  const byId=new Map(R.cands.map(c=>[c.id,c])),rowOf=g=>(u.pr||[]).find(p=>M.types[g.t]&&String(p.n).toLowerCase()===String(M.types[g.t].name).toLowerCase())||u.pr[0];
  const atomsOf=x=>x.active.map(id=>byId.get(id)).filter(c=>c&&c.a.sc==='bearer').map(c=>Object.assign({},c.a));
  for(let i=0;i<figs.length;i++){if(seen.has(figs[i].t))continue;seen.add(figs[i].t);const row=rowOf(figs[i]);if(!row)continue;
   const r0={M:row.M,E:row.E,SV:row.SV,PV:row.PV,CD:row.CD,CO:row.CO,inv:row.inv},nat=R.natives.map(n=>({k:n.k,v:n.v}));
   const v0=E.validate(M,sz,figs),x0=F.figure(u,M,sz,figs,v0,i,row);
   base.push({u:u.n,fac:u._c,fig:i,row:r0,nat,atoms:atomsOf(x0),cells:x0.cells.map(c=>({k:c.k,v:c.v,src:c.src})),mods:x0.mods});
   E.options(M,sz,figs,i).forEach(o=>o.alts.forEach(a=>{if(!a.ok)return;const items=o.rule.alts[a.ai]||[];if(!items.some(it=>F.itemInfo(u,it.n).on.length))return;
    const t2=JSON.parse(JSON.stringify(figs));t2[i].c[o.rule.id]=[a.ai];const v=E.validate(M,sz,t2);if(v.errors.length)return;const x=F.figure(u,M,sz,t2,v,i,row);
    alts.push({u:u.n,fac:u._c,fig:i,r:o.rule.id,a:a.ai,items:items.map(z=>z.n),row:r0,nat,atoms:atomsOf(x),cells:x.cells.map(c=>({k:c.k,v:c.v,src:c.src})),mods:x.mods})}))}}
 return{alts,base}});
const cmp=(label,s)=>{const bad=[],e=expect(s.row,s.nat,s.atoms),ci=s.cells.find(c=>c.k==='inv'),cf=s.cells.find(c=>c.k==='fnp');
 if((e.inv==null?null:e.inv)!==(ci?num(ci.v):null))bad.push([s.u,label,'inv',e.inv,ci&&ci.v]);
 if((e.fnp==null?null:e.fnp)!==(cf?num(cf.v):null))bad.push([s.u,label,'fnp',e.fnp,cf&&cf.v]);
 Object.keys(e.stats).forEach(k=>{if(!s.mods[k]||num(s.mods[k].val)!==e.stats[k])bad.push([s.u,label,k,e.stats[k],s.mods[k]&&s.mods[k].val])});
 Object.keys(s.mods).forEach(k=>{if(!(k in e.stats))bad.push([s.u,label,k,'(aucune modification attendue)',s.mods[k].val])});return bad};
const badA=[],badB=[];scan.alts.forEach(s=>badA.push(...cmp(s.items.join('+'),s)));scan.base.forEach(s=>badB.push(...cmp('équipement de base',s)));
t.ok('F1. moteur : '+scan.alts.length+' choix d\'équipement à effet reconnu (toutes fiches utilisables) ; valeurs finales (sauvegarde invulnérable, Insensible à la douleur, caractéristiques du profil) identiques au calcul indépendant',scan.alts.length>=40&&badA.length===0,{n:scan.alts.length,bad:badA.slice(0,6)});
t.ok('F1b. état de départ de '+scan.base.length+' types de figurines (équipement de base, éventuellement porteur d\'un effet) : valeurs identiques au calcul indépendant ; seules les natives et l\'équipement réellement porté comptent',scan.base.length>=40&&badB.length===0,{n:scan.base.length,bad:badB.slice(0,6)});
/* F2. écran réel du configurateur : échantillon varié (état de départ + chaque choix) */
const sample=[['Vanguard Veteran Squad with Jump Packs','space-marines'],['Ogryn Bodyguard','astra-militarum'],['Captain','space-marines'],['Wolf Guard Battle Leader','space-marines'],['Keeper Of Secrets','chaos-daemons'],['Venerable Dreadnought','space-marines'],['Deathwatch Terminator Squad','space-marines'],['Bullgryn Squad','astra-militarum'],['Shining Spears','aeldari'],['Wraithknight','aeldari'],['Dire Avengers','aeldari'],['Lychguard','necrons']];
const lab={M:'Mvt',E:'End.',SV:'Svg',PV:'PV',CD:'Cd',CO:'CO'};
const domCheck=(nm,label,s,got)=>{const bad=[],e=expect(s.row,s.nat,s.atoms),ci=got.cells['Inv.'],cf=got.cells['Insens.'];
 if((e.inv==null?null:e.inv)!==(ci?num(ci.v):null))bad.push([nm,label,'Inv.',e.inv,ci&&ci.v]);if((e.fnp==null?null:e.fnp)!==(cf?num(cf.v):null))bad.push([nm,label,'Insens.',e.fnp,cf&&cf.v]);
 Object.keys(lab).forEach(k=>{const exp=e.stats[k]!=null?e.stats[k]:num(s.row[k]),g=num((got.cells[lab[k]]||{}).v);if(exp!==g)bad.push([nm,label,lab[k],exp,g])});return bad};
let nDom=0;const badDom=[],leftovers=[];
for(const [nm,fac] of sample){const U=await H.unit(t,nm,fac);if(!U){badDom.push([nm,'fiche introuvable']);continue}
 const bs=scan.base.filter(s=>s.u===nm&&s.fac===fac),cases=scan.alts.filter(s=>s.u===nm&&s.fac===fac);if(!bs.length){badDom.push([nm,'fiche absente du balayage']);continue}
 const b0=bs[0];await H.openFig(t,U,b0.fig,'edit');const before=await H.fig(t);nDom++;badDom.push(...domCheck(nm,'départ',b0,before));
 for(const s of cases.filter(x=>x.fig===b0.fig).slice(0,3)){await H.pick(t,s.r,s.a);const after=await H.fig(t);nDom++;badDom.push(...domCheck(nm,s.items.join('+'),s,after));
  await H.pick(t,s.r,s.a);const back=await H.fig(t);if(JSON.stringify(back.cells)!==JSON.stringify(before.cells)||back.block!==before.block)leftovers.push([nm,s.items.join('+'),JSON.stringify(before.cells),JSON.stringify(back.cells)])}}
t.ok('F2. écran du configurateur ('+nDom+' états sur '+sample.length+' fiches : sauvegarde invulnérable, Insensible à la douleur, Mvt, End., Svg, PV, Cd, CO) : les valeurs affichées sont exactement celles du calcul indépendant',nDom>=20&&badDom.length===0,{nDom,badDom:badDom.slice(0,6)});
t.ok('F2b. après retrait de chaque équipement, la fiche de la figurine est identique à celle d\'avant la sélection (aucune valeur résiduelle)',leftovers.length===0,leftovers.slice(0,3));
/* F3. le profil d'origine n'est jamais modifié par l'affichage */
const dg=await H.dataDigest(t);
await t.load(process.argv[2]);
const dg2=await H.dataDigest(t),dd=H.diff(dg,dg2);
t.ok('F3. le profil d\'origine, les armes, les options et les points de chaque fiche sont identiques avant et après toutes ces sélections (rechargement compris)',dd.length===0&&Object.keys(dg).length>1000,dd.slice(0,5));
await t.end()})();
