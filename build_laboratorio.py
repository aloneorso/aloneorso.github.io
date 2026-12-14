#!/usr/bin/env python3
"""Genera la pagina pubblica laboratorio/index.html (Laboratorio) partendo dall'artifact.

Uso: python3 build_laboratorio.py PAGINA.html [laboratorio/index.html]
  PAGINA.html  sorgente della pagina Ricettario Orso (artifact), con i blocchi <!--lb:...--> della vista "laboratorio"

Enzimi, lieviti, pre-fermenti, il calcolatore di impasti (localStorage "lab-impasti-v1") e la guida al licoli con calcolatore e diario.
Il diario e il nome del licoli restano nel browser di chi lo usa (localStorage, chiave "lab-licoli-v1");
il pulsante "Scarica il planner in Excel" usa la libreria xlsx (SheetJS) da cdnjs, come le Tabelle.
"""
import re, sys
from pwa import HEAD_PWA

src = open(sys.argv[1], encoding="utf-8").read()
out = sys.argv[2] if len(sys.argv) > 2 else "laboratorio/index.html"

def uno(pattern):
    m = re.search(pattern, src, flags=re.S)
    if not m:
        sys.exit(f"Non trovo nella pagina: {pattern[:60]}. Niente scritto.")
    return m.group(1) if m.groups() else m.group(0)

fonts = "\n".join(re.findall(r'<link rel="preconnect"[^>]*>|<link href="https://fonts\.googleapis\.com[^>]*>', src))
xlsx = uno(r'<script data-own src="https://cdnjs\.cloudflare\.com/ajax/libs/xlsx/[^"]+" defer></script>').replace(" data-own", "")
stile = uno(r'<style>\s*/\* VOICE.*?</style>')
logo = uno(r'<div class="logo".*?</div>')
hl = uno(r'<!--lb:hl-->(.*?)<!--/lb:hl-->').replace(' data-view="laboratorio" hidden', "")
sec = uno(r'<!--lb:sec-->(.*?)<!--/lb:sec-->').replace(' data-view="laboratorio" hidden', "").replace("<script data-own>", "<script>")
js = uno(r'<!--lb:js-->(.*?)<!--/lb:js-->').replace("<script data-own>", "<script>")

dlt = re.search(r'<!--tm:dlt-->(.*?)<!--/tm:dlt-->', src, flags=re.S)
dlt = re.sub(r' data-view="[^"]*"', "", dlt.group(1), count=1).replace("<script data-own>", "<script>") if dlt else ""

html = f"""<!DOCTYPE html>
<html lang="it"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
{HEAD_PWA}
<title>Laboratorio · alone.orso</title>
<meta name="description" content="Enzimi della panificazione (amilasi, lipasi, proteasi, glucosio ossidasi), lieviti e batteri lattici, lievito di birra fresco e secco con convertitore, biga, poolish, lievito madre e licoli. Calcolatore di impasti (dosi e tabella di marcia per lievito di birra, lievito madre, licoli, biga e poolish). Guida giorno per giorno, calcolatore dei rinfreschi e diario per far nascere il proprio licoli.">
<style>:root{{box-sizing:border-box}}body{{margin:0}}img{{max-width:100%}}[hidden]{{display:none!important}}</style>
{fonts}
{stile}
{xlsx}
</head><body>
<header class="band"><div class="in">
  {hl}
  {logo}
</div></header>
<nav class="nav band" aria-label="Pagine del sito"><div class="in"><a href="../">Home</a><a href="../ricettario/">Ricettario</a><a href="../mioricettario/">Il mio ricettario</a><a href="../tabelle/">Tabelle merceologiche</a><a href="./" aria-current="page">Laboratorio</a><a href="../glossario/">Glossario</a><a href="../pizzamaker/">Pizza maker</a></div></nav>
{dlt}
{sec}
{js}
</body></html>
"""
open(out, "w", encoding="utf-8").write(html)
print(f"{out}: {len(html)//1024} KB")
