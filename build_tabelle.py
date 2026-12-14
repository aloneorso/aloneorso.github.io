#!/usr/bin/env python3
"""Genera la pagina pubblica tabelle/index.html (Tabelle merceologiche) partendo dall'artifact.

Uso: python3 build_tabelle.py PAGINA.html [tabelle/index.html]
  PAGINA.html  sorgente della pagina Ricettario Orso (artifact), con i blocchi <!--tm:...--> della vista "tabelle"

I dati stanno in tabelle/alimenti.json (generato da crea_alimenti.py): la pagina li carica con fetch.
"""
import re, sys
from pwa import HEAD_PWA

src = open(sys.argv[1], encoding="utf-8").read()
out = sys.argv[2] if len(sys.argv) > 2 else "tabelle/index.html"

def uno(pattern):
    m = re.search(pattern, src, flags=re.S)
    if not m:
        sys.exit(f"Non trovo nella pagina: {pattern[:60]}. Niente scritto.")
    return m.group(1) if m.groups() else m.group(0)

fonts = "\n".join(re.findall(r'<link rel="preconnect"[^>]*>|<link href="https://fonts\.googleapis\.com[^>]*>', src))
xlsx = uno(r'<script data-own src="https://cdnjs\.cloudflare\.com/ajax/libs/xlsx/[^"]+" defer></script>').replace(" data-own", "")
stile = uno(r'<style>\s*/\* VOICE.*?</style>')
logo = uno(r'<div class="logo".*?</div>')
hl = uno(r'<!--tm:hl-->(.*?)<!--/tm:hl-->').replace(' data-view="tabelle" hidden', "")
sec = uno(r'<!--tm:sec-->(.*?)<!--/tm:sec-->').replace(' data-view="tabelle" hidden', "")
js = uno(r'<!--tm:js-->(.*?)<!--/tm:js-->').replace("<script data-own>", "<script>")

dlt = re.search(r'<!--tm:dlt-->(.*?)<!--/tm:dlt-->', src, flags=re.S)
dlt = re.sub(r' data-view="[^"]*"', "", dlt.group(1), count=1).replace("<script data-own>", "<script>") if dlt else ""

html = f"""<!DOCTYPE html>
<html lang="it"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
{HEAD_PWA}
<title>Tabelle merceologiche · alone.orso</title>
<meta name="description" content="Tabelle di composizione di circa 900 alimenti per 100 g (fonte CREA): proteine, grassi, carboidrati, fibre, omega 3, 6 e 9, minerali, vitamine e i 14 allergeni del Reg. UE 1169/2011. Ricerca, filtri ed export Excel.">
<style>:root{{box-sizing:border-box}}body{{margin:0}}img{{max-width:100%}}[hidden]{{display:none!important}}</style>
{fonts}
{stile}
{xlsx}
</head><body>
<header class="band"><div class="in">
  {hl}
  {logo}
</div></header>
<nav class="nav band" aria-label="Pagine del sito"><div class="in"><a href="../">Home</a><a href="../ricettario/">Ricettario</a><a href="../mioricettario/">Il mio ricettario</a><a href="./" aria-current="page">Tabelle merceologiche</a><a href="../laboratorio/">Laboratorio</a><a href="../glossario/">Glossario</a><a href="../pizzamaker/">Pizza maker</a></div></nav>
{dlt}
{sec}
{js}
</body></html>
"""
open(out, "w", encoding="utf-8").write(html)
print(f"{out}: {len(html)//1024} KB")
