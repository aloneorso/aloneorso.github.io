#!/usr/bin/env python3
"""Genera la home pubblica (index.html): teoria del gusto, cenni storici, cubo 3D e la zona "Le pagine".

Uso: python3 build_home.py PAGINA.html [index.html]
  PAGINA.html  sorgente della pagina Ricettario Orso (artifact), con le viste data-view="home" e "ricettario"

Dalla pagina prende solo la vista home: niente ricette, niente database, niente strumenti di Claude.
Il Ricettario resta in ricettario/index.html, cifrato (vedi build.py).
"""
import re, sys
from pwa import HEAD_PWA

# Contatore dei visitatori (GoatCounter, gratuito e senza cookie). Si accende scrivendo qui il codice
# del sito GoatCounter, cioè la parte prima di .goatcounter.com (es. "aloneorso"), e rigenerando la home.
# Su GoatCounter, in Settings, va attivato "Allow adding visitor counts on your website".
# Per non contare le proprie visite: aprire una volta https://aloneorso.github.io/#toggle-goatcounter da ogni dispositivo.
GOATCOUNTER = "aloneorso"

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
pagine = pagine.replace('href="#ricettario"', 'href="ricettario/"').replace('href="#tabelle"', 'href="tabelle/"').replace('href="#laboratorio"', 'href="laboratorio/"').replace('href="#glossario"', 'href="glossario/"')
home_hl = home_hl.replace(' data-view="home"', "")
pagine = pagine.replace(' data-view="home"', "")
# "Il mio ricettario" è solo sul sito (non nell'artifact): la sua scheda si aggiunge qui, prima delle Tabelle.
MIO = '<a class="pg" href="mioricettario/"><h3>Il mio ricettario</h3><p>Il tuo ricettario personale, salvato solo sul tuo dispositivo: incolla una ricetta e diventa una scheda con ingredienti a blocchi e cottura in evidenza. Import ed export Excel, stampa.</p></a>'
if 'href="mioricettario/"' not in pagine:
    pagine = pagine.replace('<a class="pg" href="tabelle/">', MIO + '\n    <a class="pg" href="tabelle/">', 1)
# Il minigioco del pizza maker è solo sul sito: la sua scheda va dopo il Glossario (o in fondo).
GIOCO = '<a class="pg" href="pizzamaker/"><h3>Mettiti alla prova come pizza maker</h3><p>Il minigioco: ti arriva uno scenario con l\'impasto sbagliato (farina, acqua, lievito, frigo, sale, forno) e devi rimetterlo a posto. Tre livelli, punteggio e la spiegazione di ogni errore.</p></a>'
if 'href="pizzamaker/"' not in pagine:
    pagine = re.sub(r'(<a class="pg" href="glossario/">.*?</a>)', lambda m: m.group(1) + '\n    ' + GIOCO, pagine, count=1, flags=re.S) if 'href="glossario/"' in pagine else pagine.replace('</div></section>', GIOCO + '</div></section>', 1)
gusto = gusto.replace(' data-view="home"', "")
cubo = cubo.replace("<script data-own>", "<script>")

dlt = re.search(r'<!--tm:dlt-->(.*?)<!--/tm:dlt-->', src, flags=re.S)
dlt = re.sub(r' data-view="[^"]*"', "", dlt.group(1), count=1).replace("<script data-own>", "<script>") if dlt else ""

contatore = ""
if GOATCOUNTER:
    if not re.fullmatch(r"[a-z0-9-]+", GOATCOUNTER):
        sys.exit("Codice GoatCounter non valido: solo lettere minuscole, numeri e trattini.")
    gc = f"https://{GOATCOUNTER}.goatcounter.com"
    contatore = f"""<footer class="band vis" hidden><div class="in"><span>Visitatori del sito</span><b id="visN"></b><small>persone diverse, conteggio senza cookie con GoatCounter</small></div></footer>
<style>.vis{{background:var(--panel);color:var(--ink);border-top:1px solid var(--line);padding-block:16px}}.vis .in{{max-width:1240px;margin:auto;display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px}}.vis b{{font:700 30px/1 "Barlow Condensed",sans-serif;color:var(--red)}}.vis small{{color:var(--mute);font-size:13px}}</style>
<script data-goatcounter="{gc}/count" async src="https://gc.zgo.at/count.js"></script>
<script>fetch("{gc}/counter/TOTAL.json").then(r=>r.ok?r.json():null).then(j=>{{if(j&&j.count){{document.getElementById("visN").textContent=j.count;document.querySelector(".vis").hidden=false}}}}).catch(()=>{{}})</script>"""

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
<nav class="nav band" aria-label="Pagine del sito"><div class="in"><a href="./" aria-current="page">Home</a><a href="ricettario/">Ricettario</a><a href="mioricettario/">Il mio ricettario</a><a href="tabelle/">Tabelle merceologiche</a><a href="laboratorio/">Laboratorio</a><a href="glossario/">Glossario</a><a href="pizzamaker/">Pizza maker</a></div></nav>
{dlt}
{pagine}
{gusto}
{cubo}
{contatore}
</body></html>
"""
open(out, "w", encoding="utf-8").write(html)
print(f"{out}: {len(html)//1024} KB")
