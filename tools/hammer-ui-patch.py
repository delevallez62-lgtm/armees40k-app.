from pathlib import Path

p = Path("index.html")
s = p.read_text(encoding="utf-8")
D = chr(36)
B = chr(96)

# 1) Give the per-model selector readable names instead of anonymous numbers.
start = s.index('<div class="bld-fnav">')
end = s.index("</div>", start)
nav = s[start:end]
old = D + "{j+1}"
new = B + D + '{E(figName(M,c.figs,j).replace(/^(?:Intercessor|Space Marine)\\s*/i,""))}' + B
if old not in nav:
    raise SystemExit("Sélecteur de figurines : structure inattendue, arrêt sans modification.")
s = s[:start] + nav.replace(old, new, 1) + s[end:]

# 2) Make the equipped weapon profiles explicit, without changing their source data.
fig_start = s.index("function figSheetHtml(c,e,M){")
fig_end = s.index("function figHtml(c,e,M){", fig_start)
fig = s[fig_start:fig_end]
old_title = "🎒 Ce que porte cette figurine"
if old_title not in fig:
    raise SystemExit("Titre du bloc d'équipement introuvable.")
fig = fig.replace(old_title, "⚔ Profils des armes équipées", 1)

# 3) Show the unit's real abilities in a compact, collapsible section.
marker = ' if(CDK.on()){h+=CDK.html(c,e,M,v,sel,FX,lib)}else{'
abilities = ''' if(lib&&Array.isArray(lib.ab)&&lib.ab.length){
  h+=¤<details class="bld-unit-ab"><summary><b>✦ Aptitudes de l’unité (§{lib.ab.length})</b><span class="bld-unit-ab-hint">Afficher</span></summary><div class="bld-unit-ab-body">¤+
   lib.ab.map(a=>{const t=tAB(a.n);return ¤<details class="bld-unit-ability"><summary><b>§{E(t.t)}</b> §{badge(t.st)}</summary>§{trx(a.d,"texte de capacité")}</details>¤}).join("")+
   ¤</div></details>¤;
 }
'''.replace("§", D).replace("¤", B)
if marker not in fig:
    raise SystemExit("Point d'insertion des aptitudes introuvable.")
fig = fig.replace(marker, abilities + marker, 1)
s = s[:fig_start] + fig + s[fig_end:]

# 4) A restrained, phone-first layout. No generated Space Marine artwork is required.
style = r'''
<style id="hammer-mobile-unit-sheet-clarity">
/* HAMMER — fiche d'unité mobile : lisibilité avant décoration */
#bibm .bib-ov{padding:0!important;align-items:stretch!important}
#bibm .bib-pn{width:100%!important;max-width:760px!important;height:100dvh;max-height:100dvh!important;overflow-y:auto;padding:14px 14px calc(18px + env(safe-area-inset-bottom))!important;border-radius:0!important;scrollbar-gutter:stable}
#bibm .bib-pn>.row>.bld-im{display:none!important}
#bibm .bib-pn .bib-top{gap:10px;align-items:center}
#bibm .bib-pn .bib-top h2{font-size:21px;line-height:1.2}
#bibm .bld-fiche{margin:10px 0;padding:12px;background:#101d17!important;border:1px solid #405448!important;border-radius:14px!important}
#bibm .bld-nav{gap:8px}
#bibm .bld-na{width:44px;height:44px;min-width:44px;border:1px solid #52675a;background:#172820;color:#f1cc67;font-size:26px}
#bibm .bld-nt b{font-size:18px;color:#f1cc67}
#bibm .bld-nt small{font-size:13px}
#bibm .bld-fnav{gap:7px;margin:10px 0 4px;padding:2px 1px 6px}
#bibm .bld-fnav button{min-width:88px;min-height:42px;height:auto;padding:7px 10px;white-space:normal;line-height:1.15;border:1px solid #52675a;background:#14231b;color:#e8eee9;font-size:12px}
#bibm .bld-fnav button.on{background:#e5bd58;color:#1b170d;border-color:#f5d477}
#bibm .bld-fst{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:10px}
#bibm .bld-fst span{padding:7px 4px;background:#172820;border:1px solid #405448;border-radius:9px}
#bibm .bld-fst i{font-size:11px;color:#b8c5bd}
#bibm .bld-fst b{font-size:19px;color:#f1cc67}
#bibm .bld-fst small{display:block;font-size:10px;color:#aab8af}
#bibm .bld-sec{margin:16px 0 8px;padding:10px 12px;background:#1a3025!important;color:#f1cc67!important;border:1px solid #405448;border-left:3px solid #d7b052;border-radius:10px;font-size:15px;letter-spacing:0}
#bibm .bld-fw{margin:8px 0;padding:10px;border:1px solid #405448;border-radius:11px;background:#111f18}
#bibm .bld-fw>b{display:block;font-size:15px;line-height:1.3}
#bibm .bld-ws{margin-top:8px!important}
#bibm .bld-sg{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:6px}
#bibm .bld-sg span{padding:7px 4px;background:#172820;border:1px solid #405448;border-radius:8px}
#bibm .bld-sg i{font-size:10px;color:#b8c5bd}
#bibm .bld-sg b{font-size:16px;color:#f3f5f2}
#bibm .bld-ab{gap:6px;margin-top:8px}
#bibm .bld-ab em{padding:4px 9px;border-radius:7px;background:#263a2d;color:#f1d27d;border:1px solid #6b5930;font-size:12px}
#bibm .bld-fcs{display:grid;grid-template-columns:1fr;gap:8px}
#bibm .bld-fc{padding:11px 12px;border:1px solid #405448;border-left:2px solid #607669;border-radius:10px;background:#14231b;color:#edf2ee;font-size:14px;line-height:1.35}
#bibm .bld-fc.on{background:#27351f!important;border-color:#d5b052!important;color:#fff!important;box-shadow:0 0 0 1px rgba(213,176,82,.35) inset!important}
#bibm .bld-fc.off{opacity:.42}
#bibm .bld-fo{padding:9px 0;border-top:1px solid #405448}
#bibm .bld-fo summary{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:14px;line-height:1.35}
#bibm .bld-ops{padding:10px 12px;background:#111f18;border:1px solid #405448;border-radius:10px;font-size:14px;line-height:1.5}
#bibm .bld-unit-ab{margin:12px 0;border:1px solid #405448;border-radius:11px;background:#111f18;overflow:hidden}
#bibm .bld-unit-ab>summary{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px;font-size:15px;cursor:pointer;color:#f1cc67;list-style:none}
#bibm .bld-unit-ab>summary::-webkit-details-marker{display:none}
#bibm .bld-unit-ab-hint{font-size:12px;color:#b8c5bd;font-weight:400}
#bibm .bld-unit-ab-body{padding:0 10px 10px}
#bibm .bld-unit-ability{padding:9px 2px;border-top:1px solid #405448}
#bibm .bld-unit-ability summary{font-size:14px;cursor:pointer}
#bibm .bld-unit-ability>div{font-size:13px;line-height:1.5}
#bibm .bld-vd{padding:9px 11px;border-radius:9px;font-size:13px}
#bibm .bld-bar{position:sticky;bottom:0;z-index:8;margin:14px -14px -18px;padding:12px 14px calc(12px + env(safe-area-inset-bottom));background:#0e1914;border-top:1px solid #52675a;box-shadow:0 -8px 20px rgba(0,0,0,.25)}
#bibm .bld-bar .b.p{min-height:48px;font-weight:700}
@media(min-width:700px){
 #bibm .bib-ov{padding:16px!important;align-items:center!important}
 #bibm .bib-pn{height:auto;max-height:94dvh!important;border-radius:16px!important;padding:18px!important}
 #bibm .bld-fst{grid-template-columns:repeat(6,minmax(0,1fr))}
}
</style>
'''
if 'id="hammer-mobile-unit-sheet-clarity"' in s:
    raise SystemExit("Le style de la refonte est déjà présent.")
head = s.index("</head>")
s = s[:head] + style + s[head:]

p.write_text(s, encoding="utf-8")
print("Fiche mobile mise à jour : sélecteur nommé, aptitudes réelles, profils d'armes lisibles, visuels de figurines masqués.")
