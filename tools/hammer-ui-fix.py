from pathlib import Path
import re
import subprocess

p = Path("index.html")
s = p.read_text(encoding="utf-8")
D = chr(36)

start = s.index('<div class="bld-fnav">')
end = s.index("</div>", start)
nav = s[start:end]

# Replace the complete button label and contents; this avoids nested template literals.
label_start = nav.index('aria-label="Figurine ')
button_end = nav.index("</button>", label_start) + len("</button>")
replacement = r'''aria-label="Figurine §{j+1} : §{E(figName(M,c.figs,j))}" §{j===sel?'aria-current="true"':""}>§{E(figName(M,c.figs,j).replace(/^(?:Intercessor|Space Marine)\s*/i,""))}</button>'''.replace("§", D)
nav = nav[:label_start] + replacement + nav[button_end:]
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
