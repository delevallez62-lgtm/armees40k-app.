from pathlib import Path
import re
import subprocess

p = Path("index.html")
s = p.read_text(encoding="utf-8")
D = chr(36)

start = s.index('<div class="bld-fnav">')
end = s.index("</div>", start)
nav = s[start:end]

# Correct the aria-label expression without nesting a template literal.
label_start = nav.index('aria-label="Figurine ')
label_end = nav.index('" §{j===sel?', label_start)
label = 'aria-label="Figurine §{j+1} : §{E(figName(M,c.figs,j))}'.replace("§", D)
nav = nav[:label_start] + label + nav[label_end:]

# Show the model's short name in the button itself.
old = '>§{j+1}</button>'.replace("§", D)
new = '>§{E(figName(M,c.figs,j).replace(/^(?:Intercessor|Space Marine)\\s*/i,""))}</button>'.replace("§", D)
if old not in nav:
    raise SystemExit("Texte du sélecteur introuvable : arrêt sans modification.")
nav = nav.replace(old, new, 1)
s = s[:start] + nav + s[end:]

# Syntax-check the main inline JavaScript block that contains the unit configurator.
scripts = re.findall(r'<script\b[^>]*>(.*?)</script\s*>', s, flags=re.I | re.S)
target = next((x for x in scripts if "function figSheetHtml(c,e,M)" in x), None)
if target is None:
    raise SystemExit("Script principal introuvable.")
tmp = Path("/tmp/hammer-unit-sheet-check.js")
tmp.write_text(target, encoding="utf-8")
subprocess.run(["node", "--check", str(tmp)], check=True)

p.write_text(s, encoding="utf-8")
print("Sélecteur corrigé ; syntaxe JavaScript vérifiée.")
