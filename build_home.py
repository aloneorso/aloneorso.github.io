#!/usr/bin/env python3
"""Genera la home pubblica (index.html): teoria del gusto, cenni storici, cubo 3D e la zona "Le pagine".

Uso: python3 build_home.py PAGINA.html [index.html]
  PAGINA.html  sorgente della pagina Ricettario Orso (artifact), con le viste data-view="home" e "ricettario"

Dalla pagina prende solo la vista home: niente ricette, niente database, niente strumenti di Claude.
Il Ricettario resta in ricettario/index.html, cifrato (vedi build.py).
"""
import re, sys
from pwa import HEAD_PWA

src = open(sys.argv[1], encoding="utf-8").read()
out = sys.argv[2] if len(sys.argv) > 2 else "index.html"

def uno(pattern, testo=src):
    m = re.search(pattern, testo, flags=re.S)
    if not m:
        sys.exit(f"Non trovo nella pagina: {pattern[:60]}. Niente scritto.")
    return m.group(0)

fonts = "\n".join(re.findall(r'<link rel="preconnect"[^>]*>|<link href="https://fonts\.googleapis\.com[^>]*>', src))
stile = uno(r'<style>\s*/\* VOICE.*?</style>')
logo = uno(r'<div class="logo".*?</div>')
home_hl = uno(r'<div class="hl" data-view="home">.*?</div>')
pagine = uno(r'<section class="band" data-view="home" aria-labelledby="pgH">.*?</section>')
gusto = uno(r'<section class="band tg" id="gusto".*?</div></section>')
cubo = uno(r'<script data-own>\s*\{\s*const g=id=>document\.getElementById\(id\);.*?</script>')

# Link del sito statico: le pagine sono cartelle.
pagine = pagine.replace('href="#ricettario"', 'href="ricettario/"').replace('href="#tabelle"', 'href="tabelle/"').replace('href="#laboratorio"', 'href="laboratorio/"')
home_hl = home_hl.replace(' data-view="home"', "")
pagine = pagine.replace(' data-view="home"', "")
gusto = gusto.replace(' data-view="home"', "")
cubo = cubo.replace("<script data-own>", "<script>")

dlt = re.search(r'<!--tm:dlt-->(.*?)<!--/tm:dlt-->', src, flags=re.S)
dlt = re.sub(r' data-view="[^"]*"', "", dlt.group(1), count=1).replace("<script data-own>", "<script>") if dlt else ""

html = f"""<!DOCTYPE html>
<html lang="it"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
{HEAD_PWA}
<title>Gusto e tridimensionalità · alone.orso</title>
<meta name="description" content="La teoria del gusto in tre dimensioni di alone.orso: cenni storici e un cubo interattivo dove l'umami è un alone che persiste nel tempo.">
<style>:root{{box-sizing:border-box}}body{{margin:0}}img{{max-width:100%}}[hidden]{{display:none!important}}</style>
{fonts}
{stile}
</head><body>
<header class="band"><div class="in">
  {home_hl}
  {logo}
</div></header>
<nav class="nav band" aria-label="Pagine del sito"><div class="in"><a href="./" aria-current="page">Home</a><a href="ricettario/">Ricettario</a><a href="tabelle/">Tabelle merceologiche</a><a href="laboratorio/">Laboratorio</a></div></nav>
{dlt}
{pagine}
{gusto}
{cubo}
</body></html>
"""
open(out, "w", encoding="utf-8").write(html)
print(f"{out}: {len(html)//1024} KB")
