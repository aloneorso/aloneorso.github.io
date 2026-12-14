#!/usr/bin/env python3
"""Genera la pagina pubblica glossario/index.html (Glossario di cucina) partendo dall'artifact.

Uso: python3 build_glossario.py PAGINA.html [glossario/index.html]
  PAGINA.html  sorgente della pagina Ricettario Orso (artifact), con i blocchi <!--gl:...--> della vista "glossario"

Termini tecnici e tecniche di cucina con ricerca, filtro per argomento e rimandi tra le voci.
Nessun link al Ricettario: le ricette sono private.
"""
import re, sys
from pwa import HEAD_PWA

src = open(sys.argv[1], encoding="utf-8").read()
out = sys.argv[2] if len(sys.argv) > 2 else "glossario/index.html"

def uno(pattern):
    m = re.search(pattern, src, flags=re.S)
    if not m:
        sys.exit(f"Non trovo nella pagina: {pattern[:60]}. Niente scritto.")
    return m.group(1) if m.groups() else m.group(0)

fonts = "\n".join(re.findall(r'<link rel="preconnect"[^>]*>|<link href="https://fonts\.googleapis\.com[^>]*>', src))
stile = uno(r'<style>\s*/\* VOICE.*?</style>')
logo = uno(r'<div class="logo".*?</div>')
hl = uno(r'<!--gl:hl-->(.*?)<!--/gl:hl-->').replace(' data-view="glossario" hidden', "")
sec = uno(r'<!--gl:sec-->(.*?)<!--/gl:sec-->').replace(' data-view="glossario" hidden', "")
js = uno(r'<!--gl:js-->(.*?)<!--/gl:js-->').replace("<script data-own>", "<script>")
# la ricerca guarda anche il testo che si vede: in inglese (unita.js + lingua/en) si cerca in inglese
js = js.replace("ws.every(x=>t._a.includes(x))", "ws.every(x=>t._a.includes(x)||nf(t.textContent).includes(x))")

dlt = re.search(r'<!--tm:dlt-->(.*?)<!--/tm:dlt-->', src, flags=re.S)
dlt = re.sub(r' data-view="[^"]*"', "", dlt.group(1), count=1).replace("<script data-own>", "<script>") if dlt else ""

html = f"""<!DOCTYPE html>
<html lang="it"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
{HEAD_PWA}
<title>Glossario di cucina · alone.orso</title>
<meta name="description" content="Glossario di cucina di alone.orso: cotture, tagli, impasti e lievitazione, pasticceria, salse e fondi, scienza del gusto, cucina moderna (sferificazione, spume, azoto liquido) e ingredienti tecnici (xantana, agar, alginato, Mycryo, pectina), con confetture e prova del piattino. 167 termini tecnici spiegati in poche righe, con ricerca.">
<style>:root{{box-sizing:border-box}}body{{margin:0}}img{{max-width:100%}}[hidden]{{display:none!important}}</style>
{fonts}
{stile}
</head><body>
<header class="band"><div class="in">
  {hl}
  {logo}
</div></header>
<nav class="nav band" aria-label="Pagine del sito"><div class="in"><a href="../">Home</a><a href="../ricettario/">Ricettario</a><a href="../mioricettario/">Il mio ricettario</a><a href="../tabelle/">Tabelle merceologiche</a><a href="../laboratorio/">Laboratorio</a><a href="./" aria-current="page">Glossario</a><a href="../pizzamaker/">Pizza maker</a></div></nav>
{dlt}
{sec}
{js}
</body></html>
"""
open(out, "w", encoding="utf-8").write(html)
print(f"{out}: {len(html)//1024} KB")
